import atRuleParamIndex from "../../utils/atRuleParamIndex.js";
import declarationValueIndex from "../../utils/declarationValueIndex.js";
import isSingleLineString from "../../utils/isSingleLineString.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";
import valueParser from "postcss-value-parser";
import whitespaceChecker from "../../utils/whitespaceChecker.js";

const { utils } = stylelint;

const ruleName = namespace("dollar-variable-colon-space-after");

const messages = utils.ruleMessages(ruleName, {
  expectedAfter: () => 'Expected single space after ":"',
  rejectedAfter: () => 'Unexpected whitespace after ":"',
  expectedAfterSingleLine: () =>
    'Expected single space after ":" with a single-line value',
  expectedAfterAtLeast: () => 'Expected at least one space after ":"'
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

function rule(expectation) {
  const checker = whitespaceChecker("space", expectation, messages);

  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: expectation,
      possible: ["always", "never", "always-single-line", "at-least-one-space"]
    });

    if (!validOptions) {
      return;
    }

    variableColonSpaceChecker({
      root,
      result,
      locationChecker: checker.after,
      checkedRuleName: ruleName,
      position: "after",
      expectation
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

/**
 * @param {Array<import("postcss-value-parser").Node>} nodes
 * @returns {Array<Array<import("postcss-value-parser").Node>>}
 */
function splitArguments(nodes) {
  /** @type {Array<Array<import("postcss-value-parser").Node>>} */
  const groups = [];
  /** @type {Array<import("postcss-value-parser").Node>} */
  let group = [];

  for (const node of nodes) {
    if (node.type === "div" && node.value === ",") {
      groups.push(group);
      group = [];
    } else {
      group.push(node);
    }
  }

  groups.push(group);

  return groups;
}

/**
 * Find named arguments in an at-rule's function-like parameters.
 *
 * @param {string} params
 * @returns {Array<{colonIndex: number, beforeLength: number, afterLength: number, value: string}>}
 */
function findNamedArguments(params) {
  const functionNode = valueParser(params).nodes.find(
    node => node.type === "function"
  );

  if (!functionNode || !("nodes" in functionNode)) {
    return [];
  }

  const args = [];

  for (const nodes of splitArguments(functionNode.nodes)) {
    const [nameNode, colonNode] = nodes;

    if (
      !nameNode ||
      nameNode.type !== "word" ||
      !nameNode.value.startsWith("$") ||
      !colonNode ||
      colonNode.type !== "div" ||
      colonNode.value !== ":"
    ) {
      continue;
    }

    const beforeLength = colonNode.before?.length ?? 0;
    const afterLength = colonNode.after?.length ?? 0;
    const valueEndIndex = (nodes.at(-1) ?? colonNode).sourceEndIndex;

    args.push({
      colonIndex: colonNode.sourceIndex + beforeLength,
      beforeLength,
      afterLength,
      value: params.slice(colonNode.sourceEndIndex, valueEndIndex)
    });
  }

  return args;
}

export function variableColonSpaceChecker({
  locationChecker,
  root,
  result,
  checkedRuleName,
  position,
  expectation
}) {
  root.walkDecls(decl => {
    if (decl.prop === undefined || decl.prop[0] !== "$") {
      return;
    }

    const fix = () => {
      if (
        expectation === "always-single-line" &&
        !isSingleLineString(decl.value)
      ) {
        return;
      }

      if (!decl.raws.between) return;

      if (position === "before") {
        const replacement = expectation === "never" ? ":" : " :";

        decl.raws.between = decl.raws.between.replace(/\s*:/, replacement);
      } else if (position === "after") {
        const match = expectation === "at-least-one-space" ? /:(?! )/ : /:\s*/;
        const replacement = expectation === "never" ? ":" : ": ";

        decl.raws.between = decl.raws.between.replace(match, replacement);
      }
    };

    // Get the raw $var, and only that
    const endOfPropIndex =
      declarationValueIndex(decl) + decl.raw("between").length - 1;
    // `$var:`, `$var :`
    const propPlusColon = decl.toString().slice(0, endOfPropIndex);

    for (let i = 0; i < propPlusColon.length; i++) {
      if (propPlusColon[i] !== ":") {
        continue;
      }

      locationChecker({
        source: propPlusColon,
        index: i,
        lineCheckStr: decl.value,
        err: m => {
          utils.report({
            message: m,
            node: decl,
            index: i,
            endIndex: i,
            result,
            ruleName: checkedRuleName,
            fix
          });
        }
      });
      break;
    }
  });

  root.walkAtRules("include", atRule => {
    const baseIndex = atRuleParamIndex(atRule);
    const argumentCount = findNamedArguments(atRule.params).length;

    for (
      let argumentIndex = 0;
      argumentIndex < argumentCount;
      argumentIndex++
    ) {
      const argument = findNamedArguments(atRule.params)[argumentIndex];

      if (!argument) {
        continue;
      }

      locationChecker({
        source: atRule.params,
        index: argument.colonIndex,
        lineCheckStr: argument.value,
        err: message => {
          const fix = () => {
            const currentArgument = findNamedArguments(atRule.params)[
              argumentIndex
            ];

            if (!currentArgument) {
              return;
            }

            const params = atRule.params;
            const colonIndex = currentArgument.colonIndex;

            if (position === "before") {
              const replacement = expectation === "never" ? "" : " ";
              const start = colonIndex - currentArgument.beforeLength;

              atRule.params =
                params.slice(0, start) + replacement + params.slice(colonIndex);
            } else {
              if (
                expectation === "always-single-line" &&
                !isSingleLineString(currentArgument.value)
              ) {
                return;
              }

              const replacement = expectation === "never" ? "" : " ";
              const start = colonIndex + 1;
              const end = start + currentArgument.afterLength;

              atRule.params =
                params.slice(0, start) + replacement + params.slice(end);
            }
          };

          utils.report({
            message,
            node: atRule,
            index: baseIndex + argument.colonIndex,
            endIndex: baseIndex + argument.colonIndex,
            result,
            ruleName: checkedRuleName,
            fix
          });
        }
      });
    }
  });
}

export default rule;
