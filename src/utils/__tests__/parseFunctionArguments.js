import { describe, it } from "node:test";

import {
  groupByKeyValue,
  mapToKeyValue,
  parseFunctionArguments
} from "../parseFunctionArguments.js";

describe("groupByKeyValue", () => {
  it("should group key with values", t => {
    t.assert.deepStrictEqual(
      groupByKeyValue([
        { type: "word", sourceIndex: 6, value: "$value" },
        {
          type: "div",
          sourceIndex: 12,
          value: ":",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 14, value: "40px" },
        {
          type: "div",
          sourceIndex: 18,
          value: ",",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 20, value: "10px" }
      ]),
      [
        [
          { sourceIndex: 6, type: "word", value: "$value" },
          { after: " ", before: "", sourceIndex: 12, type: "div", value: ":" },
          { sourceIndex: 14, type: "word", value: "40px" }
        ],
        [{ sourceIndex: 20, type: "word", value: "10px" }]
      ]
    );
    t.assert.deepStrictEqual(
      groupByKeyValue([
        { type: "word", sourceIndex: 6, value: "$value" },
        {
          type: "div",
          sourceIndex: 12,
          value: ":",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 14, value: "40px" },
        {
          type: "div",
          sourceIndex: 18,
          value: ",",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 20, value: "$second-value" },
        {
          type: "div",
          sourceIndex: 33,
          value: ":",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 35, value: "10px" },
        {
          type: "div",
          sourceIndex: 39,
          value: ",",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 41, value: "$color" },
        {
          type: "div",
          sourceIndex: 47,
          value: ":",
          before: "",
          after: " "
        },
        { type: "string", sourceIndex: 49, quote: "'", value: "black" }
      ]),
      [
        [
          { sourceIndex: 6, type: "word", value: "$value" },
          { after: " ", before: "", sourceIndex: 12, type: "div", value: ":" },
          { sourceIndex: 14, type: "word", value: "40px" }
        ],
        [
          { sourceIndex: 20, type: "word", value: "$second-value" },
          { after: " ", before: "", sourceIndex: 33, type: "div", value: ":" },
          { sourceIndex: 35, type: "word", value: "10px" }
        ],
        [
          { sourceIndex: 41, type: "word", value: "$color" },
          { after: " ", before: "", sourceIndex: 47, type: "div", value: ":" },
          { quote: "'", sourceIndex: 49, type: "string", value: "black" }
        ]
      ]
    );
    t.assert.deepStrictEqual(
      groupByKeyValue([
        { type: "word", sourceIndex: 6, value: "$value" },
        {
          type: "div",
          sourceIndex: 12,
          value: ":",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 14, value: "40px" },
        {
          type: "div",
          sourceIndex: 18,
          value: ",",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 20, value: "$second-value" },
        {
          type: "div",
          sourceIndex: 33,
          value: ":",
          before: "",
          after: " "
        },
        { type: "word", sourceIndex: 35, value: "10px" },
        {
          type: "div",
          sourceIndex: 39,
          value: ",",
          before: "",
          after: " "
        }
      ]),
      [
        [
          { sourceIndex: 6, type: "word", value: "$value" },
          { after: " ", before: "", sourceIndex: 12, type: "div", value: ":" },
          { sourceIndex: 14, type: "word", value: "40px" }
        ],
        [
          { sourceIndex: 20, type: "word", value: "$second-value" },
          { after: " ", before: "", sourceIndex: 33, type: "div", value: ":" },
          { sourceIndex: 35, type: "word", value: "10px" }
        ]
      ]
    );
  });
});

describe("mapToKeyValue", () => {
  it("should create key and value", t => {
    t.assert.deepStrictEqual(
      mapToKeyValue([
        { sourceIndex: 6, type: "word", value: "$value" },
        { after: " ", before: "", sourceIndex: 12, type: "div", value: ":" },
        { sourceIndex: 14, type: "word", value: "40px" }
      ]),
      { key: "$value", value: "40px", index: 6, endIndex: undefined }
    );
    t.assert.deepStrictEqual(
      mapToKeyValue([{ sourceIndex: 20, type: "word", value: "10px" }]),
      { value: "10px", index: 20, endIndex: undefined }
    );
  });
});

describe("parseFunctionArguments", () => {
  it("ignores empty string", t => {
    t.assert.deepStrictEqual(parseFunctionArguments(""), []);
  });

  it("ignores value outside a function", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("1"), []);
  });

  it("parses function call", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("func()"), []);
  });

  it("parses number as the value", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("func(1)"), [
      {
        value: "1",
        index: 5,
        endIndex: 6
      }
    ]);
  });

  it("parses calculation as the value", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("func(30 * 25ms)"), [
      {
        value: "30 * 25ms",
        index: 5,
        endIndex: 14
      }
    ]);
  });

  it("parses multiple args", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("func(1, 2)"), [
      {
        value: "1",
        index: 5,
        endIndex: 6
      },
      {
        value: "2",
        index: 8,
        endIndex: 9
      }
    ]);
  });

  it("parses trailing commas", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("func(1, 2,)"), [
      {
        value: "1",
        index: 5,
        endIndex: 6
      },
      {
        value: "2",
        index: 8,
        endIndex: 9
      }
    ]);
  });

  it("parses variable as the key and a number as the value", t => {
    t.assert.deepStrictEqual(parseFunctionArguments("func($var: 1)"), [
      {
        key: "$var",
        value: "1",
        index: 5,
        endIndex: 12
      }
    ]);
  });

  it("parses variable as the key and a CSS function as the value", t => {
    t.assert.deepStrictEqual(
      parseFunctionArguments(
        'test($foo: url("data:image/svg+xml;charset=utf8,%3C"))'
      ),
      [
        {
          key: "$foo",
          value: 'url("data:image/svg+xml;charset=utf8,%3C")',
          index: 5,
          endIndex: 53
        }
      ]
    );
  });

  it("parses variable as the key and interpolation as the value", t => {
    t.assert.deepStrictEqual(
      parseFunctionArguments("reset($value: #{$other-value})"),
      [
        {
          key: "$value",
          value: "#{$other-value}",
          index: 6,
          endIndex: 29
        }
      ]
    );
  });

  it("parses variable as the key and a calculated value", t => {
    t.assert.deepStrictEqual(
      parseFunctionArguments("anim($duration: 30 * 25ms)"),
      [
        {
          key: "$duration",
          value: "30 * 25ms",
          index: 5,
          endIndex: 25
        }
      ]
    );
  });

  it("parses 2 key value parameters", t => {
    t.assert.deepStrictEqual(
      parseFunctionArguments("func($var: 1, $foo: bar)"),
      [
        {
          key: "$var",
          value: "1",
          index: 5,
          endIndex: 12
        },
        {
          key: "$foo",
          value: "bar",
          index: 14,
          endIndex: 23
        }
      ]
    );
  });

  it("parses 2 key value parameters 2", t => {
    t.assert.deepStrictEqual(
      parseFunctionArguments(
        "reset($value: 40px, $second-value: 10px, $color: 'black')"
      ),
      [
        {
          key: "$value",
          value: "40px",
          index: 6,
          endIndex: 18
        },
        {
          key: "$second-value",
          value: "10px",
          index: 20,
          endIndex: 39
        },
        {
          key: "$color",
          value: "'black'",
          index: 41,
          endIndex: 56
        }
      ]
    );
  });

  it("parses linear-gradient", t => {
    t.assert.deepStrictEqual(
      parseFunctionArguments(
        "linear-gradient(to left, #333, #333 50%, #eee 75%, #333 75%);"
      ),
      [
        {
          value: "to left",
          index: 16,
          endIndex: 23
        },
        {
          value: "#333",
          index: 25,
          endIndex: 29
        },
        {
          value: "#333 50%",
          index: 31,
          endIndex: 39
        },
        {
          value: "#eee 75%",
          index: 41,
          endIndex: 49
        },
        {
          value: "#333 75%",
          index: 51,
          endIndex: 59
        }
      ]
    );
  });
});
