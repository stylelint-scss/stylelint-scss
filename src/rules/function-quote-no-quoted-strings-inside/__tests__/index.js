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
          font-family: quote();
        }
      `,
      description: "accepts an empty quote()"
    },
    {
      code: `
        p {
          font-family: quote(Helvetica);
        }
      `,
      description: "accepts strings without quotes"
    },
    {
      code: `
        $font: Helvetica;
        p {
          font-family: quote($font);
        }
      `,
      description: "accepts variables representing strings that are unquoted."
    }
  ],

  reject: [
    {
      code: `
        p {
          font-family: quote("Helvetica");
        }
      `,
      description: "does not accept strings with quotes",
      message: messages.rejected,
      line: 3,
      column: 24,
      endLine: 3,
      endColumn: 29,
      fixed: `
        p {
          font-family: "Helvetica";
        }
      `
    },
    {
      code: `
        $font: "Helvetica";
        p {
          font-family: quote($font);
        }
      `,
      description:
        "does not accept variables representing strings that are quoted.",
      line: 4,
      column: 24,
      endLine: 4,
      endColumn: 29,
      message: messages.rejected,
      fixed: `
        $font: "Helvetica";
        p {
          font-family: $font;
        }
      `
    },
    {
      code: `
      $area-row: "1";
      @if $template {
        $template: $template quote($area-row);
      }
      @else {
        $template: quote($area-row);
      }
      `,
      description: "issue #633",
      warnings: [
        {
          column: 30,
          endColumn: 35,
          endLine: 4,
          line: 4,
          message: messages.rejected
        },
        {
          column: 20,
          endColumn: 25,
          endLine: 7,
          line: 7,
          message: messages.rejected
        }
      ],
      fixed: `
      $area-row: "1";
      @if $template {
        $template: $template $area-row;
      }
      @else {
        $template: $area-row;
      }
      `,
    },
    {
      code: `
        p {
          font-family: quote("Helvetica"), var(--font);
        }
      `,
      description:
        "does not accept strings with quotes before another function",
      message: messages.rejected,
      line: 3,
      column: 24,
      endLine: 3,
      endColumn: 29,
      fixed: `
        p {
          font-family: "Helvetica", var(--font);
        }
      `
    },
    {
      code: `
        p {
          font-family: quote("Helvetica") quote("Arial");
        }
      `,
      description: "does not accept two quoted strings in one value",
      warnings: [
        {
          column: 24,
          endColumn: 29,
          endLine: 3,
          line: 3,
          message: messages.rejected
        },
        {
          column: 43,
          endColumn: 48,
          endLine: 3,
          line: 3,
          message: messages.rejected
        }
      ],
      fixed: `
        p {
          font-family: "Helvetica" "Arial";
        }
      `
    }
  ]
});
