import * as stylelintTestRuleNode from "stylelint-test-rule-node";

import plugins from "../index.js";

/** @import { TestSchema } from "stylelint-test-rule-node" */

/**
 * @param {TestSchema} schema
 * @returns {void}
 */
export default function testRule(schema) {
  stylelintTestRuleNode.testRule({ plugins, ...schema });
}
