import { isRegExp, isString } from "../../utils/validateTypes.js";
import hasNestedSibling from "../../utils/hasNestedSibling.js";
import namespace from "../../utils/namespace.js";
import optionsMatches from "../../utils/optionsMatches.js";
import parseSelector from "../../utils/parseSelector.js";
import ruleUrl from "../../utils/ruleUrl.js";
import selectorParser from "postcss-selector-parser";
import stylelint from "stylelint";

const { utils } = stylelint;
const { isCombinator, isPseudo, isRoot, isTag } = selectorParser;

const ruleName = namespace("selector-no-redundant-nesting-selector");

const messages = utils.ruleMessages(ruleName, {
  rejected: "Unnecessary nesting selector (&)"
});

const meta = {
  url: ruleUrl(ruleName)
};

function rule(actual, options) {
  return (root, result) => {
    const validOptions = utils.validateOptions(
      result,
      ruleName,
      { actual },
      {
        actual: options,
        possible: {
          ignoreKeywords: [isString, isRegExp]
        },
        optional: true
      }
    );

    if (!validOptions) {
      return;
    }

    root.walkRules(/&/, ruleNode => {
      if (ruleNode.selector === "&") {
        return;
      }

      parseSelector(ruleNode.selector, result, ruleNode, fullSelector => {
        // "Ampersand followed by a combinator followed by non-combinator non-ampersand and not the selector end"
        fullSelector.walkNesting(node => {
          const prev = node.prev();

          if (prev || hasNestedSibling(node) || hasOtherNesting(node)) {
            return;
          }

          const next = node.next();
          const list = node.parent?.parent;

          if (!next && list && (list.nodes.length > 1 || isPseudo(list))) {
            return;
          }

          if (next && !isCombinator(next)) {
            return;
          }

          const nextNext = next?.next();

          if (
            (isTag(nextNext) &&
              optionsMatches(
                options,
                "ignoreKeywords",
                nextNext.value.trim()
              )) ||
            isCombinator(nextNext)
          ) {
            return;
          }

          utils.report({
            ruleName,
            result,
            node: ruleNode,
            message: messages.rejected,
            index: node.sourceIndex,
            endIndex: node.sourceIndex + node.value.length
          });
        });
      });
    });
  };
}

/**
 * Whether the complex selector containing the node has another nesting
 * selector, for example inside a pseudo-class: `& > .bar:not(&--1)`.
 */
function hasOtherNesting(node) {
  let selector = node.parent;

  while (selector.parent && !isRoot(selector.parent)) {
    selector = selector.parent;
  }

  let found = false;

  selector.walkNesting(nesting => {
    if (nesting !== node) {
      found = true;

      return false;
    }
  });

  return found;
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
