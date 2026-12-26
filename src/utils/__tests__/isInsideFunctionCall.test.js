import { describe, it } from "node:test";

import { isInsideFunctionCall } from "../sassValueParser/index.js";

describe("isInsideFunctionCall", () => {
  it("should handle operators/signs inside url functions", t => {
    const urlFunctions = [
      {
        string: "url(../../img/build/svg/arrow-11-down-dark.svg)",
        index: 13
      },
      {
        string: "url(../../img/build/svg/arrow-#{$i + 2}-down-dark.svg)",
        index: 13
      },
      {
        string: "url(https://99-0a.x.y.rackcdn.com/z.jpg)",
        index: 11
      },
      {
        string:
          "url(../../img/build/svg/arrow-11-down-dark.svg), url(../../img/build/svg/arrow-11-down-dark.svg)",
        index: 13
      },
      {
        string:
          "url(https://99-0a.x.y.rackcdn.com/img/build/svg/arrow-#{$i / 2}-down-dark.svg)",
        index: 14
      },
      {
        string: "url(../../img/build/svg/arrow-#{$i /2}-down-dark.svg)",
        index: 13
      },
      {
        string:
          "url(https://99-0a.x.y.rackcdn.com/img/build/svg/arrow-#{$i * 2}-down-dark.svg)",
        index: 14
      },
      {
        string:
          "url(https://99-0a.x.y.rackcdn.com/img/build/svg/arrow-#{$i % 2}-down-dark.svg)",
        index: 14
      },
      {
        string:
          "url(https://99-0a.x.y.rackcdn.com/img/build/svg/arrow-#{$i %2}-down-dark.svg)",
        index: 59
      }
    ];

    urlFunctions.forEach(test => {
      t.assert.strictEqual(
        isInsideFunctionCall(test.string, test.index).fn,
        "url"
      );
    });
  });

  it("should handle operators/signs inside translate function", t => {
    t.assert.strictEqual(
      isInsideFunctionCall("translate(-50%, -$no-ui-slider-height)", 16).fn,
      "translate"
    );
  });

  it("should handle operators/signs that are interpolated", t => {
    t.assert.strictEqual(
      isInsideFunctionCall("#{math.acos(0.7-0.5)}", 15).fn,
      "acos"
    );
    t.assert.strictEqual(
      isInsideFunctionCall("#{scale-color(#fff, $lightness: -75%)}", 32).fn,
      "scale-color"
    );
  });

  it("should handle nested functions", t => {
    t.assert.strictEqual(
      isInsideFunctionCall("selector(:has(*))", 14).fn,
      ":has"
    );
  });
});
