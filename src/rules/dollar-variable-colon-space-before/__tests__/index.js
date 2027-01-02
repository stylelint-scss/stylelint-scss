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
      code: "a { $var1 :200px }",
      description: "a { $var1 :200px }"
    },
    {
      code: "a { $var1 : 200px }",
      description: "a { $var1 : 200px }"
    },
    {
      code: "a { $var1 :\n200px }",
      description: "a { $var1 :\\n200px }"
    },
    {
      code: "a { $var1 :\r\n200px }",
      description: "a { $var1 :\\r\\n200px }"
    },
    {
      code: "a { width: 10px; }",
      description: "Not a SCSS var, ignoring: width: 10px."
    },
    {
      code: "$background : url(data:application/font-woff;...);",
      description: "$background : url(data:application/font-woff;...);"
    },
    {
      code: "@function ($a:10) {}",
      description:
        "Default in a function definition, ignored: @function ($a: 10)"
    }
  ],

  reject: [
    {
      code: "a { $var1: 200px; }",
      fixed: "a { $var1 : 200px; }",
      description: "a { $var1: 200px; }",
      message: messages.expectedBefore(),
      line: 1,
      column: 10
    },
    {
      code: "a { $var1  : 200px; }",
      fixed: "a { $var1 : 200px; }",
      description: "a { $var1  : 200px; }",
      message: messages.expectedBefore(),
      line: 1,
      column: 12
    },
    {
      code: "a { $var1\t: 200px; }",
      fixed: "a { $var1 : 200px; }",
      description: "Tab before: a { $var1\\t: 200px; }",
      message: messages.expectedBefore(),
      line: 1,
      column: 11
    },
    {
      code: "a { $var1\n: 200px; }",
      fixed: "a { $var1 : 200px; }",
      description: "Newline before: a { $var1\\n: 200px; }",
      message: messages.expectedBefore(),
      line: 2,
      column: 1
    },
    {
      code: "a { $var1\r\n: 200px; }",
      fixed: "a { $var1 : 200px; }",
      description: "CRLF before: a { $var1\\r\\n: 200px; }",
      message: messages.expectedBefore(),
      line: 2,
      column: 1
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
      code: "a { $var1:200px }",
      description: "a { $var1:200px }"
    },
    {
      code: "a { $var1: 200px }",
      description: "a { $var1: 200px }"
    },
    {
      code: "a { $var1:\n200px }",
      description: "a { $var1:\\n200px }"
    },
    {
      code: "a { $var1:\r\n200px }",
      description: "a { $var1:\\r\\n200px }"
    },
    {
      code: "a { width : 10px; }",
      description: "Not a SCSS var, ignoring: width : 10px;"
    }
  ],

  reject: [
    {
      code: "a { $var1 : 200px; }",
      fixed: "a { $var1: 200px; }",
      description: "a { $var1 : 200px; }",
      message: messages.rejectedBefore(),
      line: 1,
      column: 11
    },
    {
      code: "a { $var1  : 200px; }",
      fixed: "a { $var1: 200px; }",
      description: "a { $var1  : 200px; }",
      message: messages.rejectedBefore(),
      line: 1,
      column: 12
    },
    {
      code: "a { $var1\t: 200px; }",
      fixed: "a { $var1: 200px; }",
      description: "a { $var1\\t: 200px; }",
      message: messages.rejectedBefore(),
      line: 1,
      column: 11
    },
    {
      code: "a { $var1\n: 200px; }",
      fixed: "a { $var1: 200px; }",
      description: "a { $var1\\n: 200px; }",
      message: messages.rejectedBefore(),
      line: 2,
      column: 1
    },
    {
      code: "a { $var1\r\n: 200px; }",
      fixed: "a { $var1: 200px; }",
      description: "a { $var1\\r\\n: 200px; }",
      message: messages.rejectedBefore(),
      line: 2,
      column: 1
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
      code: "@include foo($var : 1px);",
      description: "always: named argument in @include has space before colon"
    },
    {
      code: "@include foo($var : 1px, $other : 2px);",
      description:
        "always: multiple named arguments in @include have space before colon"
    }
  ],

  reject: [
    {
      code: "@include foo($var: 1px);",
      fixed: "@include foo($var : 1px);",
      description:
        "always: named argument in @include without space before colon",
      message: messages.expectedBefore(),
      line: 1,
      column: 18
    },
    {
      code: "@include foo($var  : 1px);",
      fixed: "@include foo($var : 1px);",
      description:
        "always: named argument in @include with multiple spaces before colon",
      message: messages.expectedBefore(),
      line: 1,
      column: 20
    },
    {
      code: "@include foo($var: 1px, $other: 2px);",
      fixed: "@include foo($var : 1px, $other : 2px);",
      description:
        "always: multiple named arguments in @include without space before colon",
      warnings: [
        {
          message: messages.expectedBefore(),
          line: 1,
          column: 18
        },
        {
          message: messages.expectedBefore(),
          line: 1,
          column: 31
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
      code: "@include foo($var: 1px);",
      description:
        "never: named argument in @include without space before colon"
    },
    {
      code: "@include foo($file:url(data:image/png;base64,abc));",
      description: "never: colon in argument value is ignored"
    }
  ],

  reject: [
    {
      code: "@include foo($var : 1px);",
      fixed: "@include foo($var: 1px);",
      description: "never: named argument in @include with space before colon",
      message: messages.rejectedBefore(),
      line: 1,
      column: 19
    }
  ]
});
