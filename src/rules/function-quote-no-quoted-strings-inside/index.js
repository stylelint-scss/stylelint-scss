import declarationValueIndex from "../../utils/declarationValueIndex.js";
import isNativeCssFunction from "../../utils/isNativeCssFunction.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";
import valueParser from "postcss-value-parser";

const { utils } = stylelint;

const ruleName = namespace("function-quote-no-quoted-strings-inside");

const messages = utils.ruleMessages(ruleName, {
  rejected: "Quote function used with an already-quoted string"
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

function rule(primary) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: primary
    });

    if (!validOptions) {
      return;
    }

    // Setup variable naming.
    const vars = {};

    root.walkDecls(decl => {
      if (decl.prop[0] !== "$") {
        return;
      }

      valueParser(decl.value).walk(node => {
        vars[decl.prop] = node.type;
      });
    });

    root.walkDecls(decl => {
      const parsedValue = valueParser(decl.value);

      parsedValue.walk((node, nodeIndex, nodes) => {
        // Verify that we're only looking at functions.
        if (
          node.type !== "function" ||
          isNativeCssFunction(node.value) ||
          node.value === ""
        ) {
          return;
        }

        // Verify we're only looking at quote() calls with an argument.
        if (node.value !== "quote" || node.nodes.length === 0) {
          return;
        }

        // Report error if first character is a quote.
        // postcss-value-parser represents quoted strings as type 'string' (as opposed to word)
        const [firstNode] = node.nodes;

        if (firstNode.type === "string" || vars[firstNode.value] === "string") {
          const fix = () => {
            nodes[nodeIndex] = {
              type: "word",
              value: `${node.before}${valueParser.stringify(node.nodes)}${node.after}`,
              sourceIndex: node.sourceIndex,
              sourceEndIndex: node.sourceEndIndex
            };
            decl.value = valueParser.stringify(parsedValue.nodes);
          };

          const index = declarationValueIndex(decl) + node.sourceIndex;

          utils.report({
            message: messages.rejected,
            node: decl,
            index,
            endIndex: index + node.value.length,
            result,
            ruleName,
            fix
          });
        }
      });
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
