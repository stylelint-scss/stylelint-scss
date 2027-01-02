import testRule from "../../../testUtils/testRule.js";

import rule from "../index.js";

const { ruleName, messages } = rule;

testRule({
  ruleName,
  config: ["always"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: `a {
      $var1:
        100px;
    }`,
      description: "a {$var1:\\n100px;}"
    },
    {
      code: "a { $var1 :\n100px }",
      description: "a { $var1 :\\n100px }"
    },
    {
      code: "a { $var1\n:\n100px }",
      description: "a { $var1\\n:\\n100px }"
    },
    {
      code: "a { $var1\r\n:\r\n100px }",
      description: "a { $var1\\r\\n:\\r\\n100px }"
    },
    {
      code: "a { $var1\n:\n(100px) }",
      description: "always: should allow variable using parens with newline"
    },
    {
      code: "a { $var1\r\n:\r\n(100px) }",
      description: "always: should allow variable using parens with newline"
    },
    {
      code: "a { width: 100px; }",
      description: "a { width: 100px; }"
    },
    {
      code: "$background:\n  url(data:application/font-woff;...);",
      description: "$background:\\n  url(data:application/font-woff;...);"
    },
    {
      code: `
      $map: (
        foo: 1,
        bar: 2,
      );
      `,
      description: "always: should ignore Sass maps"
    },
    {
      code: `
      $map: (
        foo: 1,
        bar: 2,
      ) !default;
      `,
      description: "always: should ignore Sass maps that use !default"
    },
    {
      code: `
      $map: (
        foo: 1,
        bar: 2,
      )!default;
      `,
      description: "always: should ignore Sass maps that use !default"
    },
    {
      code: `
      $var: (
        1 +
        2 +
        3
      );
      `,
      description: "always: should ignore multiline variables"
    },
    {
      code: `
      $var: (
        1 +
        2 +
        3
      ) !default;
      `,
      description: "always: should ignore multiline variables that use !default"
    },
    {
      code: "$foo: someFunction(\n  $bar: baz,\n  $qux: quux\n);",
      description: "always: should ignore a multiline function call"
    },
    {
      code: "$map: map.merge(\n  $base,\n  (icon: url(#{asset($icon)}))\n) !default;",
      description:
        "always: should ignore a namespaced call with interpolation and !default"
    },
    {
      code: "$icons: /* paths */ (\n  home: url(#{asset($icon)})\n) !default;",
      description: "always: should ignore a map with an interpolated URL"
    }
  ],

  reject: [
    {
      code: `
      a {
        $var1 :100px;
      }`,
      fixed: `
      a {
        $var1 :
        100px;
      }`,
      description: `
      a {
        $var1 :100px;
      }`,
      message: messages.expectedAfter(),
      line: 3,
      column: 15
    },
    {
      code: `
      a {
        $var1 :  100px;
      }`,
      fixed: `
      a {
        $var1 :
        100px;
      }`,
      description: `
      a {
        $var1 :  100px;
      }`,
      message: messages.expectedAfter(),
      line: 3,
      column: 15
    },
    {
      code: `
      a {
        $var1 :\t100px;
      }`,
      fixed: `
      a {
        $var1 :
        100px;
      }`,
      description: `
      a {
        $var1 :\t100px;
      }`,
      message: messages.expectedAfter(),
      line: 3,
      column: 15
    },
    {
      code: `
      a {
        $var1 : 100px;
      }`,
      fixed: `
      a {
        $var1 :
        100px;
      }`,
      description: `
      a {
        $var1 : 100px;
      }`,
      message: messages.expectedAfter(),
      line: 3,
      column: 15
    },
    {
      code: `
      $var1 :100px;
      `,
      fixed: `
      $var1 :
      100px;
      `,
      description: `
      $var1 :100px;
      `,
      message: messages.expectedAfter(),
      line: 2,
      column: 13
    },
    {
      code: `
      $var1 :  100px;
      `,
      fixed: `
      $var1 :
      100px;
      `,
      description: `
      $var1 :  100px;
      `,
      message: messages.expectedAfter(),
      line: 2,
      column: 13
    },
    {
      code: `
      $var1 :\t100px;
      `,
      fixed: `
      $var1 :
      100px;
      `,
      description: `
      $var1 :\t100px;
      `,
      message: messages.expectedAfter(),
      line: 2,
      column: 13
    },
    {
      code: `
      $var1 : 100px;
      `,
      fixed: `
      $var1 :
      100px;
      `,
      description: `
      $var1 : 100px;
      `,
      message: messages.expectedAfter(),
      line: 2,
      column: 13
    },
    {
      code: `
      $var1 : (100px);
      `,
      fixed: `
      $var1 :
      (100px);
      `,
      description: "always: should report variable with parens without newline",
      message: messages.expectedAfter(),
      line: 2,
      column: 13
    },
    {
      code: "$foo: fn(1);\n",
      fixed: "$foo:\nfn(1);\n",
      description: "always: should report a single-line function call",
      message: messages.expectedAfter(),
      line: 1,
      column: 5
    }
  ]
});

testRule({
  ruleName,
  config: ["always-multi-line"],
  fix: true,

  accept: [
    {
      code: "a {\n" + "  $var1: 100px\n" + "}",
      description: "a {\\n" + "  $var1: 100px\\n" + "}"
    },
    {
      code:
        "  $box-shadow:\n" +
        "    0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow:\\n" +
        "    0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);"
    },
    {
      code: "a { $var1:100px }",
      description: "a { $var1:100px }"
    },
    {
      code: "a { $var1: (100px) }",
      description:
        "always-multi-line: should accept single line variable with parens"
    },
    {
      code: "a { $var1 :\t100px }",
      description: "a { $var1 :\\t100px }"
    },
    {
      code: "a { $var1\n: 100px }",
      description: "a { $var1\\n: 100px }"
    },
    {
      code: "a { $var1\r\n:  100px }",
      description: "a { $var1\\r\\n:  100px }"
    },
    {
      code:
        "  $box-shadow:\n" +
        "    0 0 0 1px #5b9dd9, 0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow:0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);"
    },
    {
      code:
        "a {\n" +
        "  box-shadow: 0 0 0 1px #5b9dd9,\n 0 0 2px 1px rgb(30, 140, 190); }",
      description:
        "a{\n" +
        "  box-shadow: 0 0 0 1px #5b9dd9,\\n  0 0 2px 1px rgb(30, 140, 190); }"
    },
    {
      code: `
      $map:\n(
        foo: 1,
        bar: 2,
      );
      `,
      description:
        "always-multi-line: should allow Sass map using newline after colon"
    },
    {
      code: `
      $map:\n(
        foo: 1,
        bar: 2,
      ) !default;
      `,
      description:
        "always-multi-line: should allow Sass map that use !default using newline after colon"
    },
    {
      code: `
      $var:\r\n(
        1 +
        2 +
        3
      );
      `,
      description:
        "always-multi-line: should allow multiline variable using newline after colon"
    },
    {
      code: `
      $map: (
        foo: 1,
        bar: 2,
      );
      `,
      description:
        "always-multi-line: should allow using Sass map without a newline"
    },
    {
      code: `
      $map: (
        foo: 1,
        bar: 2,
      ) !default;
      `,
      description:
        "always-multi-line: should allow using Sass map that use !default without a newline"
    },
    {
      code: `
      $var: (
        1 +
        2 +
        3
      );
      `,
      description:
        "always-multi-line: should allow using multiline variable with parens without a newline"
    },
    {
      code: `
      $foo: 1;

      $foo:
        2,
        3;

      $foo: (
        bar: 1,
        qux: 2,
      );
      `,
      description:
        "always-multi-line: should allow using a mix of multiline variables"
    },
    {
      code: "$map: map-merge(\n  (5, 6, 7),\n  $map1\n);",
      description: "always-multi-line: should ignore a multiline map-merge call"
    },
    {
      code: "$foo: fn(\n  1,\n  2\n)!default !global;",
      description:
        "always-multi-line: should ignore a multiline call with variable flags"
    }
  ],

  reject: [
    {
      code:
        "  $box-shadow: 0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      fixed:
        "  $box-shadow:\n" +
        "    0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow: 0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 14
    },
    {
      code:
        "  $box-shadow:0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      fixed:
        "  $box-shadow:\n" +
        "    0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow:0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 14
    },
    {
      code: "$bg: fn(\n  red\n), other(blue);",
      fixed: "$bg:\n  fn(\n  red\n), other(blue);",
      description: "always-multi-line: should report a list of function calls",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 4
    },
    {
      code: "$x: $a+fn(\n  1\n);",
      fixed: "$x:\n  $a+fn(\n  1\n);",
      description:
        "always-multi-line: should report an expression ending in a call",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 3
    },
    {
      code: "$x: not(\n  true\n);",
      fixed: "$x:\n  not(\n  true\n);",
      description: "always-multi-line: should report a negated expression",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 3
    },
    {
      code: "$x: fn(\n  1\n) !important;",
      fixed: "$x:\n  fn(\n  1\n) !important;",
      description:
        "always-multi-line: should report a call followed by !important",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 3
    },
    {
      code: "$x: fn(1)\n  !default;",
      fixed: "$x:\n  fn(1)\n  !default;",
      description:
        "always-multi-line: should report a newline only before !default",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 3
    }
  ]
});

testRule({
  ruleName,
  config: [
    "always-multi-line",
    {
      disableFix: true
    }
  ],
  unfixable: true,

  accept: [
    {
      code: "a {\n" + "  $var1: 100px\n" + "}",
      description: "a {\\n" + "  $var1: 100px\\n" + "}"
    },
    {
      code:
        "  $box-shadow:\n" +
        "    0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow:\\n" +
        "    0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);"
    },
    {
      code: "a { $var1:100px }",
      description: "a { $var1:100px }"
    },
    {
      code: "a { $var1: (100px) }",
      description:
        "always-multi-line: should accept single line variable with parens"
    },
    {
      code: "a { $var1 :\t100px }",
      description: "a { $var1 :\\t100px }"
    },
    {
      code: "a { $var1\n: 100px }",
      description: "a { $var1\\n: 100px }"
    },
    {
      code: "a { $var1\r\n:  100px }",
      description: "a { $var1\\r\\n:  100px }"
    },
    {
      code:
        "  $box-shadow:\n" +
        "    0 0 0 1px #5b9dd9, 0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow:0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);"
    },
    {
      code:
        "a {\n" +
        "  box-shadow: 0 0 0 1px #5b9dd9,\n 0 0 2px 1px rgb(30, 140, 190); }",
      description:
        "a{\n" +
        "  box-shadow: 0 0 0 1px #5b9dd9,\\n  0 0 2px 1px rgb(30, 140, 190); }"
    },
    {
      code: `
      $map:\n(
        foo: 1,
        bar: 2,
      );
      `,
      description:
        "always-multi-line: should allow Sass map using newline after colon"
    },
    {
      code: `
      $var:\r\n(
        1 +
        2 +
        3
      );
      `,
      description:
        "always-multi-line: should allow multiline variable using newline after colon"
    },
    {
      code: `
      $map: (
        foo: 1,
        bar: 2,
      );
      `,
      description:
        "always-multi-line: should allow using Sass map without a newline"
    },
    {
      code: `
      $var: (
        1 +
        2 +
        3
      );
      `,
      description:
        "always-multi-line: should allow using multiline variable with parens without a newline"
    },
    {
      code: `
      $foo: 1;

      $foo:
        2,
        3;

      $foo: (
        bar: 1,
        qux: 2,
      );
      `,
      description:
        "always-multi-line: should allow using a mix of multiline variables"
    }
  ],

  reject: [
    {
      code:
        "  $box-shadow: 0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow: 0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 14
    },
    {
      code:
        "  $box-shadow:0 0 0 1px #5b9dd9,\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      description:
        "  $box-shadow:0 0 0 1px #5b9dd9,\\n" +
        "    0 0 2px 1px rgba(30, 140, 190, 0.8);",
      message: messages.expectedAfterMultiLine(),
      line: 1,
      column: 14
    }
  ]
});
