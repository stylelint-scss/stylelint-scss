import { describe, it } from "node:test";

import { isCustomPropertyName } from "../isCustomPropertyName.js";

describe("isCustomPropertyName", () => {
  it("returns true for custom properties", t => {
    t.assert.strictEqual(isCustomPropertyName("--foo"), true);
    t.assert.strictEqual(isCustomPropertyName("--foo-bar"), true);
  });

  it("returns false for other properties", t => {
    t.assert.strictEqual(isCustomPropertyName("color"), false);
    t.assert.strictEqual(isCustomPropertyName("-webkit-appearance"), false);
    t.assert.strictEqual(isCustomPropertyName("$foo"), false);
  });
});
