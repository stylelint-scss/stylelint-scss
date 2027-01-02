import isSingleLineString from "./isSingleLineString.js";
import isWhitespace from "./isWhitespace.js";

/** @typedef {"always" | "never" | "always-single-line" | "always-multi-line" | "at-least-one-space"} Expectation */
/** @typedef {"expectedBefore" | "rejectedBefore" | "expectedAfter" | "rejectedAfter" | "expectedAfterSingleLine" | "expectedAfterMultiLine" | "expectedAfterAtLeast"} MessageName */

/**
 * @typedef {object} CheckerArgs
 * @property {string} source - the source string
 * @property {number} index - the index of the character to check before or after
 * @property {(message: string) => void} err - called with the message of a violation
 * @property {string} [lineCheckStr] - the string that has to be single- or
 *   multi-line for `always-single-line` and `always-multi-line`, by default `source`
 */

/** @type {Record<Exclude<Expectation, "never">, MessageName>} */
const expectedAfterMessages = {
  always: "expectedAfter",
  "always-single-line": "expectedAfterSingleLine",
  "always-multi-line": "expectedAfterMultiLine",
  "at-least-one-space": "expectedAfterAtLeast"
};

/**
 * Create a whitespaceChecker, which exposes the following functions:
 * - `before()`, for a space before a character
 * - `after()`, for the `targetWhitespace` after a character
 *
 * @param {"space" | "newline"} targetWhitespace - a keyword instead of the actual
 *   character, to accommodate different styles of newline ("\n" vs "\r\n")
 * @param {Expectation} expectation - `before()` only supports `always` and `never`
 * @param {Partial<Record<MessageName, () => string>>} messages - the messages
 *   for the expectations that the rule supports
 * @returns {{ before: (args: CheckerArgs) => void, after: (args: CheckerArgs) => void }}
 */
export default function whitespaceChecker(
  targetWhitespace,
  expectation,
  messages
) {
  /**
   * @param {CheckerArgs["err"]} err
   * @param {MessageName} name
   */
  function complain(err, name) {
    // Rules only accept expectations they have a message for
    const getMessage = /** @type {() => string} */ (messages[name]);

    err(getMessage());
  }

  /** @param {CheckerArgs} args */
  function before({ source, index, err }) {
    const charBefore = source[index - 1];

    if (charBefore === undefined) {
      return;
    }

    if (expectation === "never") {
      if (isWhitespace(charBefore)) complain(err, "rejectedBefore");

      return;
    }

    if (charBefore !== " " || isWhitespace(source[index - 2])) {
      complain(err, "expectedBefore");
    }
  }

  /** @param {CheckerArgs} args */
  function after({ source, index, err, lineCheckStr }) {
    if (expectation === "never") {
      if (isWhitespace(source[index + 1])) complain(err, "rejectedAfter");

      return;
    }

    const isSingleLine = isSingleLineString(lineCheckStr || source);

    if (
      (expectation === "always-single-line" && !isSingleLine) ||
      (expectation === "always-multi-line" && isSingleLine)
    ) {
      return;
    }

    if (!hasTargetAfter(source, index)) {
      complain(err, expectedAfterMessages[expectation]);
    }
  }

  /**
   * @param {string} source
   * @param {number} index
   * @returns {boolean}
   */
  function hasTargetAfter(source, index) {
    if (targetWhitespace === "newline") {
      return /^\r?\n/.test(source.slice(index + 1));
    }

    return (
      source[index + 1] === " " &&
      (expectation === "at-least-one-space" || !isWhitespace(source[index + 2]))
    );
  }

  return { before, after };
}
