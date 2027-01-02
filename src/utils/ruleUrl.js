const revision = "master";

/**
 * Get the specified rule's URL.
 *
 * @param {string} ruleName
 * @returns {string}
 */
export default function ruleUrl(ruleName) {
  let name = ruleName;

  if (name.includes("/")) {
    [, name] = name.split("/", 2);
  }

  return `https://github.com/stylelint-scss/stylelint-scss/blob/${revision}/src/rules/${name}`;
}
