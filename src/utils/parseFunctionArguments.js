import valueParser from "postcss-value-parser";

/** @typedef {import('postcss-value-parser').Node} Node */
/** @typedef {{ key?: string, value: string, index: number, endIndex: number }} FunctionArgument */

/**
 * @param {Array<Node> | undefined} nodes
 * @returns {Array<Array<Node>>}
 */
export function groupByKeyValue(nodes) {
  if (!nodes) {
    return [];
  }

  let groupIndex = 0;

  return nodes.reduce((acc, node, nodeIndex) => {
    const isComma = node.type === "div" && node.value === ",";
    const skipTrailingComma = isComma && nodeIndex === nodes.length - 1;

    if (skipTrailingComma) {
      return acc;
    }

    if (isComma) {
      groupIndex++;
    }

    const group = (acc[groupIndex] ??= []);

    if (!isComma) {
      group.push(node);
    }

    return acc;
  }, /** @type {Array<Array<Node>>} */ ([]));
}

/**
 * @param {Array<Node>} nodes - Must not be empty
 * @returns {FunctionArgument}
 */
export function mapToKeyValue(nodes) {
  const [firstNode, secondNode] = /** @type {[Node, ...Array<Node>]} */ (nodes);
  const index = firstNode.sourceIndex;
  const endIndex = (nodes.at(-1) ?? firstNode).sourceEndIndex;

  if (secondNode?.type === "div" && secondNode.value === ":") {
    return {
      key: valueParser.stringify(firstNode),
      value: valueParser.stringify(nodes.slice(2)),
      index,
      endIndex
    };
  }

  return { value: valueParser.stringify(nodes), index, endIndex };
}

/**
 * @param {string} value
 * @returns {Array<FunctionArgument>}
 */
export function parseFunctionArguments(value) {
  const { nodes } = valueParser(value);
  const [firstNode] = nodes;

  if (!firstNode || firstNode.type !== "function") {
    return [];
  }

  return groupByKeyValue(firstNode.nodes).map(mapToKeyValue);
}
