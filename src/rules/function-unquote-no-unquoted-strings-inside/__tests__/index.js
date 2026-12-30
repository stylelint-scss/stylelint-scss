import testRule from "../../../testUtils/testRule.js";

import rule from "../index.js";

const { ruleName, messages } = rule;

// always-intermediate
testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: `
        p {
          font-family: unquote();
        }
      `,
      description: "accepts an empty unquote()"
    },
    {
      code: `
        p {
          font-family: unquote("Helvetica");
        }
      `,
      description: "accepts strings with quotes"
    },
    {
      code: `
        $font: "Helvetica";
        p {
          font-family: unquote($font);
        }
      `,
      description: "accepts variables representing strings that are quoted."
    }
  ],

  reject: [
    {
      code: `
        p {
          font-family: unquote(Helvetica);
        }
      `,
      description: "does not accept strings without quotes",
      message: messages.rejected,
      line: 3,
      column: 24,
      endLine: 3,
      endColumn: 31,
      fixed: `
        p {
          font-family: Helvetica;
        }
      `
    },
    {
      code: `
        $font: Helvetica;
        p {
          font-family: unquote($font);
        }
      `,
      description:
        "does not accept variables representing strings that are quoted.",
      message: messages.rejected,
      line: 4,
      column: 24,
      endLine: 4,
      endColumn: 31,
      fixed: `
        $font: Helvetica;
        p {
          font-family: $font;
        }
      `
    },
    {
      code: `
      a {
        border: outset unquote(#f33);
      }
      `,
      description: "#1040",
      message: messages.rejected,
      line: 3,
      column: 24,
      endLine: 3,
      endColumn: 31,
      fixed: `
      a {
        border: outset #f33;
      }
      `,
    },
    {
      code: `
        p {
          font-family: unquote(Helvetica), var(--font);
        }
      `,
      description:
        "does not accept strings without quotes before another function",
      message: messages.rejected,
      line: 3,
      column: 24,
      endLine: 3,
      endColumn: 31,
      fixed: `
        p {
          font-family: Helvetica, var(--font);
        }
      `
    },
    {
      code: `
        p {
          font-family: unquote(Helvetica) unquote(Arial);
        }
      `,
      description: "does not accept two unquoted strings in one value",
      warnings: [
        {
          column: 24,
          endColumn: 31,
          endLine: 3,
          line: 3,
          message: messages.rejected
        },
        {
          column: 43,
          endColumn: 50,
          endLine: 3,
          line: 3,
          message: messages.rejected
        }
      ],
      fixed: `
        p {
          font-family: Helvetica Arial;
        }
      `
    }
  ]
});
