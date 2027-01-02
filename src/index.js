import namespace from "./utils/namespace.js";
import rules from "./rules/index.js";
import stylelint from "stylelint";

const { createPlugin } = stylelint;

const rulesPlugins = Object.entries(rules).map(([ruleName, rule]) => {
  return createPlugin(namespace(ruleName), rule);
});

export default rulesPlugins;
