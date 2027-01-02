/**
 * @typedef {object} SassOperator
 * @property {string} symbol - the operator's first character
 * @property {number} globalIndex - the string's position in the outer input
 * @property {number} startIndex - index in string, where the operator starts
 * @property {number} endIndex - index in string, where the operator ends (for `==`, etc.)
 */

/** @typedef {{ is: boolean, opsBetween: boolean }} OperandCheck */

/**
 * Processes a string and finds Sass operators in it
 *
 * @param {object} args - Named arguments object
 * @param {string} args.string - the input string
 * @param {number} [args.globalIndex] - the position of args.string from the start of the line
 * @param {boolean} [args.isAfterColon] - pass "true" if the string is
 *    a variable value, a mixin/function parameter default.
 *    In such cases + and / tend to be operations more often
 * @param {string} [args.property] - the name of the property the string is
 *    a value of. Slashes in grid shorthands separate grid lines and are
 *    treated as operators
 * @param {(string: string, globalIndex: number, startIndex: number, endIndex: number) => void} [args.callback] -
 *    called on every operator found
 * @returns {Array<SassOperator>}
 */
export default function findOperators({
  string,
  globalIndex = 0,
  isAfterColon,
  property,
  callback
}) {
  const mathOperators = ["+", "/", "-", "*", "%"];
  // A stack of modes activated for the current char: string, interpolation
  // Calculations inside strings are not processed, so spaces are not linted
  /** @type {Array<{ mode: string, isCalculationEnabled: boolean, character?: string | null }>} */
  const modesEntered = [
    {
      mode: "normal",
      isCalculationEnabled: true,
      character: null
    }
  ];
  /** @type {Array<SassOperator>} */
  const result = [];
  let lastModeIndex = 0;

  for (let i = 0; i < string.length; i++) {
    const character = string.charAt(i);
    const substringStartingWithIndex = string.substring(i);
    const lastMode = modesEntered[lastModeIndex];

    // If entering/exiting a string
    if (character === '"' || character === "'") {
      if (lastMode && lastMode.isCalculationEnabled === true) {
        modesEntered.push({
          mode: "string",
          isCalculationEnabled: false,
          character
        });
        lastModeIndex++;
      } else if (
        lastMode &&
        lastMode.mode === "string" &&
        lastMode.character === character &&
        string[i - 1] !== "\\"
      ) {
        modesEntered.pop();
        lastModeIndex--;
      }
    }

    // If entering/exiting interpolation (may be inside a string)
    // Comparing with length-2 because `#{` at the very end doesnt matter
    if (
      character === "#" &&
      i + 1 < string.length - 2 &&
      string[i + 1] === "{"
    ) {
      modesEntered.push({
        mode: "interpolation",
        isCalculationEnabled: true
      });
      lastModeIndex++;
    } else if (
      character === "}" &&
      lastMode &&
      lastMode.mode === "interpolation"
    ) {
      modesEntered.pop();
      lastModeIndex--;
    }

    // Don't lint if inside a string
    if (lastMode && lastMode.isCalculationEnabled === false) {
      continue;
    }

    // If it's a math operator
    if (
      (mathOperators.includes(character) &&
        mathOperatorCharType(string, i, isAfterColon, property) === "op") ||
      // or is "<" or ">" (except inside CSS type() function arguments,
      // where angle brackets denote a data type, e.g. `type(<color>)`)
      (substringStartingWithIndex.search(/^[<>]([^=]|$)/) !== -1 &&
        !isInsideTypeFunctionCall(string, i))
    ) {
      result.push({
        symbol: character,
        globalIndex,
        startIndex: i,
        endIndex: i
      });

      if (callback) {
        callback(string, globalIndex, i, i);
      }
    }

    // "<=", ">=", "!=", "=="
    if (substringStartingWithIndex.search(/^[><=!]=/) !== -1) {
      result.push({
        symbol: character,
        globalIndex,
        startIndex: i,
        endIndex: i + 1
      });

      if (callback) {
        callback(string, globalIndex, i, i + 1);
      }
    }
  }

  // result.length > 0 && console.log(string, result)
  return result;
}

/**
 * Checks if a character is an operator, a sign (+ or -), or part of a string
 *
 * @param {string} string - the source string
 * @param {number} index - the index of the character in string to check
 * @param {boolean} [isAfterColon] - if the value string a variable
 *    value, a mixin/function parameter default. In such cases + and / tend
 *    to be operations more often
 * @param {string} [property] - the name of the property the string is a value of
 * @returns {string|false}
 *    • "op", if the character is a operator in a math/string operation
 *    • "sign" if it is a + or - before a numeric,
 *    • "char" if it is a part of a string,
 *    • false - if it is none from above (most likely an error)
 */
function mathOperatorCharType(string, index, isAfterColon, property) {
  // !Checking here to prevent unnecessary calculations and deep recursion
  // when calling isPrecedingOperator()
  const character = string.charAt(index);

  if (!["+", "/", "-", "*", "%"].includes(character)) {
    return "char";
  }

  const prevCharacter = string[index - 1];

  if (prevCharacter !== "\\") {
    // ---- Processing + characters
    if (character === "+") {
      return checkPlus(string, index, isAfterColon);
    }

    // ---- Processing - characters
    if (character === "-") {
      return checkMinus(string, index);
    }

    // ---- Processing * character
    if (character === "*") {
      return checkMultiplication(string, index);
    }

    // ---- Processing % character
    if (character === "%") {
      return checkPercent(string, index);
    }

    // ---- Processing / character
    // https://sass-lang.com/documentation/operators/numeric#slash-separated-values
    if (character === "/") {
      return checkSlash(string, index, isAfterColon, property);
    }
  }

  return "char";
}

// --------------------------------------------------------------------------
// Functions for checking particular characters (+, -, /)
// --------------------------------------------------------------------------

/**
 * Checks the specified `*` char type: operator, sign (*), part of string
 *
 * @param {string} string - the source string
 * @param {number} index - the index of the character in string to check
 * @returns {string|false}
 *    • "op", if the character is a operator in a math/string operation
 *    • "sign" if it is a sign before a positive number,
 *    • "char" if it is a part of a string or identifier,
 *    • false - if it is none from above (most likely an error)
 */
function checkMultiplication(string, index) {
  const after = string.substring(index + 1);
  const insideFn = isInsideFunctionCall(string, index);

  // e.g. Tailwind @apply *:w-full;
  if (after[0] === ":") {
    return "char";
  }

  if (insideFn.is && insideFn.fn) {
    const fnArgsReg = new RegExp(`${insideFn.fn}\\(([^)]+)\\)`);
    const fnArgs = string.match(fnArgsReg);
    const isSingleMultiplicationChar =
      Array.isArray(fnArgs) && fnArgs[1] === "*";

    // e.g. selector(:has(*))
    if (isSingleMultiplicationChar) {
      return "char";
    }
  }

  return "op";
}

/**
 * Checks the specified `+` char type: operator, sign (+ or -), part of string
 *
 * @param {string} string - the source string
 * @param {number} index - the index of the character in string to check
 * @param {boolean} [isAftercolon] - if the value string a variable
 *    value, a mixin/function parameter default. In such cases + is always an
 *    operator if surrounded by numbers/values with units
 * @returns {string|false}
 *    • "op", if the character is a operator in a math/string operation
 *    • "sign" if it is a sign before a positive number,
 *    • false - if it is none from above (most likely an error)
 */
function checkPlus(string, index, isAftercolon) {
  const before = string.substring(0, index);
  const after = string.substring(index + 1);

  // If the character is at the beginning of the input
  const isAtStart_ = isAtStart(string, index);
  // If the character is at the end of the input
  const isAtEnd_ = isAtEnd(string, index);
  const isWhitespaceBefore = before.search(/\s$/) !== -1;
  const isWhitespaceAfter = after.search(/^\s/) !== -1;

  const isValueWithUnitAfter_ = isValueWithUnitAfter(after);
  const isNumberAfter_ = isNumberAfter(after);
  const isInterpolationAfter_ = isInterpolationAfter(after);
  // The early check above helps prevent deep recursion here
  const isPrecedingOperator_ = isPrecedingOperator(string, index);

  if (isAtStart_) {
    // console.log("+, `+<sth>` or `+ <sth>`")
    return "sign";
  }

  // E.g. `1+1`, `string+#fff`
  if (!isAtStart_ && !isWhitespaceBefore && !isAtEnd_ && !isWhitespaceAfter) {
    // E.g. `1-+1`
    if (isPrecedingOperator_) {
      // console.log('1+1')
      return "sign";
    }

    // console.log("+, no spaces")
    return "op";
  }

  // e.g. `something +something`
  if (!isAtEnd_ && !isWhitespaceAfter) {
    // e.g. `+something`, ` ... , +something`, etc.
    if (isNoOperandBefore(string, index)) {
      // console.log("+, nothing before")
      return "sign";
    }

    // e.g. `sth +10px`, `sth +1`
    if (
      (isValueWithUnitAfter_.is && !isValueWithUnitAfter_.opsBetween) ||
      (isNumberAfter_.is && !isNumberAfter_.opsBetween)
    ) {
      if (isAftercolon === true) {
        // console.log(": 10px +1")
        return "op";
      }

      // e.g. `(sth +10px)`, `fun(sth +1)`
      if (
        isInsideParens(string, index) ||
        isInsideFunctionCall(string, index).is
      ) {
        // console.log("+10px or +1, inside function or parens")
        return "op";
      }

      // e.g. `#{10px +1}`
      if (isInsideInterpolation(string, index)) {
        // console.log('+, #{10px +1}')
        return "op";
      }

      // console.log('+, default')
      return "sign";
    }

    // e.g. `sth +#fff`, `sth +string`, `sth +#{...}`, `sth +$var`
    if (
      isStringAfter(after) ||
      isHexColorAfter(after) ||
      after[0] === "$" ||
      isInterpolationAfter_.is
    ) {
      // e.g. `sth+ +string`
      if (isPrecedingOperator_) {
        // console.log("+10px or +1, before is an operator")
        return "sign";
      }

      // console.log("+#000, +string, +#{sth}, +$var")
      return "op";
    }

    // console.log('sth +sth, default')
    return "op";
  }

  // If the + is after a value, e.g. `$var+`
  if (!isAtStart_ && !isWhitespaceBefore) {
    // It is always an operator. Prior to Sass 4, `#{...}+` was different,
    // but that's not logical and had been fixed.
    // console.log('1+ sth')
    return "op";
  }

  // If it has whitespaces on both sides
  // console.log('sth + sth')
  return "op";
}

/**
 * Checks the specified `-` character: operator, sign (+ or -), part of string
 *
 * @param {string} string - the source string
 * @param {number} index - the index of the character in string to check
 * @returns {string|false}
 *    • "op", if the character is a operator in a math/string operation
 *    • "sign" if it is a sign before a negative number,
 *    • "char" if it is a part of a string or identifier,
 *    • false - if it is none from above (most likely an error)
 */
function checkMinus(string, index) {
  const before = string.substring(0, index);
  const after = string.substring(index + 1);
  // If the character is at the beginning of the input
  const isAtStart_ = isAtStart(string, index);
  // If the character is at the end of the input
  const isAtEnd_ = isAtEnd(string, index);
  const isWhitespaceBefore = before.search(/\s$/) !== -1;
  const isWhitespaceAfter = after.search(/^\s/) !== -1;

  const isValueWithUnitAfter_ = isValueWithUnitAfter(after);
  const isValueWithUnitBefore_ = isValueWithUnitBefore(before);
  const isNumberAfter_ = isNumberAfter(after);
  const isNumberBefore_ = isNumberBefore(before);
  const isInterpolationAfter_ = isInterpolationAfter(after);
  const isParensAfter_ = isParensAfter(after);
  const isParensBefore_ = isParensBefore(before);
  // The early check above helps prevent deep recursion here
  const isPrecedingOperator_ = isPrecedingOperator(string, index);
  const isInsideFunctionCall_ = isInsideFunctionCall(string, index);

  if (isComparisonOperatorBefore(before)) {
    return "sign";
  }

  if (isAtStart_) {
    // console.log("-, -<sth> or - <sth>")
    return "sign";
  }

  // `10 -    11`
  if (!isAtEnd_ && !isAtStart_ && isWhitespaceBefore && isWhitespaceAfter) {
    // console.log("-, Op: 10px -  10px")
    return "op";
  }

  // e.g. `something -10px`
  if (!isAtEnd_ && !isAtStart_ && isWhitespaceBefore && !isWhitespaceAfter) {
    if (isParensAfter_.is) {
      // console.log("-, Op: <sth> -(...)")
      return "op";
    }

    // e.g. `#{10px -1}`, `#{math.acos(-0.5)}`
    if (isInsideInterpolation(string, index)) {
      // e.g. `url(https://my-url.com/image-#{$i -2}-dark.svg)`
      if (isInsideFunctionCall_.fn === "url") {
        return "op";
      }

      /*
      e.g.
      $fooBar: #{color.scale(
        #000000,
        $lightness: -50%,
        $alpha: -50%
      )};
      */
      if (isInsideFunctionCall_.is) {
        return "sign";
      }

      // e.g. `#{$i * -10}px`
      if (isWhitespaceBefore && isNumberAfter_.is && isPrecedingOperator_) {
        return "sign";
      }

      return "op";
    }

    // e.g. `sth -1px`, `sth -1`.
    // Always a sign, even inside parens/function args
    if (
      (isValueWithUnitAfter_.is && !isValueWithUnitAfter_.opsBetween) ||
      (isNumberAfter_.is && !isNumberAfter_.opsBetween)
    ) {
      // console.log("-, sign: -1px or -1")
      return "sign";
    }

    // e.g. `sth --1`, `sth +-2px`
    if (
      (isValueWithUnitAfter_.is && isValueWithUnitAfter_.opsBetween) ||
      (isNumberAfter_.is && isNumberAfter_.opsBetween)
    ) {
      // console.log("-, op: --1px or --1")
      return "op";
    }

    // `<sth> -string`, `<sth> -#{...}`
    if (isStringAfter(after) || isInterpolationAfter_.is) {
      // console.log("-, char: -#{...}")
      return "char";
    }

    // e.g. `#0af -#f0a`, and edge-cases can take a hike
    if (isHexColorAfter(after) && isHexColorBefore(before.trim())) {
      // console.log("-, op: #fff-, -#fff")
      return "op";
    }

    if (after[0] === "$") {
      if (isPrecedingOperator_) {
        // console.log("-, sign: -$var, another operator before")
        return "sign";
      }

      // e.g. prop: -$margin-offset;
      if (isAtStart_) {
        return "sign";
      }

      // If the - is before a variable, then it's most likely an operator
      // console.log("-, op: -$var, NO other operator before")
      return "op";
    }

    // By default let's make it an sign for now
    // console.log('-, sign: default in <sth> -<sth>')
    return "sign";
  }

  // No whitespace before,
  // e.g. `10x- something`
  if (!isAtEnd_ && !isAtStart_ && !isWhitespaceBefore && isWhitespaceAfter) {
    if (isParensBefore_) {
      // console.log('-, op: `(...)- <sth>`')
      return "op";
    }

    // e.g. `#{10px- 1}`
    if (isInsideInterpolation(string, index)) {
      return "op";
    }

    if (isNumberBefore(before) || isHexColorBefore(before)) {
      // console.log('`-, op: 10- <sth>, #aff- <sth>`')
      return "op";
    }

    // console.log('-, char: default in <sth>- <sth>')
    return "char";
  }

  // NO Whitespace,
  // e.g. `10px-1`
  if (!isAtEnd_ && !isAtStart_ && !isWhitespaceBefore && !isWhitespaceAfter) {
    // console.log('no spaces')
    // `<something>-1`, `<something>-10px`
    if (
      (isValueWithUnitAfter_.is && !isValueWithUnitAfter_.opsBetween) ||
      (isNumberAfter_.is && !isNumberAfter_.opsBetween)
    ) {
      // `10px-1`, `1-10px`, `1-1`, `1x-1x`
      if (isValueWithUnitBefore_ || isNumberBefore_) {
        // console.log("-, op: 1-10px")
        return "op";
      }

      // The - could be a "sign" here, but for now "char" does the job
    }

    // `1-$var`
    if (isNumberBefore_ && after[0] === "$") {
      // console.log("-, op: 1-$var")
      return "op";
    }

    // `fn()-10px`
    if (
      isFunctionBefore(before) &&
      ((isNumberAfter_.is && !isNumberAfter_.opsBetween) ||
        (isValueWithUnitAfter_.is && !isValueWithUnitAfter_.opsBetween))
    ) {
      // console.log("-, op: fn()-10px")
      return "op";
    }
  }

  // And in all the other cases it's a character inside a string
  // console.log("-, default: char")
  return "char";
}

/**
 * Checks the specified `/` character: operator, sign (+ or -), part of string
 *
 * @param {string} string - the source string
 * @param {number} index - the index of the character in string to check
 * @param {boolean} [isAfterColon] - if the value string a variable
 *    value, a mixin/function parameter default. In such cases / is always an
 *    operator if surrounded by numbers/values with units
 * @param {string} [property] - the name of the property the string is a value of
 * @returns {string|false}
 *    • "op", if the character is a operator in a math/string operation
 *    • "char" if it gets compiled as-is, e.g. `font: 10px/1.2;`,
 *    • false - if it is none from above (most likely an error)
 */
function checkSlash(string, index, isAfterColon, property) {
  // Trimming these, as spaces before/after a slash don't matter
  const before = string.substring(0, index).trim();
  const after = string.substring(index + 1).trim();

  const isValueWithUnitAfter_ = isValueWithUnitAfter(after);
  const isValueWithUnitBefore_ = isValueWithUnitBefore(before);
  const isNumberAfter_ = isNumberAfter(after);
  const isNumberBefore_ = isNumberBefore(before);
  const isParensAfter_ = isParensAfter(after);
  const isParensBefore_ = isParensBefore(before);

  // FIRST OFF. Interpolation on any of the sides is a NO-GO for division op
  if (isInterpolationBefore(before).is || isInterpolationAfter(after).is) {
    // console.log("/, interpolation")
    return "char";
  }

  // having a dot before probably means a relative path.
  // e.g. url(../../image.png)
  if (isDotBefore(before)) {
    return "char";
  }

  // e.g. `(1px/1)`, `fn(7 / 15)`, but not `url(8/11)`
  const isInsideFn = isInsideFunctionCall(string, index);

  if (isInsideFn.is && isInsideFn.fn === "url") {
    // e.g. `url(https://my-url.com/image-#{$i /2}-dark.svg)`
    if (isInsideInterpolation(string, index)) {
      return "op";
    }

    return "char";
  }

  // In grid shorthands a slash separates grid lines and is never a division,
  // e.g. `grid-area: 1 / 2 / 1 / 2`. It is linted as an operator so that
  // spacing around it is enforced
  if (isGridShorthandProperty(property)) {
    // console.log("/, grid shorthand")
    return "op";
  }

  // e.g. `10px/normal`
  if (isStringBefore(before).is || isStringAfter(after)) {
    // console.log("/, string")
    return "char";
  }

  // For all other value options (numbers, value+unit, hex color)

  // `$var/1`, `#fff/-$var`
  // Here we don't care if there is a sign before the var
  if (isVariableBefore(before) || isVariableAfter(after).is) {
    // console.log("/, variable")
    return "op";
  }

  if (isFunctionBefore(before) || isFunctionAfter(after).is) {
    // console.log("/, function as operand")
    return "op";
  }

  if (isParensBefore_ || isParensAfter_.is) {
    // console.log("/, function as operand")
    return "op";
  }

  // `$var: 10px/2; // 5px`
  if (
    isAfterColon === true &&
    (isValueWithUnitAfter_.is || isNumberAfter_.is) &&
    (isValueWithUnitBefore_ || isNumberBefore_)
  ) {
    return "op";
  }

  // Quick check of the following operator symbol - if it is a math operator
  if (
    // +, *, % count as operators unless after interpolation or at the start
    before.search(/[^{,(}\s]\s*[+*%][^(){},]+$/) !== -1 ||
    // We consider minus as op only if surrounded by whitespaces (` - `);
    before.search(/[^{,(}\s]\s+-\s[^(){},]+$/) !== -1 ||
    // `10/2 * 3`, `10/2 % 3`, with or without spaces
    after.search(/^[^(){},]+[*%]/) !== -1 ||
    // `10px/2px+1`, `10px/2px+ 1`
    after.search(/^[^(){},\s]+\+/) !== -1 ||
    // Anything but `10px/2px +1`, `10px/2px +1px`
    after.search(/^[^(){},\s]+\s+\+\D/) !== -1 ||
    // Following ` -`: only if `$var` after (`10/10 -$var`)
    after.search(/^[^(){},\s]+\s+-(?:\$|\s)/) !== -1 ||
    // Following `-`: only if number after (`10s/10s-10`, `10s/10s-.1`)
    after.search(/^[^(){},\s]+-\.?\d/) !== -1 ||
    // Or if there is a number before anything but string after (not `10s/1-str`,)
    after.search(/^(?:\d*\.)?\d+-\s*[^#a-z_\s]/i) !== -1
  ) {
    // console.log("/, math op around")
    return "op";
  }

  if (
    isInsideParens(string, index) ||
    (isInsideFn.is && isInsideFn.fn !== "url")
  ) {
    // console.log("/, parens or function arg")
    return "op";
  }

  // console.log("/, default")
  return "char";
}

/**
 * Checks if the property is a grid property, i.e. a property whose value
 * may contain slash-separated grid lines, e.g. `grid-area: 1 / 2 / 1 / 2`
 *
 * @param {string} [property] - the name of the property
 * @returns {boolean} true, if the property is a grid property
 */
function isGridShorthandProperty(property) {
  return typeof property === "string" && /^grid(?:-|$)/i.test(property);
}

/**
 * Checks if a slash separates grid values, as opposed to a division nested in
 * a function, parentheses or interpolation
 *
 * @param {string} string - the input string
 * @param {number} index - the index of the slash
 * @param {string} [property] - the name of the property
 * @returns {boolean} true, if the slash is a grid separator
 */
export function isGridSeparator(string, index, property) {
  const before = string.substring(0, index);

  return (
    /^grid(?:-(?:area|column|row|template))?$/i.test(property ?? "") &&
    before.split(/[({]/).length === before.split(/[)}]/).length
  );
}

/**
 * Checks the specified `%` character: operator or part of value
 *
 * @param {string} string - the source string
 * @param {number} index - the index of the character in string to check
 * @returns {string|false}
 *    • "op", if the character is a operator in a math/string operation
 *    • "char" if it gets compiled as-is, e.g. `width: 10%`,
 *    • false - if it is none from above (most likely an error)
 */
function checkPercent(string, index) {
  // Trimming these, as spaces before/after a slash don't matter
  const before = string.substring(0, index);
  const after = string.substring(index + 1);

  // If the character is at the beginning of the input
  const isAtStart_ = isAtStart(string, index);
  // If the character is at the end of the input
  const isAtEnd_ = isAtEnd(string, index);
  const isWhitespaceBefore = before.search(/\s$/) !== -1;
  const isWhitespaceAfter = after.search(/^\s/) !== -1;

  const isParensBefore_ = isParensBefore(before);

  // FIRST OFF. Interpolation on any of the sides is a NO-GO
  if (
    isInterpolationBefore(before.trim()).is ||
    isInterpolationAfter(after.trim()).is
  ) {
    // console.log("%, interpolation")
    return "char";
  }

  if (isAtStart_ || isAtEnd_) {
    // console.log("%, start/end")
    return "char";
  }

  // In `<sth> %<sth>` it's most likely an operator (except for interpolation
  // checked above)
  if (isWhitespaceBefore && !isWhitespaceAfter) {
    // console.log("%, `<sth> %<sth>`")
    return "op";
  }

  // `$var% 1`, `$var%1`, `$var%-1`
  if (isVariableBefore(before) || isParensBefore_) {
    // console.log("%, after a variable, function or parens")
    return "op";
  }

  // in all other cases in `<sth>% <sth>` it is most likely a unit
  if (!isWhitespaceBefore && isWhitespaceAfter) {
    // console.log("%, `<sth>% <sth>`")
    return "char";
  }

  // console.log("%, default")
  return "char";
}

// --------------------------------------------------------------------------
// Lots of elementary helpers
// --------------------------------------------------------------------------

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean}
 */
function isAtStart(string, index) {
  const before = string.substring(0, index).trim();

  return before.length === 0 || before.search(/[({,]$/) !== -1;
}

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean}
 */
function isAtEnd(string, index) {
  const after = string.substring(index + 1).trim();

  return after.length === 0 || after.search(/^[,)}]/) !== -1;
}

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean}
 */
function isInsideParens(string, index) {
  const before = string.substring(0, index).trim();
  const after = string.substring(index + 1).trim();

  return (
    before.search(/(?:^|[,{\s])\([^(){},]+$/) !== -1 &&
    after.search(/^[^(){},\s]+\s*\)/) !== -1
  );
}

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean}
 */
function isInsideInterpolation(string, index) {
  const before = string.substring(0, index).trim();

  return before.search(/#\{[^}]*$/) !== -1;
}

/**
 * Checks if the character is inside a function arguments
 *
 * @param {string} string - the input string
 * @param {number} index - current character index
 * @returns {{ is: boolean, fn: string | null }} `is`: inside function arguments; `fn`: the function name
 */
export function isInsideFunctionCall(string, index) {
  /** @type {{ is: boolean, fn: string | null }} */
  const result = { is: false, fn: null };
  const before = string.substring(0, index).trim();
  const after = string.substring(index + 1).trim();
  const beforeMatch = before.match(/(?:[a-z_-][\w-]*\()?(:?[a-z_-][\w-]*)\(/i);

  if (beforeMatch && beforeMatch[0] && after.search(/^[^(]+\)/g) !== -1) {
    result.is = true;
    result.fn = beforeMatch[1] ?? null;
  }

  return result;
}

/**
 * Checks if the character is inside the argument list of the CSS `type()`
 * function (https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/type),
 * where angle brackets denote a CSS data type rather than comparison operators,
 * e.g. the `<color>` in `attr(data-color type(<color>))`
 *
 * @param {string} string - the input string
 * @param {number} index - current character index
 * @returns {boolean}
 */
function isInsideTypeFunctionCall(string, index) {
  const before = string.substring(0, index);

  // The character is inside `type(...)` if the nearest unclosed `(`
  // before it belongs to a `type(` call
  return /(?:^|[^\w-])type\([^()]*$/i.test(before);
}

/**
 * Checks if there is a string before the character.
 * Also checks if there is a math operator in between
 *
 * @param {string} before - the input string that preceses the character
 * @returns {OperandCheck} `is`: there is a string; `opsBetween`: there are operators in between
 */
function isStringBefore(before) {
  const result = { is: false, opsBetween: false };
  const stringOpsClipped = before.replace(/(?:\s*[+/*%]|\s+-)+$/, "");

  if (stringOpsClipped !== before) {
    result.opsBetween = true;
  }

  // If it is quoted
  if (stringOpsClipped.at(-1) === '"' || stringOpsClipped.at(-1) === "'") {
    result.is = true;
  } else if (
    stringOpsClipped.search(
      /(?:^|[/(){},: ])(?:[a-z_][\w-]*|-+[a-z_][\w-]*)$/i
    ) !== -1
  ) {
    // First pattern: a1, a1a, a-1,
    result.is = true;
  }

  return result;
}

/**
 * @param {string} after
 * @returns {boolean}
 */
function isStringAfter(after) {
  const stringTrimmed = after.trim();

  // If it is quoted
  if (stringTrimmed[0] === '"' || stringTrimmed[0] === "'") return true;

  // e.g. `a1`, `a1a`, `a-1`, and even `--s323`
  return (
    stringTrimmed.search(/^(?:[a-z_][\w-]*|-+[a-z_][\w-]*)(?:$|[)}, ])/i) !== -1
  );
}

/**
 * @param {string} after
 * @returns {OperandCheck}
 */
function isInterpolationAfter(after) {
  const result = { is: false, opsBetween: false };
  const matches = after.match(/^\s*([+/*%-]\s*)*#\{/);

  if (matches) {
    if (matches[0]) {
      result.is = true;
    }

    if (matches[1]) {
      result.opsBetween = true;
    }
  }

  return result;
}

/**
 * @param {string} after
 * @returns {OperandCheck}
 */
function isParensAfter(after) {
  const result = { is: false, opsBetween: false };
  const matches = after.match(/^\s*([+/*%-]\s*)*\(/);

  if (matches) {
    if (matches[0]) {
      result.is = true;
    }

    if (matches[1]) {
      result.opsBetween = true;
    }
  }

  return result;
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isParensBefore(before) {
  return before.search(/\)\s*$/) !== -1;
}

/**
 * Checks if there is an interpolation before the character.
 * Also checks if there is a math operator in between
 *
 * @param {string} before - the input string that preceses the character
 * @returns {OperandCheck} `is`: there is an interpolation; `opsBetween`: there are operators in between
 */
function isInterpolationBefore(before) {
  const result = { is: false, opsBetween: false };
  // Removing preceding operators if any
  const beforeOpsClipped = before.replace(/(?:\s*[+/*%-])+$/, "");

  if (beforeOpsClipped !== before) {
    result.opsBetween = true;
  }

  if (beforeOpsClipped.at(-1) === "}") {
    result.is = true;
  }

  return result;
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isValueWithUnitBefore(before) {
  // 1px, 0.1p-x, .2p-, 11.2pdf-df1df_
  // Surprisingly, ` d.10px` - .10px is separated from a sequence
  // and is considered a value with a unit
  return before.trim().search(/(?:^|[/(, .])\d[\w-]+$/) !== -1;
}

/**
 * @param {string} after
 * @returns {OperandCheck}
 */
function isValueWithUnitAfter(after) {
  const result = { is: false, opsBetween: false };
  // 1px, 0.1p-x, .2p-, 11.2pdf-dfd1f_
  // Again, ` d.10px` - .10px is separated from a sequence
  // and is considered a value with a unit
  const matches = after.match(
    /^\s*([+/*%-]\s*)*(?:\d+(?:\.\d+)?|\.\d+)[a-z_-]+(?:$|[)}, ])/i
  );

  if (matches) {
    if (matches[0]) {
      result.is = true;
    }

    if (matches[1]) {
      result.opsBetween = true;
    }
  }

  return result;
}

/**
 * @param {string} after
 * @returns {OperandCheck}
 */
function isNumberAfter(after) {
  const result = { is: false, opsBetween: false };
  const matches = after.match(
    /^\s*([+/*%-]\s*)*(?:\d+(?:\.\d+)?|\.\d+)(?:$|[)}, ])/
  );

  if (matches) {
    if (matches[0]) {
      result.is = true;
    }

    if (matches[1]) {
      result.opsBetween = true;
    }
  }

  return result;
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isNumberBefore(before) {
  return (
    before.trim().search(/(?:^|[/(){},\s])(?:\d+(?:\.\d+)?|\.\d+)$/) !== -1
  );
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isVariableBefore(before) {
  return before.trim().search(/\$[\w-]+$/) !== -1;
}

/**
 * @param {string} after
 * @returns {OperandCheck}
 */
function isVariableAfter(after) {
  const result = { is: false, opsBetween: false };
  const matches = after.match(/^\s*([+/*%-]\s*)*\$/);

  if (matches) {
    if (matches[0]) {
      result.is = true;
    }

    if (matches[1]) {
      result.opsBetween = true;
    }
  }

  return result;
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isDotBefore(before) {
  return before.at(-1) === ".";
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isFunctionBefore(before) {
  return before.trim().search(/[\w-]\(.*?\)\s*$/) !== -1;
}

/**
 * @param {string} after
 * @returns {OperandCheck}
 */
function isFunctionAfter(after) {
  const result = { is: false, opsBetween: false };
  // `-fn()` is a valid function name, so if a - should be a sign/operator,
  // it must have a space after
  const matches = after.match(/^\s*(-\s+|[+/*%]\s*)*[a-z_-][\w-]*\(/i);

  if (matches) {
    if (matches[0]) {
      result.is = true;
    }

    if (matches[1]) {
      result.opsBetween = true;
    }
  }

  return result;
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isComparisonOperatorBefore(before) {
  return before.search(/(?:[><=!]=|[<>])\s+$/) !== -1;
}

/**
 * Checks if the input string is a hex color value
 *
 * @param {string} string - the input
 * @returns {boolean} true, if the input is a hex color
 */
function isHexColor(string) {
  return string.trim().search(/^#(?:[\da-f]{3}|[\da-f]{6})$/i) !== -1;
}

/**
 * @param {string} after
 * @returns {boolean}
 */
function isHexColorAfter(after) {
  const afterTrimmed = after.replace(/[)},+/*%\-\s].*$/s, "").trim();

  return isHexColor(afterTrimmed);
}

/**
 * @param {string} before
 * @returns {boolean}
 */
function isHexColorBefore(before) {
  return (
    before.search(/(?:[/(){},+*%\-s]|^)#(?:[\da-f]{3}|[\da-f]{6})$/i) !== -1
  );
}

/**
 * Checks if there is no operand before the current char
 * In other words, the current char is at the start of a possible operation,
 * e.g. at the string start, after the opening paren or after a comma
 *
 * @param {string} string - the input string
 * @param {number} index - current char's position in string
 * @returns {boolean}
 */
function isNoOperandBefore(string, index) {
  const before = string.substring(0, index).trim();

  return before.length === 0 || before.search(/[({,]&/) !== -1;
}

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean}
 */
function isPrecedingOperator(string, index) {
  let prevCharIndex = -1;

  for (let i = index - 1; i >= 0; i--) {
    if (string.charAt(i).search(/\s/) === -1) {
      prevCharIndex = i;
      break;
    }
  }

  if (prevCharIndex === -1) {
    return false;
  }

  if (mathOperatorCharType(string, prevCharIndex) === "op") {
    return true;
  }

  return false;
}
