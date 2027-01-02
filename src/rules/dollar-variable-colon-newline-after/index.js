import declarationValueIndex from "../../utils/declarationValueIndex.js";
import { isBoolean } from "../../utils/validateTypes.js";
import isSingleLineString from "../../utils/isSingleLineString.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";
import walkValueWithInterpolation from "../../utils/walkValueWithInterpolation.js";
import whitespaceChecker from "../../utils/whitespaceChecker.js";

const { utils } = stylelint;

const ruleName = namespace("dollar-variable-colon-newline-after");

const messages = utils.ruleMessages(ruleName, {
  expectedAfter: () => 'Expected newline after ":"',
  expectedAfterMultiLine: () =>
    'Expected newline after ":" with a multi-line value'
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

/** @param {string} value */
function isMultilineFunctionCall(value) {
  if (isSingleLineString(value) || !value.includes("(")) {
    return false;
  }

  // Sass parses not(...) as a unary expression even without a space.
  if (value.startsWith("not(")) {
    return false;
  }

  let callEnd = 0;

  walkValueWithInterpolation(value, (node, offset) => {
    // Skip interpolations, arguments and whitespace between flags.
    if (offset || node.sourceIndex < callEnd || node.type === "space") {
      return;
    }

    if (node.sourceIndex === 0 && node.type === "function" && !node.unclosed) {
      // The parser includes adjacent operators in names like $a+foo.
      const parts = node.value.split(".");
      const identifier = /^(?:--|-?[a-z_\u0080-\uffff])[\w\u0080-\uffff-]*$/i;

      if (parts.length <= 2 && parts.every(part => identifier.test(part))) {
        callEnd = node.sourceEndIndex;
      }
    } else if (
      node.type !== "word" ||
      !/^(?:!(?:default|global))+$/.test(node.value)
    ) {
      // A list or expression is not a standalone call.
      callEnd = 0;
    }
  });

  return callEnd > 0 && !isSingleLineString(value.slice(0, callEnd));
}

function rule(expectation, options, context) {
  const checker = whitespaceChecker("newline", expectation, messages);

  return (root, result) => {
    const validOptions = utils.validateOptions(
      result,
      ruleName,
      {
        actual: expectation,
        possible: ["always", "always-multi-line"]
      },
      {
        actual: options,
        possible: {
          disableFix: [isBoolean]
        },
        optional: true
      }
    );

    if (!validOptions) {
      return;
    }

    const shouldFix = options?.disableFix !== true;

    root.walkDecls(decl => {
      if (!decl.prop || decl.prop[0] !== "$") {
        return;
      }

      const value = decl.value.trim();
      const startsWithParen = value[0] === "(";
      const endsWithParen = value[value.length - 1] === ")";
      const endsWithDefault = /\)\s*!default$/.test(value);
      const isMultilineVarWithParens =
        startsWithParen &&
        (endsWithParen || endsWithDefault) &&
        !isSingleLineString(value);

      if (
        isMultilineVarWithParens ||
        (!decl.important && isMultilineFunctionCall(value))
      ) {
        return;
      }

      // Get the raw $var, and only that
      const endOfPropIndex =
        declarationValueIndex(decl) + decl.raw("between").length - 1;
      // `$var:`, `$var :`
      const propPlusColon = decl.toString().slice(0, endOfPropIndex);

      for (let i = 0, l = propPlusColon.length; i < l; i++) {
        if (propPlusColon[i] !== ":") {
          continue;
        }

        const indexToCheck =
          propPlusColon.substr(propPlusColon[i], 3) === "/*"
            ? propPlusColon.indexOf("*/", i) + 1
            : i;

        checker.afterOneOnly({
          source: propPlusColon,
          index: indexToCheck,
          lineCheckStr: decl.value,
          err: m => {
            const fix = () => {
              const nextLinePrefix =
                expectation === "always"
                  ? decl.raws.before.replace(context.newline, "")
                  : decl.value
                      .split(context.newline)[1]
                      .replace(/^(\s+).*/, (_, whitespace) => whitespace);

              decl.raws.between = decl.raws.between.replace(
                /:(.*)$/,
                `:${context.newline}${nextLinePrefix}`
              );
            };

            utils.report({
              message: m,
              node: decl,
              index: indexToCheck,
              endIndex: indexToCheck,
              result,
              ruleName,
              fix: shouldFix ? fix : undefined
            });
          }
        });
        break;
      }
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
