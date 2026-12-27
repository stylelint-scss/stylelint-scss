import { ParseErrorMessage, calcFromComponentValues } from "@csstools/css-calc";
import { TokenType, tokenize } from "@csstools/css-tokenizer";
import {
  lexer as cssTreelexer,
  definitionSyntax,
  find,
  fork,
  parse,
  string
} from "css-tree";
import {
  isFunctionNode,
  parseListOfComponentValues,
  stringify,
  walk
} from "@csstools/css-parser-algorithms";
import stylelint from "stylelint";

import {
  atRuleRegexes,
  mathFunctions,
  mayIncludeRegexes
} from "../../utils/regexes.js";
import { isAtRule, isDeclaration } from "../../utils/typeGuards.js";
import {
  isDollarVar,
  isFunctionCall,
  isIfStatement,
  isNestedProperty,
  isRegExp,
  isString
} from "../../utils/validateTypes.js";
import declarationValueIndex from "../../utils/declarationValueIndex.js";
import { extractFunctionName } from "../../utils/extractFunctionName.js";
import findOperators from "../../utils/sassValueParser/index.js";
import getDeclarationValue from "../../utils/getDeclarationValue.js";
import { isCustomPropertyName } from "../../utils/isCustomPropertyName.js";
import isDescriptorDeclaration from "../../utils/isDescriptorDeclaration.js";
import isStandardSyntaxDeclaration from "../../utils/isStandardSyntaxDeclaration.js";
import isStandardSyntaxProperty from "../../utils/isStandardSyntaxProperty.js";
import isStandardSyntaxValue from "../../utils/isStandardSyntaxValue.js";
import namespace from "../../utils/namespace.js";
import { nestingSupportedAtKeywords } from "../../utils/atKeywords.js";
import optionsMatchesEntry from "../../utils/optionsMatchesEntry.js";
import { parseFunctionArguments } from "../../utils/parseFunctionArguments.js";
import ruleUrl from "../../utils/ruleUrl.js";
import syntaxPatchesJson from "@csstools/css-syntax-patches-for-csstree" with { type: "json" };
import validateObjectWithArrayProps from "../../utils/validateObjectWithArrayProps.js";
import validateObjectWithProps from "../../utils/validateObjectWithProps.js";

const { next: syntaxPatches } = syntaxPatchesJson;

const { utils } = stylelint;

const ruleName = namespace("declaration-property-value-no-unknown");

const messages = utils.ruleMessages(ruleName, {
  rejected: (property, value, syntax) =>
    `Unknown value "${value}" for property "${property}"${syntax ? `, registered as "${syntax}"` : ""}`,
  rejectedParseError: (property, value) =>
    `Cannot parse property value "${value}" for property "${property}"`,
  rejectedMath: (property, expression) =>
    `Invalid math expression "${expression}" for property "${property}"`
});

const meta = {
  url: ruleUrl(ruleName)
};

const SYNTAX_DESCRIPTOR = /^syntax$/i;

// A color Sass functions accept, which excludes `currentcolor` and `color-mix()`.
const SASS_COLOR = "[ <hex-color> | <named-color> | <color-function> ]";

// Sass color functions named like CSS ones.
// https://sass-lang.com/documentation/modules/#global-functions
const SASS_TYPES = {
  "rgb()": `${syntaxPatches.types["rgb()"]} | rgb( ${SASS_COLOR} , <alpha-value> )`,
  "rgba()": `${syntaxPatches.types["rgba()"]} | rgba( ${SASS_COLOR} , <alpha-value> )`,
  "color-function": `${syntaxPatches.types["color-function"]}
    | grayscale( ${SASS_COLOR} )
    | invert( ${SASS_COLOR} [ , <number-percentage> [ , <ident> ]? ]? )
    | saturate( ${SASS_COLOR} , <number-percentage> )`,
  "opacity-value": `| opacity( ${SASS_COLOR} )`
};

const UPPERCASE_FUNCTION = /[A-Z][\w-]*\(/;

const UNSUPPORTED_FUNCTIONS_IN_CSSTREE = new Set([
  "clamp",
  "min",
  "max",
  "env"
]);

// Lowercased, as CSS function names are case-insensitive but css-tree has e.g. `translateX()`.
const CSSTREE_FUNCTION_NAMES = new Set(
  Object.keys(cssTreelexer.types)
    .filter(name => name.endsWith("()"))
    .map(name => name.toLowerCase())
);

/** @type {WeakMap<object, Set<string>>} */
const validMatchesCacheByLexer = new WeakMap();
const MAX_CACHE_SIZE = 10000;

function hasDollarVarArg(functionCall) {
  for (const i of parseFunctionArguments(functionCall)) {
    if (isFunctionCall(i.value)) return hasDollarVarArg(i.value);

    if (isDollarVar(i.value)) return true;
  }

  return false;
}

const mathOperators = ["+", "/", "-", "*", "%"];

const rule = (primary, secondaryOptions) => {
  return (root, result) => {
    const validOptions = utils.validateOptions(
      result,
      ruleName,
      { actual: primary },
      {
        actual: secondaryOptions,
        possible: {
          ignoreProperties: [validateObjectWithArrayProps(isString, isRegExp)],
          propertiesSyntax: [validateObjectWithProps(isString)],
          typesSyntax: [validateObjectWithProps(isString)]
        },
        optional: true
      }
    );

    if (!validOptions) {
      return;
    }

    /** @type {(name: string, propValue: string) => boolean} */
    const isPropIgnored = (name, value) =>
      optionsMatchesEntry(secondaryOptions, "ignoreProperties", name, value);

    const languageSyntax = result.stylelint.config?.languageOptions?.syntax;

    const propertiesSyntax = {
      ...syntaxPatches.properties,
      ...languageSyntax?.properties,
      ...secondaryOptions?.propertiesSyntax
    };
    const userTypes = {
      ...languageSyntax?.types,
      ...secondaryOptions?.typesSyntax
    };

    const userFunctionTypes = Object.keys(userTypes).filter(name =>
      name.endsWith("()")
    );
    const knownFunctionNames = userFunctionTypes.length
      ? new Set([
          ...CSSTREE_FUNCTION_NAMES,
          ...userFunctionTypes.map(name => name.toLowerCase())
        ])
      : CSSTREE_FUNCTION_NAMES;

    /** @type {Map<string, string>} */
    const typedCustomPropertyNames = new Map();
    /** @type {Map<string, string>} */
    const registeredSyntaxes = new Map();

    /** @type {Set<string>} */
    const declaredFunctions = new Set();

    // Unless we tracked return values of declared functions, they're all valid.
    root.walkAtRules("function", atRule => {
      const name = extractFunctionName(atRule.params)[1];

      if (name) declaredFunctions.add(name.replaceAll("_", "-"));
    });

    root.walkAtRules(atRuleRegexes.propertyName, atRule => {
      const propName = atRule.params.trim();

      if (!atRule.nodes || !isCustomPropertyName(propName)) return;

      for (const node of atRule.nodes) {
        if (isDeclaration(node) && SYNTAX_DESCRIPTOR.test(node.prop)) {
          const value = node.value.trim();
          const unquoted = string.decode(value);

          // Only string values are valid.
          // We can not check the syntax of this property.
          if (unquoted === value) continue;

          // Any value is allowed in this custom property.
          // We don't need to check this property.
          if (unquoted === "*") continue;

          try {
            definitionSyntax.parse(unquoted);
          } catch {
            continue;
          }

          // https://github.com/csstree/csstree/pull/256
          // We can circumvent this issue by prefixing the property name,
          // making it a vendor-prefixed property instead of a custom property.
          // No one should be using `-stylelint--` as a property prefix.
          //
          // When this is resolved `typedCustomPropertyNames` can become a `Set<string>`
          // and the prefix can be removed.
          const prefixedPropName = `-stylelint${propName}`;

          typedCustomPropertyNames.set(propName, prefixedPropName);
          registeredSyntaxes.set(propName, unquoted);
          propertiesSyntax[prefixedPropName] = unquoted;
        }
      }
    });

    const forkLexer = sassTypes =>
      fork({
        properties: propertiesSyntax,
        types: { ...syntaxPatches.types, ...sassTypes, ...userTypes }
      }).lexer;
    const forkedLexer = forkLexer(SASS_TYPES);
    /** @type {typeof forkedLexer | undefined} */
    let cssLexer;

    // A syntax referencing an unknown type throws when matched, so leave it untyped.
    if (typedCustomPropertyNames.size > 0) {
      try {
        const brokenProperties = new Set(forkedLexer.validate()?.properties);

        for (const [propName, prefixedPropName] of typedCustomPropertyNames) {
          if (brokenProperties.has(prefixedPropName))
            typedCustomPropertyNames.delete(propName);
        }
      } catch {
        // An unparseable user syntax option stops validate(), so trust no registered syntax.
        typedCustomPropertyNames.clear();
      }
    }

    let validMatchesCache = validMatchesCacheByLexer.get(forkedLexer);

    if (!validMatchesCache) {
      validMatchesCache = new Set();
      validMatchesCacheByLexer.set(forkedLexer, validMatchesCache);
    }

    root.walkDecls(decl => {
      let { prop } = decl;
      const { parent } = decl;
      const value = getDeclarationValue(decl);

      // Handle nested properties by reasigning `prop` to the compound property.
      if (
        (parent.selector && isNestedProperty(parent.selector)) ||
        parent.type === "decl"
      ) {
        let pointer = parent;
        let parentSelector = pointer.selector
          ? pointer.selector
              .split(" ")
              ?.filter(sel => sel[sel.length - 1] === ":")[0]
          : parent.prop;

        prop = String(decl.prop);
        while (parentSelector && parentSelector.substring(0, 2) !== "--") {
          prop = `${parentSelector.replace(":", "")}-${prop}`;
          pointer = pointer.parent;
          parentSelector = pointer.selector
            ? pointer.selector
                .split(" ")
                .filter(sel => sel[sel.length - 1] === ":")[0]
            : pointer.prop;
        }
      }

      // csstree/csstree#243
      // NOTE: CSSTree's `fork()` doesn't support `-moz-initial`, but it may be possible in the future.
      if (/^-moz-initial$/i.test(value)) return;

      if (!isStandardSyntaxDeclaration(decl)) return;

      if (isDescriptorDeclaration(decl)) return;

      if (!isStandardSyntaxProperty(prop)) return;

      if (!isStandardSyntaxValue(value)) return;

      if (isCustomPropertyName(prop) && !typedCustomPropertyNames.has(prop))
        return;

      // Sass omits these declarations, except for custom properties.
      if (
        decl.value.trim() === "null" &&
        !decl.important &&
        !isCustomPropertyName(prop)
      )
        return;

      if (isPropIgnored(prop, value)) return;

      // TODO: csstree treats any value containing `var()` as valid, even if the `var()` expression itself is invalid.
      // csstree should be updated to mark invalidate values that contain invalid `var()` expressions.
      // skipping parsing by returning early until this is resolved upstream.
      if (/\bvar\s*\(/i.test(value)) return;

      const cacheKey = isCustomPropertyName(prop) ? null : `${prop}:${value}`;

      if (cacheKey && validMatchesCache.has(cacheKey)) return;

      // Unless we tracked values of variables, they're all valid.
      if (value.match(/\$[\w-]+/)?.some(isDollarVar)) return;

      if (value.split(" ").some(val => hasDollarVarArg(val))) return;

      if (containsNamespacedFunction(value)) return;

      // Sass evaluates neither custom properties nor uppercase function names.
      const lexer =
        isCustomPropertyName(prop) || UPPERCASE_FUNCTION.test(value)
          ? (cssLexer ??= forkLexer())
          : forkedLexer;

      // Check if value contains math functions that need validation
      const [
        mathFuncResult,
        mathFuncResultStartOffset,
        mathFuncResultEndOffset
      ] = validateMathFunctions(
        value,
        prop,
        lexer,
        typedCustomPropertyNames,
        declaredFunctions
      );

      if (mathFuncResult === "valid" || mathFuncResult === "skip-validation") {
        if (cacheKey && validMatchesCache.size < MAX_CACHE_SIZE)
          validMatchesCache.add(cacheKey);

        return;
      }

      if (mathFuncResult === "invalid") {
        const valueIndex = declarationValueIndex(decl);

        let expression = value;
        let index = valueIndex;
        let endIndex = index + expression.length;

        if (
          mathFuncResultStartOffset !== -1 &&
          mathFuncResultEndOffset !== -1
        ) {
          expression = value.slice(
            mathFuncResultStartOffset,
            mathFuncResultEndOffset
          );

          index = valueIndex + mathFuncResultStartOffset;
          endIndex = index + expression.length;
        }

        utils.report({
          message: messages.rejectedMath,
          messageArgs: [prop, expression],
          node: decl,
          index,
          endIndex,
          result,
          ruleName
        });

        return;
      }

      /** @type {import('css-tree').CssNode} */
      let cssTreeValueNode;

      try {
        cssTreeValueNode = parse(value, { context: "value", positions: true });

        if (
          containsCustomFunction(
            cssTreeValueNode,
            declaredFunctions,
            knownFunctionNames
          )
        )
          return;

        // Top-level parentheses are Sass grouping, e.g. `(calc(100% - 10px))`.
        if (cssTreeValueNode.children.some(node => node.type === "Parentheses"))
          return;
      } catch {
        const index = declarationValueIndex(decl);
        const endIndex = index + value.length;

        // Ignore parse errors for `attr()`, `if()` and custom functions
        // See: https://github.com/stylelint/stylelint/issues/8779
        if (/(?:^|[^\w-])(?:attr|if|--[\w-]+)\(/i.test(value)) return;

        // Hidden declarations
        if (isIfStatement(value)) return;

        if (hasDollarVarArg(value)) return;

        if (hasSassMathOperator(value)) return;

        utils.report({
          message: messages.rejectedParseError,
          messageArgs: [prop, value],
          node: decl,
          index,
          endIndex,
          result,
          ruleName
        });

        return;
      }

      const { error } =
        parent &&
        isAtRule(parent) &&
        !nestingSupportedAtKeywords.has(parent.name.toLowerCase())
          ? lexer.matchAtruleDescriptor(parent.name, prop, cssTreeValueNode)
          : lexer.matchProperty(
              typedCustomPropertyNames.get(prop) ?? prop,
              cssTreeValueNode
            );

      if (!error) {
        if (cacheKey && validMatchesCache.size < MAX_CACHE_SIZE)
          validMatchesCache.add(cacheKey);

        return;
      }

      if (!("mismatchLength" in error)) return;

      const { name, rawMessage, loc } = error;

      if (name !== "SyntaxMatchError") return;

      if (rawMessage !== "Mismatch") return;

      const valueIndex = declarationValueIndex(decl);
      const mismatchValue = value.slice(loc.start.offset, loc.end.offset);

      if (hasSassMathOperator(value)) return;

      const functionNode = find(
        cssTreeValueNode,
        node =>
          node.type === "Function" &&
          node.loc !== undefined &&
          loc.start.offset >= node.loc.start.offset &&
          loc.end.offset <= node.loc.end.offset
      );

      if (functionNode?.loc) {
        const valueFunction = value.slice(
          functionNode.loc.start.offset,
          functionNode.loc.end.offset
        );

        const index = valueIndex + functionNode.loc.start.offset;
        const endIndex = index + valueFunction.length;

        utils.report({
          message: messages.rejected,
          messageArgs: [prop, valueFunction, registeredSyntaxes.get(prop)],
          node: decl,
          index,
          endIndex,
          result,
          ruleName
        });

        return;
      }

      utils.report({
        message: messages.rejected,
        messageArgs: [prop, mismatchValue, registeredSyntaxes.get(prop)],
        node: decl,
        index: valueIndex + loc.start.offset,
        endIndex: valueIndex + loc.end.offset,
        result,
        ruleName
      });
    });
  };
};

/**
 * @param {string} name
 * @param {Set<string>} declaredFunctions
 * @returns {boolean}
 */
function isUnsupportedFunction(name, declaredFunctions) {
  // Sass function names are case-sensitive, and `-` and `_` are the same character.
  return (
    UNSUPPORTED_FUNCTIONS_IN_CSSTREE.has(name.toLowerCase()) ||
    declaredFunctions.has(name.replaceAll("_", "-"))
  );
}

/**
 * @see csstree/csstree#245 env
 * @param {import('css-tree').CssNode} cssTreeNode
 * @param {Set<string>} declaredFunctions
 * @returns {boolean}
 */
function containsFunctionsNotSupportedInCSSTree(
  cssTreeNode,
  declaredFunctions
) {
  return Boolean(
    find(
      cssTreeNode,
      node =>
        node.type === "Function" &&
        isUnsupportedFunction(node.name, declaredFunctions)
    )
  );
}

/**
 * @param {import('css-tree').CssNode} cssTreeNode
 * @param {Set<string>} declaredFunctions
 * @param {Set<string>} knownFunctionNames - Lowercased, e.g. `rgb()`
 * @returns {boolean}
 */
function containsCustomFunction(
  cssTreeNode,
  declaredFunctions,
  knownFunctionNames
) {
  return Boolean(
    find(cssTreeNode, node => {
      if (node.type !== "Function") return false;

      const name = node.name.toLowerCase();

      return (
        isUnsupportedFunction(node.name, declaredFunctions) ||
        !knownFunctionNames.has(`${name}()`)
      );
    })
  );
}

/**
 * Check if a value contains a namespaced function call.
 * @param {string} value
 * @returns {boolean}
 */
function containsNamespacedFunction(value) {
  return /[\w-]+\.[\w-]+\(/.test(value);
}

/**
 * Check for Sass math operators, ignoring CSS math functions where they are CSS operators.
 *
 * @param {string} value
 * @returns {boolean}
 */
function hasSassMathOperator(value) {
  let outsideMathFunctions = value;

  if (mayIncludeRegexes.mathFunction.test(value)) {
    walk(parseListOfComponentValues(tokenize({ css: value })), ({ node }) => {
      if (
        !isFunctionNode(node) ||
        !mathFunctions.has(node.getName().toLowerCase())
      )
        return;

      const tokens = node.tokens();
      const start = tokens[0][2];
      const end = tokens[tokens.length - 1][3] + 1;

      outsideMathFunctions =
        outsideMathFunctions.slice(0, start) +
        "0".repeat(end - start) +
        outsideMathFunctions.slice(end);
    });
  }

  return findOperators({ string: outsideMathFunctions }).some(o =>
    mathOperators.includes(o.symbol)
  );
}

/**
 * Detect `calc-size()` with the `size` keyword in its arguments.
 *
 * @param {Array<import('@csstools/css-parser-algorithms').ComponentValue>} componentValues
 * @returns {boolean}
 */
function containsCalcSizeWithSizeKeyword(componentValues) {
  let contains = false;

  walk(componentValues, ({ node }) => {
    if (!isFunctionNode(node) || node.getName().toLowerCase() !== "calc-size")
      return;

    contains = node
      .tokens()
      .some(
        token =>
          token[0] === TokenType.Ident &&
          token[4]?.value.toLowerCase() === "size"
      );

    if (contains) return false; // halt
  });

  return contains;
}

/**
 * Validate math functions (calc, min, max, clamp, etc.) in a CSS value.
 * Uses @csstools/css-calc to solve expressions and validate the result.
 *
 * @param {string} value - The CSS property value
 * @param {string} prop - The property name
 * @param {ReturnType<import('css-tree')['fork']>['lexer']} lexer - The csstree lexer
 * @param {Map<string, string>} typedCustomPropertyNames - Map of typed custom property names
 * @param {Set<string>} declaredFunctions - Names of `@function`s declared in the file
 * @returns {['undetermined' | 'valid' | 'invalid' | 'skip-validation', number, number]} - The validation result
 */
function validateMathFunctions(
  value,
  prop,
  lexer,
  typedCustomPropertyNames,
  declaredFunctions
) {
  // If the value doesn't contain any math functions, continue with normal validation
  if (!mayIncludeRegexes.mathFunction.test(value))
    return ["undetermined", -1, -1];

  const nodes = parseListOfComponentValues(tokenize({ css: value }), {});

  if (containsCalcSizeWithSizeKeyword(nodes)) {
    return ["skip-validation", -1, -1];
  }

  /** @type {Array<import('@csstools/css-calc').ParseError>} */
  const calcParseErrors = [];

  // Try to solve the math expression
  const solvedNodes = calcFromComponentValues([nodes], {
    onParseError: err => {
      calcParseErrors.push(err);
    }
  });

  // Check if any known errors were detected during parsing
  for (const calcParseError of calcParseErrors) {
    switch (calcParseError.message) {
      case ParseErrorMessage.UnexpectedAdditionOfDimensionOrPercentageWithNumber:
      case ParseErrorMessage.UnexpectedSubtractionOfDimensionOrPercentageWithNumber:
        return [
          "invalid",
          calcParseError.sourceStart,
          calcParseError.sourceEnd + 1
        ];

      default:
        break;
    }
  }

  const solvedValue = stringify(solvedNodes);

  // For other cases where calc can't be fully solved (like 100% - 10px),
  // skip validation and let csstree handle it (csstree allows these)
  if (mayIncludeRegexes.mathFunction.test(solvedValue)) {
    return ["undetermined", -1, -1];
  }

  // If the expression was fully solved (no more math functions),
  // validate the result with csstree
  try {
    const solvedCssTreeNode = parse(solvedValue, {
      context: "value",
      positions: true
    });

    if (
      containsFunctionsNotSupportedInCSSTree(
        solvedCssTreeNode,
        declaredFunctions
      )
    ) {
      return ["skip-validation", -1, -1];
    }

    const { error } = lexer.matchProperty(
      typedCustomPropertyNames.get(prop) ?? prop,
      solvedCssTreeNode
    );

    // If the solved value is valid, skip further validation
    if (!error) return ["valid", -1, -1];

    // If the solved value is invalid, it means the calc result type doesn't match the property
    // e.g., calc(2) for height: results in a number "2", but height expects a length
    if (
      "mismatchLength" in error &&
      error.name === "SyntaxMatchError" &&
      error.rawMessage === "Mismatch"
    ) {
      const startOffset = error.loc.start.offset;
      const endOffset = error.loc.end.offset;

      // Lookup the original source position of the invalid expression
      // by finding the tokens that correspond to the positions reported by csstree
      const solvedTokens = solvedNodes.flatMap(componentValues =>
        componentValues.flatMap(node => node.tokens())
      );
      let counter = 0;
      let startToken;
      let endToken;

      solvedTokens.forEach(token => {
        if (startOffset === counter) {
          startToken = token;
        }

        counter += token[1].length;

        if (endOffset === counter) {
          endToken = token;
        }
      });

      if (!startToken || !endToken) return ["invalid", -1, -1];

      return ["invalid", startToken[2], endToken[3] + 1];
    }
  } catch {
    // If parsing fails, continue with normal validation
    return ["undetermined", -1, -1];
  }

  return ["undetermined", -1, -1];
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
