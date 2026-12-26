import atRuleParamIndex from "../../utils/atRuleParamIndex.js";
import declarationValueIndex from "../../utils/declarationValueIndex.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("dimension-no-non-numeric-values");

const messages = utils.ruleMessages(ruleName, {
  rejected: unit =>
    `Expected "$value * 1${unit}" instead of "#{$value}${unit}". Consider writing "value" in terms of ${unit} originally.`
});

const meta = {
  url: ruleUrl(ruleName)
};

export const units = [
  // Font-relative lengths:
  // https://www.w3.org/TR/css-values-4/#font-relative-lengths
  "em",
  "ex",
  "cap",
  "ch",
  "ic",
  "rem",
  "lh",
  "rlh",

  // Viewport-relative lengths:
  // https://www.w3.org/TR/css-values-4/#viewport-relative-lengths
  "vw",
  "vh",
  "vi",
  "vb",
  "vmin",
  "vmax",

  // Absolute lengths:
  // https://www.w3.org/TR/css-values-4/#absolute-lengths
  "cm",
  "mm",
  "Q",
  "in",
  "pc",
  "pt",
  "px",

  // Angle units:
  // https://www.w3.org/TR/css-values-4/#angles
  "deg",
  "grad",
  "rad",
  "turn",

  // Duration units:
  // https://www.w3.org/TR/css-values-4/#time
  "s",
  "ms",

  // Frequency units:
  // https://www.w3.org/TR/css-values-4/#frequency
  "Hz",
  "kHz",

  // Root font-relative lengths:
  // https://www.w3.org/TR/css-values-4/#font-relative-lengths
  "rex",
  "rcap",
  "rch",
  "ric",

  // Container query lengths:
  // https://www.w3.org/TR/css-contain-3/#container-lengths
  "cqw",
  "cqh",
  "cqi",
  "cqb",
  "cqmin",
  "cqmax",

  // Small, large and dynamic viewport-relative lengths:
  // https://www.w3.org/TR/css-values-4/#viewport-relative-lengths
  "svw",
  "svh",
  "svi",
  "svb",
  "svmin",
  "svmax",
  "lvw",
  "lvh",
  "lvi",
  "lvb",
  "lvmin",
  "lvmax",
  "dvw",
  "dvh",
  "dvi",
  "dvb",
  "dvmin",
  "dvmax",

  // Percentages:
  "%",

  // Resolution units:
  // https://www.w3.org/TR/css-values-4/#resolution
  "dpi",
  "dpcm",
  "dppx",
  "x",

  // Flexible lengths:
  // https://www.w3.org/TR/css-grid-1/#fr-unit
  "fr"
];

const lowerCaseUnits = new Set(units.map(unit => unit.toLowerCase()));

// Sass at-rules whose params are SassScript expressions
const SASSSCRIPT_AT_RULES = new Set([
  "return",
  "include",
  "if",
  "else",
  "each",
  "for",
  "while",
  "debug",
  "warn",
  "error"
]);

const IDENT_CHAR = /[\w-]/;

// Returns the index after the closing quote of the string starting at `start`
function skipString(value, start) {
  const quote = value[start];
  let i = start + 1;

  while (i < value.length && value[i] !== quote) {
    if (value[i] === "\\") {
      i += 2;
    } else if (value[i] === "#" && value[i + 1] === "{") {
      // The interpolated expression may contain quotes of its own
      const end = skipBlock(value, i + 1);

      i = end === -1 ? value.length : end;
    } else {
      i++;
    }
  }

  return i + 1;
}

// Returns the index after the `}` closing the block opening at `start`
function skipBlock(value, start) {
  let depth = 0;
  let i = start;

  while (i < value.length) {
    const char = value[i];

    if (char === '"' || char === "'") {
      i = skipString(value, i);
      continue;
    }

    if (char === "{") {
      depth++;
    } else if (char === "}") {
      depth--;

      if (depth === 0) {
        return i + 1;
      }
    }

    i++;
  }

  return -1;
}

function findViolations(value) {
  const violations = [];
  let i = 0;

  while (i < value.length) {
    const char = value[i];

    // Interpolation inside a quoted string is deliberate
    if (char === '"' || char === "'") {
      i = skipString(value, i);
      continue;
    }

    if (char !== "#" || value[i + 1] !== "{") {
      i++;
      continue;
    }

    const end = skipBlock(value, i + 1);

    if (end === -1) {
      break;
    }

    const before = value[i - 1];
    const unit = value.slice(end).match(/^[a-z%]+/i)?.[0];

    if (unit && lowerCaseUnits.has(unit.toLowerCase())) {
      const unitEnd = end + unit.length;
      const after = value[unitEnd];
      const isIdentifierBefore =
        before !== undefined && (IDENT_CHAR.test(before) || before === "}");
      const isIdentifierAfter =
        after !== undefined &&
        (IDENT_CHAR.test(after) ||
          (after === "#" && value[unitEnd + 1] === "{"));

      // `foo-#{$a}px` or `#{$a}px-foo` build identifiers on purpose
      if (!isIdentifierBefore && !isIdentifierAfter) {
        violations.push({ start: i, end: unitEnd, unit });
      }
    }

    i = end;
  }

  return violations;
}

function rule(primary) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: primary
    });

    if (!validOptions) {
      return;
    }

    function check(node, value, offset) {
      for (const { start, end, unit } of findViolations(value)) {
        utils.report({
          ruleName,
          result,
          message: messages.rejected(unit),
          node,
          index: offset + start,
          endIndex: offset + end
        });
      }
    }

    root.walkDecls(decl => {
      // Interpolation is required in custom properties
      if (decl.prop.startsWith("--")) {
        return;
      }

      check(decl, decl.value, declarationValueIndex(decl));
    });

    root.walkAtRules(atRule => {
      if (!SASSSCRIPT_AT_RULES.has(atRule.name.toLowerCase())) {
        return;
      }

      check(atRule, atRule.params, atRuleParamIndex(atRule));
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
