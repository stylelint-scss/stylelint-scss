/**
 * Check if an options object contains a certain `ignore` keyword.
 * It will look for an `ignore` property whose value should
 * be an array of keywords.
 *
 * @param {{ ignore?: string | Array<string> } | undefined} options
 * @param {string} ignoredName
 * @returns {boolean}
 */
export default function optionsHaveIgnored(options, ignoredName) {
  return Boolean(options?.ignore?.includes(ignoredName));
}
