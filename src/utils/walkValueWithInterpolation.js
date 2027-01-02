import valueParser from "postcss-value-parser";

/** @typedef {{ start: number, end: number }} TextRange */

/**
 * Find the comments and the outermost `#{...}` interpolations (also those
 * inside strings and `url()`) of a SassScript value in one pass. A stack keeps
 * track of the strings, interpolations and unquoted `url()`s the scanner is
 * in: comments do not count inside strings and `url()` (as in `url(//a.png)`),
 * and inside an interpolation they are only skipped (a nested call handles
 * them).
 *
 * @param {string} value
 * @returns {{ comments: Array<TextRange>, interpolations: Array<TextRange> }}
 */
function scan(value) {
  const comments = [];
  const interpolations = [];
  /** @type {Array<{ type: string, start: number }>} */
  const stack = [];

  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    const next = value[i + 1];
    const top = stack.at(-1);

    if (char === "\\") {
      i++;
    } else if (top?.type === char) {
      stack.pop();
    } else if (char === "#" && next === "{") {
      stack.push({ type: "#{", start: i });
      i++;
    } else if (top?.type === "#{" && char === "}") {
      stack.pop();

      if (!stack.some(({ type }) => type === "#{")) {
        interpolations.push({ start: top.start, end: i + 1 });
      }
    } else if (top?.type === "url" && char === ")") {
      stack.pop();
    } else if (top && top.type !== "#{") {
      // Inside a string or an unquoted url(), only the above matters.
    } else if (char === '"' || char === "'") {
      stack.push({ type: char, start: i });
    } else if (char === "/" && (next === "*" || next === "/")) {
      const close = value.indexOf(next === "*" ? "*/" : "\n", i + 2);
      const end = close === -1 ? value.length : close + (next === "*" ? 2 : 0);

      if (!top) {
        comments.push({ start: i, end });
      }

      i = end - 1;
    } else if (
      char === "(" &&
      /(?:^|[^\w-])url$/i.test(value.slice(0, i)) &&
      !/^\s*["']/.test(value.slice(i + 1))
    ) {
      stack.push({ type: "url", start: i });
    }
  }

  return { comments, interpolations };
}

/**
 * Replace the given ranges of a string with a character, keeping its length.
 *
 * @param {string} value
 * @param {Array<TextRange>} ranges
 * @param {string} char
 * @returns {string}
 */
function mask(value, ranges, char) {
  return ranges.reduce(
    (masked, { start, end }) =>
      masked.slice(0, start) + char.repeat(end - start) + masked.slice(end),
    value
  );
}

/**
 * Walk the nodes of a SassScript value with postcss-value-parser, including
 * the nodes of the expressions inside `#{...}` interpolations (also inside
 * strings). Comments and escaped interpolations (`\#{`) are skipped.
 *
 * @param {string} value
 * @param {(node: import('postcss-value-parser').Node, offset: number) => void} callback
 *   Called for each node. `offset + node.sourceIndex` is the index of the node
 *   in `value`.
 * @param {number} [offset]
 */
export default function walkValueWithInterpolation(
  value,
  callback,
  offset = 0
) {
  const { comments, interpolations } = scan(value);
  // Mask the interpolations so that the quotes and braces inside them do not
  // disturb the parsing of the outer value. `_` keeps an interpolated part
  // of a name (`#{$a}red()`) from being read as a separate function.
  const masked = mask(mask(value, comments, " "), interpolations, "_");

  valueParser(masked).walk(node => {
    callback(node, offset);
  });

  interpolations.forEach(({ start, end }) => {
    walkValueWithInterpolation(
      value.slice(start + 2, end - 1),
      callback,
      offset + start + 2
    );
  });
}
