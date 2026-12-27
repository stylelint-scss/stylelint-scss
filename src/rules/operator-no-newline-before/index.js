import { calculationOperatorSpaceChecker } from "../operator-no-unspaced/index.js";
import eachRoot from "../../utils/eachRoot.js";
import { isGridSeparator } from "../../utils/sassValueParser/index.js";
import isWhitespace from "../../utils/isWhitespace.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("operator-no-newline-before");

const messages = utils.ruleMessages(ruleName, {
  rejected: operator => `Unexpected newline before "${operator}"`
});

const meta = {
  url: ruleUrl(ruleName)
};

/**
 * The checker function: whether there is a newline before THAT operator.
 */
function checkNewlineBefore({
  string,
  globalIndex,
  startIndex,
  endIndex,
  node,
  result
}) {
  const symbol = string.substring(startIndex, endIndex + 1);

  if (symbol === "/" && isGridSeparator(string, startIndex, node.prop)) return;

  let newLineBefore = false;

  let index = startIndex - 1;

  while (index && isWhitespace(string[index])) {
    if (string[index] === "\n") {
      newLineBefore = true;
      break;
    }

    index--;
  }

  if (newLineBefore) {
    const reportIndex = globalIndex + startIndex;

    utils.report({
      ruleName,
      result,
      node,
      message: messages.rejected(symbol),
      index: reportIndex,
      endIndex: reportIndex + symbol.length
    });
  }
}

function rule(expectation) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: expectation
    });

    if (!validOptions) {
      return;
    }

    eachRoot(root, checkRoot);

    function checkRoot(innerRoot) {
      calculationOperatorSpaceChecker({
        root: innerRoot,
        result,
        checker: checkNewlineBefore
      });
    }
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
