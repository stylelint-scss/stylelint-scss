/**
 * Check if an options object contains a certain `except` keyword.
 * It will look for an `except` property whose value should
 * be an array of keywords.
 *
 * @param {{ except?: Array<string> }} options
 * @param {string} exceptionName
 * @returns {boolean}
 */
export default function optionsHaveException(options, exceptionName) {
  return Boolean(options?.except?.includes(exceptionName));
}
