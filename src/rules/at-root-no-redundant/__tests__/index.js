import testRule from "../../../testUtils/testRule.js";

import rule from "../index.js";

const { ruleName, messages } = rule;

testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",

  accept: [
    {
      code: `
      .a { @at-root .b { c: d } }
      `,
      description: "@at-root rule is nested."
    },
    {
      code: `
      .a { @at-root .b#{&} { c: d; } }
      `,
      description:
        "@at-root is followed by a selector with an interpolated `&`."
    },
    {
      code: `
      .a { @at-root .b { .c & { d: e; } } }
      `,
      line: 2,
      column: 12,
      message: messages.rejected,
      description: "A parent selector (&) is used under the @at-root rule."
    },
    {
      code: `
      .a {
        @at-root .b {
          @keyframes slidein {
            from {
              transform: translateX(0%);
            }

            to {
              transform: translateX(100%);
            }
          }
        }
      }`,
      description: "@at-root outside a keyframes block, nested."
    },
    {
      code: `
      @mixin foo {}

      @keyframes slidein {
        from {
          @include foo;
          transform: translateX(0%);
        }

        to {
          transform: translateX(100%);
        }
      }`,
      description: "Other at-rules nested inside @keyframes block."
    },
    {
      code: `
      .foo {
        @at-root .bar,
        &baz {
          a: b;
        }
      }
      `,
      description:
        "@at-root is followed by a nested selector containing`&` outside interpolation."
    },
    {
      code: `
      .a { @at-root c &, .a#{&}.b { c: d } }
      `,
      description: "selector list, contains interpolation"
    }
  ],
  reject: [
    {
      code: `
      @at-root .a { b: c; }
      `,
      line: 2,
      column: 7,
      endLine: 2,
      endColumn: 15,
      message: messages.rejected,
      description: "@at-root rule is already in the root."
    },
    {
      code: `
      .a { @at-root .b & { c: d; } }
      `,
      line: 2,
      column: 12,
      message: messages.rejected,
      description:
        "@at-root is followed by a selector with a `&` outside an interpolation."
    },
    {
      code: `
      .a { @at-root .b & #{.c} { d: e; } }
      `,
      line: 2,
      column: 12,
      message: messages.rejected,
      description:
        "@at-root is followed by a selector with a `&` outside an interpolation."
    },
    {
      code: `
      @keyframes slidein {
        @at-root from {
          transform: translateX(0%);
        }

        to {
          transform: translateX(100%);
        }
      }`,
      line: 3,
      column: 9,
      message: messages.rejected,
      description: "@at-root inside a keyframes block, top level."
    },
    {
      code: `
      @keyframes slidein {
        from {
          transform: translateX(0%);
             @at-root from {
              transform: translateX(100%);
             }
             to {
                transform: translateX(0%);
              }
        }

        to {
          transform: translateX(100%);
        }
      }`,
      line: 5,
      column: 14,
      message: messages.rejected,
      description: "@at-root inside a @keyframes block, nested."
    },
    {
      code: `
      .foo {
        @at-root &.bar,
        &baz {
          a: b;
        }
      }
      `,
      line: 3,
      column: 9,
      message: messages.rejected,
      description:
        "@at-root is followed by selectors all containing `&` outside interpolation."
    },
    {
      code: `
      .a { @at-root .a & .b, .c & { c: d } }
      `,
      line: 2,
      column: 12,
      message: messages.rejected,
      description: "selector list, all redundant"
    },
    {
      code: `
      @at-root {
        .foo {
          color: red;
        }
      }
      `,
      line: 2,
      column: 7,
      endLine: 2,
      endColumn: 15,
      message: messages.rejected,
      description: "bare @at-root block already in the root."
    }
  ]
});

// Test with fix
testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: `
      .a { @at-root .b { c: d } }
      `,
      description: "@at-root rule is nested."
    }
  ],
  reject: [
    {
      code: `
      .a { @at-root .b { c: d } }
      @at-root .a { b: c; }`,
      fixed: `
      .a { @at-root .b { c: d } }
      .a { b: c; }`,
      line: 3,
      column: 7,
      message: messages.rejected,
      description: "@at-root rule is already in the root."
    },
    {
      code: `
      .a { @at-root .b & { c: d; } }`,
      fixed: `
      .a { .b & { c: d; } }`,
      line: 2,
      column: 12,
      message: messages.rejected,
      description: "@at-root is followed by a `&` outside an interpolation."
    },
    {
      code: `
      @keyframes slidein {
        @at-root from {
          transform: translateX(0%);
        }

        to {
          transform: translateX(100%);
        }
      }`,
      fixed: `
      @keyframes slidein {
        from {
          transform: translateX(0%);
        }

        to {
          transform: translateX(100%);
        }
      }`,
      line: 3,
      column: 9,
      message: messages.rejected,
      description: "@at-root inside a @keyframes block, nested."
    },
    {
      code: `
      .foo {
        @at-root &.bar,
        &baz {
          a: b;
        }
      }
      `,
      fixed: `
      .foo {
        &.bar,
        &baz {
          a: b;
        }
      }
      `,
      line: 3,
      column: 9,
      message: messages.rejected,
      description:
        "@at-root is followed by selectors all containing `&` outside interpolation."
    },
    {
      code: `
      @at-root {
        .foo {
          color: red;
        }
      }
      `,
      fixed: `
        .foo {
          color: red;
        }
      `,
      line: 2,
      column: 7,
      endLine: 2,
      endColumn: 15,
      message: messages.rejected,
      description: "bare @at-root block already in the root unwraps children."
    },
    {
      code: `
      .foo {
        @at-root &.bar /* a */, &.baz {
          // b
          margin: { left: 1px; }

          .qux { // c */
            color: red;
          }
        }
      }
      `,
      fixed: `
      .foo {
        &.bar /* a */, &.baz {
          // b
          margin: { left: 1px; }

          .qux { // c */
            color: red;
          }
        }
      }
      `,
      line: 3,
      column: 9,
      message: messages.rejected,
      description: "keeps double-slash comments inside of @at-root."
    }
  ]
});
