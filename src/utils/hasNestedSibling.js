/**
 * Determines whether a given node has nested sibling.
 *
 * @param  {import('postcss-selector-parser').Node} node
 * @returns {boolean}
 */
export default function hasNestedSibling(node) {
  return Boolean(
    node?.parent?.nodes.some(n => n !== node && n.type === "nesting")
  );
}
