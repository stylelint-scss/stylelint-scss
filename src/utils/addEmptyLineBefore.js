/**
 * Add an empty line before a node. Mutates the node.
 *
 * @template {import('postcss').ChildNode} T
 * @param {T} node
 * @param {string} newline
 * @returns {T}
 */
export default function addEmptyLineBefore(node, newline) {
  const before = node.raws.before ?? "";

  if (!/\r?\n/.test(before)) {
    node.raws.before = newline.repeat(2) + before;
  } else {
    node.raws.before = before.replace(/(\r?\n)/, `${newline}$1`);
  }

  return node;
}
