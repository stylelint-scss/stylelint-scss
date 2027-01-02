import { test } from "node:test";

import parseNestedPropRoot from "../parseNestedPropRoot.js";

// --------------------------------------------------------------------------
// nested property roots
// --------------------------------------------------------------------------

test("`background:`", t => {
  const result = parseNestedPropRoot("background:");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "background",
      after: ""
    }
  });
});

test("`background: red`", t => {
  const result = parseNestedPropRoot("background: red");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "background",
      after: ""
    },
    propValue: {
      value: "red",
      before: " ",
      sourceIndex: 12
    }
  });
});

test("`margin:10px`", t => {
  const result = parseNestedPropRoot("margin:10px");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "margin",
      after: ""
    },
    propValue: {
      value: "10px",
      before: "",
      sourceIndex: 7
    }
  });
});

test("`margin:$var`", t => {
  const result = parseNestedPropRoot("margin:$var");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "margin",
      after: ""
    },
    propValue: {
      value: "$var",
      before: "",
      sourceIndex: 7
    }
  });
});

test("`input: -moz-focusring ` -- yes, this IS parsed as 'prop: value' by Sass!", t => {
  const result = parseNestedPropRoot("input: -moz-focusring");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "input",
      after: ""
    },
    propValue: {
      value: "-moz-focusring",
      before: " ",
      sourceIndex: 7
    }
  });
});

test("`background  :  red`", t => {
  const result = parseNestedPropRoot("background  :  red");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "background",
      after: "  "
    },
    propValue: {
      value: "red",
      before: "  ",
      sourceIndex: 15
    }
  });
});

test("Edge case: function with param `#{fn($a:1)}:`.", t => {
  const result = parseNestedPropRoot("#{fn($a:1)}:");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "#{fn($a:1)}",
      after: ""
    }
  });
});

test("Edge case: function with param `#{fn($a: 1)}:`.", t => {
  const result = parseNestedPropRoot("#{fn($a: 1)}:");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "#{fn($a: 1)}",
      after: ""
    }
  });
});

test('`input:"prop: value"` (value is a double-quoted string).', t => {
  const result = parseNestedPropRoot('input:"prop: value"');

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "input",
      after: ""
    },
    propValue: {
      value: '"prop: value"',
      before: "",
      sourceIndex: 6
    }
  });
});

test("``input:'prop: value'`` (value is a single-quoted string).", t => {
  const result = parseNestedPropRoot("input:'prop: value'");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "input",
      after: ""
    },
    propValue: {
      value: "'prop: value'",
      before: "",
      sourceIndex: 6
    }
  });
});

test('`input: "it\'s a value"` (double-quoted string containing a single quote).', t => {
  const result = parseNestedPropRoot('input: "it\'s a value"');

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "input",
      after: ""
    },
    propValue: {
      value: '"it\'s a value"',
      before: " ",
      sourceIndex: 7
    }
  });
});

test("``input: 'prop: \"value\"'`` (single-quoted string containing a double quote).", t => {
  const result = parseNestedPropRoot("input: 'prop: \"value\"'");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "input",
      after: ""
    },
    propValue: {
      value: "'prop: \"value\"'",
      before: " ",
      sourceIndex: 7
    }
  });
});

test('`#{fn("prop: \\"value\\"")}:` (interpolation containing a string with an escaped double quote).', t => {
  const result = parseNestedPropRoot('#{fn("prop: \\"value\\"")}:');

  t.assert.deepStrictEqual(result, {
    propName: {
      value: '#{fn("prop: \\"value\\"")}',
      after: ""
    }
  });
});

test("``#{fn('prop: \\'value\\'')}:`` (interpolation containing a string with an escaped single quote).", t => {
  const result = parseNestedPropRoot("#{fn('prop: \\'value\\'')}:");

  t.assert.deepStrictEqual(result, {
    propName: {
      value: "#{fn('prop: \\'value\\'')}",
      after: ""
    }
  });
});

// --------------------------------------------------------------------------
// selectors
// --------------------------------------------------------------------------

test("`background:red` (compiles to a selector by Sass)", t => {
  const result = parseNestedPropRoot("background:red");

  t.assert.strictEqual(result, null);
});

test("`background :red` (compiles to a selector by Sass)", t => {
  const result = parseNestedPropRoot("background :red");

  t.assert.strictEqual(result, null);
});

test("`&:a1px` (trying to invoke false positive for a number as a value)", t => {
  const result = parseNestedPropRoot("&:a1px");

  t.assert.strictEqual(result, null);
});

test("`input:-moz-focusring `", t => {
  const result = parseNestedPropRoot("input:-moz-focusring");

  t.assert.strictEqual(result, null);
});

test("`&:not(.other-class) `", t => {
  const result = parseNestedPropRoot("&:not(.other-class)");

  t.assert.strictEqual(result, null);
});

test("`&:pseudo`", t => {
  const result = parseNestedPropRoot("&:pseudo");

  t.assert.strictEqual(result, null);
});

// --------------------------------------------------------------------------
// quoted strings
// --------------------------------------------------------------------------

test('`"input: prop"` (a "-string)', t => {
  const result = parseNestedPropRoot('"input: prop"');

  t.assert.strictEqual(result, null);
});

test("`'input: prop'` (a '-string)", t => {
  const result = parseNestedPropRoot("'input: prop'");

  t.assert.strictEqual(result, null);
});

test('`[data-x="}}"]` (unbalanced braces in a string)', t => {
  const result = parseNestedPropRoot('[data-x="}}"]');

  t.assert.strictEqual(result, null);
});
