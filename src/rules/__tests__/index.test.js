import { test } from "node:test";

import rules from "../index.js";

const ruleEntries = Object.entries(rules);

test("not empty", t => {
  t.assert.ok(ruleEntries.length > 0);
});

// eslint-disable-next-line no-restricted-syntax -- covers every rule
for (const [ruleName, rulePromise] of ruleEntries) {
  const rule = await rulePromise;

  test(`"${ruleName}" is a function`, t => {
    t.assert.strictEqual(typeof rule, "function");
  });

  test(`"${ruleName}" has the "ruleName" property`, t => {
    t.assert.match(rule.ruleName, new RegExp(ruleName));
  });

  test(`"${ruleName}" has the "messages" property`, t => {
    t.assert.strictEqual(typeof rule.messages, "object");
  });

  test(`"${ruleName}" has the "meta" property`, t => {
    t.assert.match(rule.meta.url, new RegExp(ruleName));
  });
}
