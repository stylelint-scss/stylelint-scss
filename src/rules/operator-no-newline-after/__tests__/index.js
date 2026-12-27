import testRule from "../../../testUtils/testRule.js";

import rule from "../index.js";

const { ruleName, messages } = rule;

// ------------------------------------------------------------------------
// Testing +
// ------------------------------------------------------------------------

// +, before a number (with or without a unit)
testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",

  accept: [
    {
      code: "a { width: 1 +1; }",
      description: "List. width: 1 +1."
    },
    {
      code: "a { width: s1- +1; }",
      description: "List. width: s1- +1."
    },
    {
      code: `
      a {
        width: 10px
          + 1;
      }
    `,
      description: "Newline before the op: 10px\\n          + 1"
    },
    {
      code: `
      a {
        width: 10px /
          1;
      }
    `,
      description:
        "Newline after a character, that is not an operator: 10px /\\n  1"
    },
    {
      code: `
      a {
        width: 10px + 1
          + 1;
      }
    `,
      description: "Newline after the following op: 10px + 1\\n         + 1"
    },
    {
      code: `
      @font-face {
        font-family: 'Ampersand';
        src: local('Times New Roman');
        unicode-range: U+26;
      }
      `,
      description: "unicode-range"
    }
  ],

  reject: [
    {
      code: `
      a {
        width: 10px +
         1;
      }
    `,
      description: "Newline-operator-indentation: 10px +\\n1px.",
      message: messages.rejected("+"),
      line: 3,
      column: 21,
      endLine: 3,
      endColumn: 22
    },
    {
      code: `
      a {
        width: 10px +
1;
      }
    `,
      description: "Newline-operator-operand: 10px +\\n1px.",
      message: messages.rejected("+"),
      line: 3,
      column: 21
    }
  ]
});

testRule({
  ruleName,
  config: [true],
  syntax: "html",
  skip: true,

  accept: [
    {
      code: `
a {
  width: 10px +
    1;
}
<style type="text/scss">
a {
  width: 10px
    + 1;
}
</style>
`
    }
  ],

  reject: [
    {
      code: `
a {
  width: 10px +
    1;
}
<style type="text/scss">
 a {
  width: 10px +
    1;
}
</style>
`,
      message: messages.rejected("+"),
      line: 8,
      column: 15
    }
  ]
});

testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",

  accept: [
    {
      code: `
      a {
        grid-template:
          "a b" 1fr
          "c d" 1fr /
          1fr 1fr;
      }
    `,
      description: "Newline after a slash in grid-template"
    },
    {
      code: `
      a {
        grid-template:
          "a" minmax(0, min-content) /
          1fr;
      }
    `,
      description: "Newline after a slash in grid-template, next to a function"
    },
    {
      code: `
      a {
        grid-area: 1 /
          2;
      }
    `,
      description: "Newline after a slash in grid-area"
    },
    {
      code: `
      a {
        grid: auto-flow /
          1fr;
        grid-row: 1 /
          -1;
        grid-column: 1 /
          span 2;
      }
    `,
      description: "Newline after a slash in grid, grid-row and grid-column"
    }
  ],

  reject: [
    {
      code: `
      a {
        grid-template-columns: $a +
          $b;
      }
    `,
      description: "Newline after another operator in a grid property",
      message: messages.rejected("+"),
      line: 3,
      column: 35,
      endLine: 3,
      endColumn: 36
    },
    {
      code: `
      a {
        grid-template: minmax(max(1px, 100% /
          var(--a)), 1fr) / 1fr;
      }
    `,
      description: "Newline after a division in a function in a grid property",
      message: messages.rejected("/"),
      line: 3,
      column: 45,
      endLine: 3,
      endColumn: 46
    },
    {
      code: `
      a {
        grid-row: #{$a /
          $b} / 2;
      }
    `,
      description:
        "Newline after a division in interpolation in a grid property",
      message: messages.rejected("/"),
      line: 3,
      column: 24,
      endLine: 3,
      endColumn: 25
    },
    {
      code: `
      a {
        grid-gap: $a /
          2;
      }
    `,
      description:
        "Newline after a division in a grid property without separators",
      message: messages.rejected("/"),
      line: 3,
      column: 22,
      endLine: 3,
      endColumn: 23
    }
  ]
});
