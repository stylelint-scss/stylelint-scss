import { test } from "node:test";

import ruleUrl from "../ruleUrl.js";

test("returning a rule URL", t => {
  t.assert.strictEqual(
    ruleUrl("at-function-pattern"),
    "https://github.com/stylelint-scss/stylelint-scss/blob/master/src/rules/at-function-pattern"
  );
});

test("returning a rule URL removing the namespace", t => {
  t.assert.strictEqual(
    ruleUrl("scss/at-function-pattern"),
    "https://github.com/stylelint-scss/stylelint-scss/blob/master/src/rules/at-function-pattern"
  );
});
