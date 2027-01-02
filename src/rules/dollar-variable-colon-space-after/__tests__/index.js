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
      code: "a { width:10px }",
      description: "Not an SCSS var, ignored: a { width:10px }"
    },
    {
      code: "a { $var: 10px }",
      description: "a { $var: 10px }"
    },
    {
      code: "a { $var : 10px }",
      description: "a { $var : 10px }"
    },
    {
      code: "a { $var\n: 10px }",
      description: "a { $var\n: 10px }"
    },
    {
      code: "a { $var\r\n: 10px }",
      description: "a { $var\r\n: 10px }"
    },
    {
      code: "$var: 10px;",
      description: "$var: 10px;"
    },
    {
      code: "$var : 10px",
      description: "$var : 10px"
    },
    {
      code: "$var: url(data:application/font-woff;...);",
      description: "Data URI: $var: url(data:application/font-woff;...);"
    },
    {
      code: "@function ($a:10) {}",
      description:
        "Default in a function definition, ignored: @function ($a: 10)"
    }
  ],

  reject: [
    {
      code: "a { $var :10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :10px; }",
      message: messages.expectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :  10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :  10px; }",
      message: messages.expectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\t10px; }",
      fixed: "a { $var : 10px; }",
      description: "Tab after: a { $var :\t10px; }",
      message: messages.expectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\n10px; }",
      fixed: "a { $var : 10px; }",
      description: "Newline after: a { $var :\n10px; }",
      message: messages.expectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\r\n10px; }",
      fixed: "a { $var : 10px; }",
      description: "Windows newline after: a { $var :\r\n10px; }",
      message: messages.expectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var:10px; }",
      fixed: "a { $var: 10px; }",
      description: "a { $var:10px; }",
      message: messages.expectedAfter(),
      line: 1,
      column: 9
    },
    {
      code: "$var :10px;",
      fixed: "$var : 10px;",
      description: "$var :10px;",
      message: messages.expectedAfter(),
      line: 1,
      column: 6
    },
    {
      code: "$var :  10px;",
      fixed: "$var : 10px;",
      description: "$var :  10px;",
      message: messages.expectedAfter(),
      line: 1,
      column: 6
    },
    {
      code: "$var :\t10px;",
      fixed: "$var : 10px;",
      description: "$var :\t10px;",
      message: messages.expectedAfter(),
      line: 1,
      column: 6
    },
    {
      code: "$var :\n10px;",
      fixed: "$var : 10px;",
      description: "$var :\n10px;",
      message: messages.expectedAfter(),
      line: 1,
      column: 6
    },
    {
      code: "$var :\r\n10px;",
      fixed: "$var : 10px;",
      description: "$var :\r\n10px;",
      message: messages.expectedAfter(),
      line: 1,
      column: 6
    },
    {
      code: "$var:10px;",
      fixed: "$var: 10px;",
      description: "$var:10px;",
      message: messages.expectedAfter(),
      line: 1,
      column: 5
    }
  ]
});

testRule({
  ruleName,
  config: ["never"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "a { $var:10px }",
      description: "a { $var:10px }"
    },
    {
      code: "a { $var :10px }",
      description: "a { $var :10px }"
    },
    {
      code: "a { $var\n:10px }",
      description: "a { $var\n:10px }"
    },
    {
      code: "a { $var\r\n:10px }",
      description: "a { $var\r\n:10px }"
    },
    {
      code: "$map:(key: value)",
      description: "$map:(key: value)"
    }
  ],

  reject: [
    {
      code: "a { $var : 10px; }",
      fixed: "a { $var :10px; }",
      description: "a { $var : 10px; }",
      message: messages.rejectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var:  10px; }",
      fixed: "a { $var:10px; }",
      description: "a { $var:  10px; }",
      message: messages.rejectedAfter(),
      line: 1,
      column: 9
    },
    {
      code: "a { $var :\t10px; }",
      fixed: "a { $var :10px; }",
      description: "a { $var :\t10px; }",
      message: messages.rejectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\n10px; }",
      fixed: "a { $var :10px; }",
      description: "a { $var :\n10px; }",
      message: messages.rejectedAfter(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\r\n10px; }",
      fixed: "a { $var :10px; }",
      description: "a { $var :\r\n10px; }",
      message: messages.rejectedAfter(),
      line: 1,
      column: 10
    }
  ]
});

testRule({
  ruleName,
  config: ["always-single-line"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "a { $var: 10px }",
      description: "a { $var: 10px }"
    },
    {
      code: "$transition: color 1s,\n\twidth 2s;",
      description: "$transition: color 1s,\n\twidth 2s;"
    },
    {
      code: "$transition:color 1s,\n\twidth 2s;",
      description: "$transition:color 1s,\n\twidth 2s;"
    },
    {
      code: "$transition:color 1s,\r\n\twidth 2s;",
      description: "$transition:color 1s,\r\n\twidth 2s;"
    },
    {
      code: "a { $transition:\tcolor 1s,\n\twidth 2s; }",
      description: "a { $transition:\tcolor 1s,\n\twidth 2s; }"
    }
  ],

  reject: [
    {
      code: "a { $var :10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :10px; }",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :  10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :  10px; }",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\t10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :\t10px; }",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\n10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :\n10px; }",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var :\r\n10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :\r\n10px; }",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var:10px; }",
      fixed: "a { $var: 10px; }",
      description: "a { $var:10px; }",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 9
    }
  ]
});

testRule({
  ruleName,
  config: ["at-least-one-space"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "a { width:10px }",
      description: "Not an SCSS var, ignored: a { width:10px }"
    },
    {
      code: "a { $var: 10px }",
      description: "a { $var: 10px }"
    },
    {
      code: "a { $var : 10px }",
      description: "a { $var : 10px }"
    },
    {
      code: "a { $var\n: 10px }",
      description: "a { $var\n: 10px }"
    },
    {
      code: "a { $var\r\n: 10px }",
      description: "a { $var\r\n: 10px }"
    },
    {
      code: "$var: 10px;",
      description: "$var: 10px;"
    },
    {
      code: "$var : 10px",
      description: "$var : 10px"
    },
    {
      code: "$var: url(data:application/font-woff;...);",
      description: "Data URI: $var: url(data:application/font-woff;...);"
    },
    {
      code: "@function ($a:10) {}",
      description:
        "Default in a function definition, ignored: @function ($a: 10)"
    },
    {
      code: "$var:    10px",
      description: "$var:    10px"
    }
  ],

  reject: [
    {
      code: "a { $var :10px; }",
      fixed: "a { $var : 10px; }",
      description: "a { $var :10px; }",
      message: messages.expectedAfterAtLeast(),
      line: 1,
      column: 10
    },
    {
      code: "$var :10px;",
      fixed: "$var : 10px;",
      description: "$var :10px;",
      message: messages.expectedAfterAtLeast(),
      line: 1,
      column: 6
    },
    {
      code: "$var:10px;",
      fixed: "$var: 10px;",
      description: "$var:10px;",
      message: messages.expectedAfterAtLeast(),
      line: 1,
      column: 5
    }
  ]
});

testRule({
  ruleName,
  config: ["always"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "@include foo($var: 1px);",
      description: "always: named argument in @include has space after colon"
    },
    {
      code: "@include foo($var : 1px, $other: 2px);",
      description:
        "always: multiple named arguments in @include have space after colon"
    },
    {
      code: "@include foo($var: url(data:image/png;base64,abc));",
      description: "always: colon in argument value is ignored"
    }
  ],

  reject: [
    {
      code: "@include foo($var:1px);",
      fixed: "@include foo($var: 1px);",
      description:
        "always: named argument in @include without space after colon",
      message: messages.expectedAfter(),
      line: 1,
      column: 18
    },
    {
      code: "@include foo($var :  1px);",
      fixed: "@include foo($var : 1px);",
      description:
        "always: named argument in @include with multiple spaces after colon",
      message: messages.expectedAfter(),
      line: 1,
      column: 19
    },
    {
      code: "@include foo($var:1px, $other:2px);",
      fixed: "@include foo($var: 1px, $other: 2px);",
      description:
        "always: multiple named arguments in @include without space after colon",
      warnings: [
        {
          message: messages.expectedAfter(),
          line: 1,
          column: 18
        },
        {
          message: messages.expectedAfter(),
          line: 1,
          column: 30
        }
      ]
    }
  ]
});

testRule({
  ruleName,
  config: ["never"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "@include foo($var:1px, $other:2px);",
      description:
        "never: named arguments in @include without space after colon"
    },
    {
      code: "@include foo($file:url(data:image/png;base64,abc));",
      description: "never: colon in argument value is ignored"
    }
  ],

  reject: [
    {
      code: "@include foo($var: 1px);",
      fixed: "@include foo($var:1px);",
      description: "never: named argument in @include with space after colon",
      message: messages.rejectedAfter(),
      line: 1,
      column: 18
    },
    {
      code: "@include foo($var: 1px, $other: 2px);",
      fixed: "@include foo($var:1px, $other:2px);",
      description:
        "never: multiple named arguments in @include with space after colon",
      warnings: [
        {
          message: messages.rejectedAfter(),
          line: 1,
          column: 18
        },
        {
          message: messages.rejectedAfter(),
          line: 1,
          column: 31
        }
      ]
    }
  ]
});

testRule({
  ruleName,
  config: ["always-single-line"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "@include foo($var: 1px);",
      description:
        "always-single-line: named argument in @include has space after colon"
    },
    {
      code: "@include foo($var:(\n  1,\n  2\n));",
      description:
        "always-single-line: multiline argument value in @include is ignored"
    }
  ],

  reject: [
    {
      code: "@include foo($var:1px);",
      fixed: "@include foo($var: 1px);",
      description:
        "always-single-line: named argument in @include without space after colon",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 18
    },
    {
      code: "@include foo($var:\n  1px);",
      fixed: "@include foo($var: 1px);",
      description:
        "always-single-line: newline after colon in @include named argument",
      message: messages.expectedAfterSingleLine(),
      line: 1,
      column: 18
    }
  ]
});

testRule({
  ruleName,
  config: ["at-least-one-space"],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: "@include foo($var: 1px);",
      description: "at-least-one-space: named argument in @include"
    },
    {
      code: "@include foo($var:    1px);",
      description:
        "at-least-one-space: multiple spaces in @include named argument"
    }
  ],

  reject: [
    {
      code: "@include foo($var:1px);",
      fixed: "@include foo($var: 1px);",
      description:
        "at-least-one-space: named argument in @include without space after colon",
      message: messages.expectedAfterAtLeast(),
      line: 1,
      column: 18
    }
  ]
});
