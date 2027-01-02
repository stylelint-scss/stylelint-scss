import namespace from "../../utils/namespace.js";
import parseSelector from "../../utils/parseSelector.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("selector-nest-combinators");

const messages = utils.ruleMessages(ruleName, {
  expectedInterpolation: "Expected interpolation to be in a nested form",
  expected: (combinator, type) =>
    `Expected combinator "${combinator}" of type "${type}" to be in a nested form`,
  rejected: "Unexpected nesting found in selector"
});

const meta = {
  url: ruleUrl(ruleName)
};

function rule(expectation) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: expectation,
      possible: ["always", "never"]
    });

    if (!validOptions) {
      return;
    }

    function precedesParentSelector(current) {
      do {
        current = current.next();

        if (current.type === "nesting") {
          return true;
        }
      } while (current.next());

      return false;
    }

    // attribute, class, combinator, comment, id, nesting, pseudo, root, selector, string, tag, or universal
    const chainingTypes = [
      "attribute",
      "class",
      "id",
      "pseudo",
      "tag",
      "universal"
    ];

    const interpolationRe = /#\{.+?\}$/;

    root.walkRules(ruleNode => {
      if (
        ruleNode.parent &&
        ruleNode.parent.type === "atrule" &&
        ruleNode.parent.name === "keyframes"
      ) {
        return;
      }

      if (typeof ruleNode.selector === "string") {
        const isNestedProperty = ruleNode.selector.slice(-1) === ":";

        if (isNestedProperty) {
          return;
        }
      }

      parseSelector(ruleNode.selector, result, ruleNode, fullSelector => {
        fullSelector.walk(node => {
          if (node.value === "}") {
            return;
          }

          if (expectation === "always") {
            if (node.type === "selector") {
              return;
            }

            if (
              node.parent &&
              node.parent.type === "selector" &&
              node.parent.parent &&
              node.parent.parent.type === "pseudo"
            ) {
              return;
            }

            const prev = node.prev();
            const next = node.next();

            if (!prev) {
              return;
            }

            if (next && precedesParentSelector(node)) {
              return;
            }

            if (node.type === "combinator") {
              if (next && !chainingTypes.includes(next.type)) {
                return;
              }

              if (!chainingTypes.includes(prev.type)) {
                return;
              }
            }

            if (
              chainingTypes.includes(node.type) &&
              !chainingTypes.includes(prev.type)
            ) {
              return;
            }

            if (
              node.type !== "combinator" &&
              !chainingTypes.includes(node.type)
            ) {
              return;
            }

            const hasInterpolation = interpolationRe.test(ruleNode.selector);

            if (node.type !== "combinator" && hasInterpolation) {
              return;
            }

            let message;

            if (hasInterpolation) {
              message = messages.expectedInterpolation;
            } else {
              message = messages.expected(node.value, node.type);
            }

            utils.report({
              ruleName,
              result,
              node: ruleNode,
              message,
              word: node.toString()
            });

            return;
          }

          if (expectation === "never") {
            if (
              ruleNode.parent.type === "root" ||
              ruleNode.parent.type === "atrule"
            ) {
              return;
            }

            if (node.type !== "selector") return;

            utils.report({
              ruleName,
              result,
              node: ruleNode,
              message: messages.rejected,
              word: node.toString()
            });
          }
        });
      });
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
