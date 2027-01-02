import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("at-if-closing-brace-space-after");

const messages = utils.ruleMessages(ruleName, {
  expected: 'Expected single space after "}" of @if statement',
  rejected: 'Unexpected space after "}" of @if statement'
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

function rule(expectation) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: expectation,
      possible: ["always-intermediate", "never-intermediate"]
    });

    if (!validOptions) {
      return;
    }

    sassConditionalBraceSpaceAfterChecker({
      root,
      result,
      ruleName,
      atRuleName: "if",
      expectation,
      messages
    });
  };
}

/**
 * The core logic for this rule. Can be imported by other rules with similar
 * logic, namely at-else-closing-brace-space-after
 *
 * @param {object} args -- Named arguments object
 * @param {import('postcss').Root} args.root
 * @param {import('stylelint').PostcssResult} args.result
 * @param {string} args.ruleName - needed for `report` function
 * @param {string} args.atRuleName - the name of the at-rule to be checked, e.g. "if", "else"
 * @param {string} args.expectation - the rule's primary option
 * @param {{ expected: string, rejected: string }} args.messages - returned by stylelint.utils.ruleMessages
 * @returns {undefined}
 */
export function sassConditionalBraceSpaceAfterChecker({
  root,
  result,
  ruleName: checkerRuleName,
  atRuleName,
  expectation,
  messages: checkerMessages
}) {
  function complain(node, message, index, fixValue) {
    const fix = () => {
      node.next().raws.before = fixValue;
    };

    utils.report({
      result,
      ruleName: checkerRuleName,
      node,
      message,
      index,
      endIndex: index,
      fix
    });
  }

  root.walkAtRules(atrule => {
    // Do nothing if it's not an @if
    if (atrule.name !== atRuleName) {
      return;
    }

    const nextNode = atrule.next();
    const hasSpaceAfter = nextNode && nextNode.raws.before === " ";
    const hasWhiteSpaceAfter = nextNode && nextNode.raws.before !== "";
    const reportIndex = atrule.toString().length;

    // When followed by an @else
    if (nextNode && nextNode.type === "atrule" && nextNode.name === "else") {
      // A single space is needed
      if (expectation === "always-intermediate" && !hasSpaceAfter) {
        complain(atrule, checkerMessages.expected, reportIndex, " ");
      } else if (expectation === "never-intermediate" && hasWhiteSpaceAfter) {
        // No whitespace is needed
        complain(atrule, checkerMessages.rejected, reportIndex, "");
      }
    }
  });
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
