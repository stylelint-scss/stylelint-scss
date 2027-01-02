import { isAtRule } from "../../utils/typeGuards.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("at-root-no-redundant");

/**
 * @param {import('postcss').Node} node
 * @returns {boolean}
 */
function isWithinKeyframes(node) {
  let parent = node.parent;

  while (parent) {
    if (isAtRule(parent) && parent.name === "keyframes") {
      return true;
    }

    parent = parent.parent;
  }

  return false;
}

const messages = utils.ruleMessages(ruleName, {
  rejected: "Unexpected @at-root rule"
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

/** @type {import('stylelint').RuleBase<true>} */
function rule(actual) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual
    });

    if (!validOptions) {
      return;
    }

    root.walkAtRules("at-root", node => {
      if (
        node.parent?.type === "root" ||
        node.params
          .split(",")
          .every(elem => elem.replace(/#\{.*\}/g, "").includes("&")) ||
        isWithinKeyframes(node)
      ) {
        const fix = () => {
          if (!node.params.trim()) {
            if (node.nodes && node.nodes.length) {
              node.replaceWith(...node.nodes);
            } else {
              node.remove();
            }

            return;
          }

          // Move the nodes instead of printing and parsing them again, as the
          // default stringifier prints `//` comments as `/* */` comments
          const { params: rawSelector, ...raws } = node.raws;

          node.replaceWith({
            selector: node.params,
            nodes: node.nodes,
            raws: rawSelector ? { ...raws, selector: rawSelector } : raws,
            source: node.source
          });
        };

        utils.report({
          message: messages.rejected,
          node,
          result,
          ruleName,
          word: `@${node.name}`,
          fix
        });
      }
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
