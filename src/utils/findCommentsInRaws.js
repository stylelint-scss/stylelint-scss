/**
 * @typedef {object} RawComment
 * @property {"css" | "double-slash"} type
 * @property {{ start: number, end: number }} source - the indexes of the first and last character
 * @property {string} raw - the full comment, including markers (//, /*)
 * @property {string} text - the comment text only, excluding markers and surrounding whitespace
 * @property {boolean} inlineAfter - true, if there is something before the comment on the same line
 */

const tokenRegex = new RegExp(
  [
    /\\[\s\S]/, // escaped character
    /"[^"\\]*(?:\\[\s\S][^"\\]*)*"/, // double-quoted string
    /'[^'\\]*(?:\\[\s\S][^'\\]*)*'/, // single-quoted string
    /\/\*[\s\S]*?\*\//, // CSS comment
    /\/\/[^\r\n]*/, // double-slash comment
    /(?<![\w-])-?url\((?!\s*["'])[^()"'\\]*/, // `url(` and its unquoted content
    /[()]/
  ]
    .map(regex => regex.source)
    .join("|"),
  "g"
);

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean} whether a newline and only whitespace precede `index`
 */
function isFirstOnLine(string, index) {
  for (let i = index - 1; i >= 0 && /\s/.test(string.charAt(i)); i--) {
    if (string[i] === "\n") return true;
  }

  return false;
}

/**
 * Finds comments, both CSS comments and double slash ones, in a CSS string
 * This helper exists because PostCSS drops some inline comments (those
 * between selectors, property values, etc.)
 * https://github.com/postcss/postcss/issues/845#issuecomment-232306259
 *
 * @param {string} rawString - the source raw CSS string
 * @returns {Array<RawComment>}
 */
export default function findCommentsInRaws(rawString) {
  /** @type {Array<RawComment>} */
  const result = [];
  /** @type {Array<boolean>} whether each open paren belongs to `url()` */
  const openParens = [];

  tokenRegex.lastIndex = 0;

  for (
    let match = tokenRegex.exec(rawString);
    match;
    match = tokenRegex.exec(rawString)
  ) {
    const [raw] = match;
    const start = match.index;

    if (raw === "(" || /^-?url/.test(raw)) {
      openParens.push(raw !== "(");
    } else if (raw === ")") {
      openParens.pop();
    } else if (raw[0] === "/") {
      // `url(//path/to/file)` has no comment
      if (openParens.at(-1)) {
        tokenRegex.lastIndex = start + 2;
        continue;
      }

      const isCssComment = raw[1] === "*";

      result.push({
        type: isCssComment ? "css" : "double-slash",
        source: { start, end: start + raw.length - 1 },
        raw,
        text: (isCssComment
          ? raw.slice(2, -2).replace(/^\**[!#]?|\*+$/g, "")
          : raw.replace(/^\/+/, "")
        ).trim(),
        inlineAfter: start > 0 && !isFirstOnLine(rawString, start)
      });
    }
  }

  return result;
}
