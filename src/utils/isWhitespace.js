/**
 * Check if a character is whitespace.
 *
 * @param {string | undefined} char - A single character, `undefined` outside the string
 * @returns {boolean}
 */
export default function isWhitespace(char) {
  return char !== undefined && [" ", "\n", "\t", "\r", "\f"].includes(char);
}
