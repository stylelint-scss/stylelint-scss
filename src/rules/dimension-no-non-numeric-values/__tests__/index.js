import testRule from "../../../testUtils/testRule.js";

import rule, { units } from "../index.js";

const { ruleName, messages } = rule;

testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",
  accept: loopOverUnits({
    code: `
    p {
      padding: 1 * 1%unit%;
    }
    `,
    description: "Accepts proper value interpolation with %unit%"
  }).concat([
    {
      code: "$pad: 2; $doublePad: px#{$pad}px;",
      description: "does not report when a unit is preceded by another string"
    },
    {
      code: "$pad: 2; $doublePad: #{$pad}pxx;",
      description: "does not report lint when no understood units are used"
    },
    {
      code: `$pad: "2";
      $string: "#{$pad}px";`,
      description: "does not report lint when string is quoted"
    },
    {
      code: `
      @include media-breakpoint-up($grid-gutter-breakpoint) {
        --#{$variable-prefix}gutter-x: #{$gutter * 2};
      }`,
      description: "ignores interpolation without a unit"
    },
    {
      code: "$a: 2; p { width: #{$a}px-foo; }",
      description: "does not report when the unit continues as an identifier"
    },
    {
      code: "$a: 2; p { width: foo-#{$a}px; }",
      description: "does not report when preceded by an identifier"
    },
    {
      code: "$a: 2; $b: 3; p { width: #{$a}#{$b}px; }",
      description: "does not report chained interpolations"
    },
    {
      code: '$a: 2; p { content: "#{$a}px"; }',
      description: "does not report inside a double-quoted string"
    },
    {
      code: "$a: 2; p { content: '#{$a}px'; }",
      description: "does not report inside a single-quoted string"
    },
    {
      code: '$a: 2; p { content: "a #{map.get($m, "k")} b #{$a}px"; }',
      description: "does not report inside a string with nested quoted strings"
    },
    {
      code: "$a: 2; p { --x: #{$a}px; }",
      description: "does not report in custom properties"
    },
    {
      code: "$a: 2; @media (min-width: #{$a}px) { p { color: red; } }",
      description: "does not report in plain CSS at-rules"
    },
    {
      code: "$a: 2; p { width: #{$a} px; }",
      description: "does not report when separated from the unit by a space"
    }
  ]),
  reject: loopOverUnits({
    code: `
      p {
        padding: #{$value}%unit%;
      }
      `,
    message: messages.rejected("%unit%"),
    line: 3,
    column: 18,
    endLine: 3,
    endColumn: 33,
    description: "Rejects interpolation with %unit%"
  }).concat([
    {
      code: "$var: #{$some-expr}px;",
      description: "reports the example from the issue",
      line: 1,
      column: 7,
      endLine: 1,
      endColumn: 22,
      message: messages.rejected("px")
    },
    {
      code: "$a: 2; $var: #{$a * 2}px;",
      description: "reports multiplication inside interpolation",
      line: 1,
      column: 14,
      endLine: 1,
      endColumn: 25,
      message: messages.rejected("px")
    },
    {
      code: "$myVar: 2; $var: #{$myVar}px;",
      description: "reports camelCase variables",
      message: messages.rejected("px")
    },
    {
      code: "$var: #{math.div($a, 2)}rem;",
      description: "reports function calls inside interpolation",
      message: messages.rejected("rem")
    },
    {
      code: "$var: #{if($a, 1, 2)}px;",
      description: "reports nested parentheses inside interpolation",
      message: messages.rejected("px")
    },
    {
      code: '$var: "#{map.get($m, "k")}" #{$a}px;',
      description: "reports after a string containing a nested quoted string",
      line: 1,
      column: 29,
      message: messages.rejected("px")
    },
    {
      code: "$var: #{$a}%;",
      description: "reports percentages",
      message: messages.rejected("%")
    },
    {
      code: "$var: #{$a}PX;",
      description: "reports units case-insensitively",
      message: messages.rejected("PX")
    },
    {
      code: "$var: #{$a}cqw;",
      description: "reports container units",
      message: messages.rejected("cqw")
    },
    {
      code: "$var: #{$a}dvh;",
      description: "reports dynamic viewport units",
      message: messages.rejected("dvh")
    },
    {
      code: "p { margin: #{$a}px #{$b}em; }",
      description: "reports every occurrence in a value",
      warnings: [
        { message: messages.rejected("px"), line: 1, column: 13 },
        { message: messages.rejected("em"), line: 1, column: 21 }
      ]
    },
    {
      code: "@function f($a) { @return #{$a}px; }",
      description: "reports in @return",
      line: 1,
      column: 27,
      message: messages.rejected("px")
    },
    {
      code: "@mixin m($a) {} p { @include m(#{$a}px); }",
      description: "reports in @include arguments",
      line: 1,
      column: 32,
      message: messages.rejected("px")
    },
    {
      code: "$pad: 2; $padAndMore: #{$pad + 5}px;",
      description: "reports lint when expression used in interpolation",
      line: 1,
      column: 23,
      endLine: 1,
      endColumn: 36,
      message: messages.rejected("px")
    },
    {
      code: `
      p {
        padding: ($foo * 1rem) #{$foo}px;
      }
      `,
      description: "reports lint when mixing accepted and rejected syntax",
      line: 3,
      column: 32,
      endLine: 3,
      endColumn: 41,
      message: messages.rejected("px")
    },
    {
      code: `
      p {
        padding: ($foo * 1rem) #{$foo}px 4vmin;
      }
      `,
      description: "reports lint when mixing accepted and rejected syntax",
      line: 3,
      column: 32,
      endLine: 3,
      endColumn: 41,
      message: messages.rejected("px")
    },
    {
      code: `
      p {
        padding: 1em #{$foo}vmin;
      }
      `,
      description: "reports lint when mixing normal unit and rejected syntax",
      line: 3,
      column: 22,
      endLine: 3,
      endColumn: 33,
      message: messages.rejected("vmin")
    },
    {
      code: `
      p {
        padding: 1em #{$foo}vmin 2rem;
      }
      `,
      description: "reports lint when mixing normal unit and rejected syntax",
      line: 3,
      column: 22,
      endLine: 3,
      endColumn: 33,
      message: messages.rejected("vmin")
    }
  ])
});

function loopOverUnits(codeBlock) {
  return units.map(unit => {
    const block = {
      code: codeBlock.code.replace(/%unit%/g, unit),
      description: codeBlock.description.replace(/%unit%/g, unit)
    };

    if (codeBlock.message) {
      block.message = codeBlock.message.replace(/%unit%/g, unit);
    }

    if (codeBlock.line) {
      block.line = codeBlock.line;
    }

    if (codeBlock.column) {
      block.column = codeBlock.column;
    }

    return block;
  });
}
