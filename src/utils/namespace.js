const prefix = "scss";

/**
 * @param {string} ruleName
 * @returns {string}
 */
export default function namespace(ruleName) {
  return `${prefix}/${ruleName}`;
}
