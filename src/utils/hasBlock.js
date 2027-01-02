/** @import { AtRule, Rule } from "postcss" */

/**
 * Check if a statement has an block (empty or otherwise).
 *
 * @param {Rule | AtRule} statement - postcss rule or at-rule node
 * @returns {boolean} True if `statement` has a block (empty or otherwise)
 */
export default function hasBlock(statement) {
  return statement.nodes !== undefined;
}
