/**
 * Check if a string contains at least one empty line
 *
 * @param {string | undefined} string
 * @returns {boolean}
 */
export default function hasEmptyLine(string) {
  return /\n\r?\n/.test(string ?? "");
}
