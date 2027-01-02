/**
 * @typedef {object} RawComment
 * @property {"css" | "double-slash"} type
 * @property {object} source
 *   IMPORTANT: `\r` counts as a character for `start` and `end`, but PostCSS's
 *   result.warn() counts "\r\n" as ONE char (newline)!
 * @property {number} source.start
 * @property {number} source.end
 * @property {object} raws
 * @property {string} raws.startToken - `/*`, `/**`, `/**!`, etc.
 * @property {string} raws.left - whitespace after the comment opening marker
 * @property {string} raws.text - the full comment, including markers (//, /*)
 * @property {string} raws.right - whitespace before the comment closing marker
 * @property {string} [raws.endToken] - `*\/`, `**\/` for CSS comments
 * @property {string} text - the comment text only, excluding //, /*, trailing whitespaces
 * @property {boolean} inlineAfter - true, if there is something before the comment on the same line
 * @property {boolean} inlineBefore - true, if there is something after the comment on the same line
 */

/** @typedef {Pick<RawComment, "type" | "inlineAfter"> & { start: number }} PendingComment */

/**
 * @param {string} string
 * @param {number} index
 * @returns {boolean} whether a newline and only whitespace precede `index`
 */
function isFirstOnLine(string, index) {
  for (let i = index - 1; i >= 0 && /\s/.test(string[i]); i--) {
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
 * @param {string} rawString -- the source raw CSS string
 * @return {Array<RawComment>}
 */

export default function findCommentsInRaws(rawString) {
  /** @type {Array<RawComment>} */
  const result = [];
  /** @type {PendingComment | undefined} */
  let comment;
  // Keeps track of which structure the parser is inside (string, comment,
  // url function, parens). E.g., /* comment */ inside a string doesn't
  // constitute a comment, so as url(//path)
  /** @type {Array<{ mode: string, character: string | null }>} */
  const modesEntered = [
    {
      mode: "normal",
      character: null
    }
  ];
  let commentStart = 0;

  // postcss-scss transforms //-comments into CSS comments, like so:
  // `// comment` -> `/* comment*/`. So to have a correct intex we need to
  // keep track on the added `*/` sequences
  let offset = 0;

  for (let i = 0; i < rawString.length; i++) {
    const character = rawString[i];
    const prevChar = i > 0 ? rawString[i - 1] : null;
    const nextChar = i + 1 < rawString.length ? rawString[i + 1] : null;

    const lastModeIndex = modesEntered.length - 1;
    const mode =
      modesEntered[lastModeIndex] && modesEntered[lastModeIndex].mode;

    switch (character) {
      // If entering/exiting a string
      case '"':
      case "'": {
        if (mode === "comment") {
          break;
        }

        if (
          mode === "string" &&
          modesEntered[lastModeIndex].character === character &&
          prevChar !== "\\"
        ) {
          // Exiting a string
          modesEntered.pop();
        } else {
          // Entering a string
          modesEntered.push({
            mode: "string",
            character
          });
        }

        break;
      }
      // Entering url, other function or parens (only url matters)
      case "(": {
        if (mode === "comment" || mode === "string") {
          break;
        }

        // Only `url` matters, so 5 characters are enough: ` -url`
        const functionNameRegSearch =
          /(?:^|[\n\r]|\s-|[:\s,.(){}*+/%])([\w-]*)$/.exec(
            rawString.substring(i - 5, i)
          );

        // A `\S(` can be in, say, `@media(`
        if (!functionNameRegSearch) {
          modesEntered.push({
            mode: "parens",
            character: "("
          });
          break;
        }

        const functionName = functionNameRegSearch[1];

        modesEntered.push({
          mode: functionName === "url" ? "url" : "parens",
          character: "("
        });
        break;
      }
      // Exiting url, other function or parens
      case ")": {
        if (mode === "comment" || mode === "string") {
          break;
        }

        modesEntered.pop();
        break;
      }
      // checking for comment
      case "/": {
        // Break if the / is inside a comment because we leap over the second
        // slash in // and in */, so the / is not from a marker. Also break
        // if inside a string
        if (mode === "comment" || mode === "string") {
          break;
        }

        if (nextChar === "*") {
          modesEntered.push({
            mode: "comment",
            character: "/*"
          });
          comment = {
            type: "css",
            start: i + offset,
            // If i is 0 then the file/the line starts with this comment
            inlineAfter: i > 0 && !isFirstOnLine(rawString, i)
          };
          commentStart = i;
          // Skip the next iteration as the * is already checked
          i++;
        } else if (nextChar === "/") {
          // `url(//path/to/file)` has no comment
          if (mode === "url") {
            break;
          }

          modesEntered.push({
            mode: "comment",
            character: "//"
          });
          comment = {
            type: "double-slash",
            start: i + offset,
            // If i is 0 then the file/the line starts with this comment
            inlineAfter: i > 0 && !isFirstOnLine(rawString, i)
          };
          commentStart = i;
          // Skip the next iteration as the second slash in // is already checked
          i++;
        }

        break;
      }
      // Might be a closing `*/`
      case "*": {
        if (
          comment &&
          mode === "comment" &&
          modesEntered[lastModeIndex].character === "/*" &&
          nextChar === "/"
        ) {
          const commentRaw = rawString.substring(commentStart, i + 2);
          const [startToken] = commentRaw.match(/^\/\*+[!#]?/) ?? [""];
          const [endToken] = commentRaw.match(/\*+\/$/) ?? [""];
          const middleContent = commentRaw.slice(
            startToken.length,
            -endToken.length
          );
          const [left] = middleContent.match(/^\s*/) ?? [""];
          const [right] = middleContent.match(/\s*$/) ?? [""];

          modesEntered.pop();
          result.push({
            type: comment.type,
            source: { start: comment.start, end: i + 1 + offset },
            inlineAfter: comment.inlineAfter,
            raws: {
              startToken,
              left,
              text: commentRaw,
              right,
              endToken
            },
            text: middleContent.slice(left.length, -right.length),
            inlineBefore:
              rawString.substring(i + 2).search(/^\s*\S+\s*?\n/) !== -1
          });
          // Skip the next loop as the / in */ is already checked
          i++;
        }

        break;
      }
      default: {
        const isNewline =
          (character === "\r" && rawString[i + 1] === "\n") ||
          (character === "\n" && rawString[i - 1] !== "\r");

        // //-comments end before newline and if the code string ends
        if (isNewline || i === rawString.length - 1) {
          if (
            comment &&
            mode === "comment" &&
            modesEntered[lastModeIndex].character === "//"
          ) {
            const commentRaw = rawString.substring(
              commentStart,
              isNewline ? i : i + 1
            );
            const [startToken] = commentRaw.match(/^\/{2,}/) ?? [""];
            const afterStart = commentRaw.slice(startToken.length);
            const [left] = afterStart.match(/^\s*/) ?? [""];
            const afterLeft = afterStart.slice(left.length);
            const [right] = afterLeft.match(/\s*$/) ?? [""];

            modesEntered.pop();
            result.push({
              type: comment.type,
              source: {
                start: comment.start,
                end: (isNewline ? i - 1 : i) + offset
              },
              inlineAfter: comment.inlineAfter,
              raws: {
                startToken,
                left,
                text: commentRaw,
                right
              },
              text: afterLeft.slice(0, afterLeft.length - right.length),
              inlineBefore: false
            });
            // Compensate for the `*/` added by postcss-scss
            offset += 2;
          }
        }

        break;
      }
    }
  }

  return result;
}
