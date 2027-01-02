import { test } from "node:test";

import testRule from "../../../testUtils/testRule.js";

import plugin from "../../../index.js";
import rule from "../index.js";
import { stripIndent } from "common-tags";
import stylelint from "stylelint";

const { ruleName, messages } = rule;

testRule({
  ruleName,
  config: true,

  accept: [
    {
      code: "a { color: null; }",
      description: "null omits the declaration"
    },
    {
      code: "a { width: null /* comment */; }",
      description: "null followed by a comment"
    },
    {
      code: "a { font: { size: null; } }",
      description: "null in a nested property"
    },
    {
      code: "a { margin: 1px\n  math.div(4px, 2)\n  3px; }",
      description: "multi-line value with a namespaced function"
    },
    {
      code: "a { top: 0; }"
    },
    {
      code: "a { @starting-style { opacity: 0; } }"
    },
    {
      code: "a { @media screen { top: 0; } }"
    },
    {
      code: "a { margin: auto 10em; }"
    },
    {
      code: "a { margin-inline: calc(100% - 10px); }"
    },
    {
      code: "a { top: var(--foo); }"
    },
    {
      code: "a { top: env(titlebar-area-height); }"
    },
    {
      code: "a { foo: 1px; }"
    },
    {
      code: "a { --foo: 1px; }"
    },
    {
      code: "a { --foo: { color: red; }; }",
      description: "custom property set"
    },
    {
      code: "a { color: calc(1px + 1s) + 1px; }",
      description: "Sass operator outside a math function"
    },
    {
      code: "a { width: (calc(100% - 10px)); }",
      description: "a math function in Sass parentheses"
    },
    {
      code: "a { margin: 0 (calc(100% - 10px)); }"
    },
    {
      code: "a { transform: TRANSLATEX(10px); }",
      description: "uppercase camelCase function"
    },
    {
      code: "@function RGB($a) { @return $a; } a { color: RGB(1); }",
      description: "declared function shadowing a CSS function"
    },
    {
      code: "@function linear_gradient($a) { @return red; } a { background-image: linear-gradient(1); }",
      description:
        "declared function called with hyphens instead of underscores"
    },
    {
      code: "a { color: lightgrey; }"
    },
    {
      code: "a { color: lightgray; }"
    },
    {
      code: "a { color: oklch(from red l c calc(h / 2) / alpha); }"
    },
    {
      code: "a { display: -moz-inline-stack; }"
    },
    {
      code: "a { color: -moz-initial; }"
    },
    {
      code: "a { font-size: clamp(1rem, 1vw + 1rem, 3rem); }"
    },
    {
      code: "a { font-size: min(1rem, 3rem); }"
    },
    {
      code: "a { font-size: max(1rem, 3rem); }"
    },
    {
      code: "a { font-size: larger; }"
    },
    {
      code: "a { font-size: math; }"
    },
    {
      code: "a { font-family: math; }"
    },
    {
      code: "a { font: math math; }"
    },
    {
      code: "a { font: math math, math; }"
    },
    {
      code: "a { word-break: auto-phrase; }"
    },
    {
      code: "a { overflow: overlay; }"
    },
    {
      code: "a { width: min-intrinsic; }"
    },
    {
      code: "a { view-timeline: --bar x; }"
    },
    {
      code: "a { view-timeline: --qux inline 1px 2px; }"
    },
    {
      code: "a { anchor-name: --bar, --qux; }"
    },
    {
      code: "@font-face { font-weight: bolder; }",
      description: "ignore descriptors with unknown values"
    },
    {
      code: "a { color: if(media(all): red;); }",
      description: "ignore csstree parse errors for `if()` function"
    },
    {
      code: "a { content: attr(data-foo type(<string>)) }",
      description: "ignore csstree parse errors for `attr()` function"
    },
    {
      code: stripIndent`
				a { font-weight: bolder; }
				@font-face { font-weight: 100 200; }
			`,
      description:
        "at-rule descriptor and property with the same name but different syntaxes"
    },
    /* Not supported.
    {
      code: stripIndent`
				a { --foo: 10px; }
				@property --foo {
					syntax: not-a-string;
					inherits: false;
					initial-value: #c0ffee;
				}
			`,
      description: "ignore descriptors with unknown values"
    },
    */
    {
      code: stripIndent`
				a { --foo: red; }
				@property --foo {
					syntax: "<length";
					inherits: false;
					initial-value: 0;
				}
			`,
      description: "unparseable @property syntax"
    },
    {
      code: stripIndent`
				a { --foo: red; }
				@property --foo {
					syntax: "<length> |";
					inherits: false;
					initial-value: 0;
				}
			`,
      description: "@property syntax with a trailing combinator"
    },
    {
      code: stripIndent`
				a { --foo: red; }
				@property --foo {
					syntax: "<not-a-type>";
					inherits: false;
					initial-value: 0;
				}
			`,
      description: "@property syntax with an unknown type"
    },
    {
      code: stripIndent`
				a { --foo: red; }

				@property --foo {
					syntax: "<color>";
					inherits: false;
					initial-value: #c0ffee;
				}
			`
    },
    {
      code: stripIndent`
				a { --foo: 10px; }
				a { --foo: 10%; }

				@property --foo {
					syntax: "<length> | <percentage>";
					inherits: false;
					initial-value: 10px;
				}
			`
    },
    {
      code: stripIndent`
				a { --foo: bigger; }
				a { --foo: BIGGER; }

				@property --foo {
					syntax: "big | bigger | BIGGER";
					inherits: false;
					initial-value: big;
				}
			`
    },
    {
      code: stripIndent`
				a { --foo: 10px; }
				a { --foo: 10px 10vh; }

				@property --foo {
					syntax: "<length>+";
					inherits: false;
					initial-value: 10px;
				}
			`
    },
    {
      code: stripIndent`
				a { --foo: red; }
				a { --foo: 10px 10vh; }

				@property --foo {
					syntax: "*";
					inherits: false;
					initial-value: 10px;
				}
			`
    },
    {
      code: stripIndent`
				a { --foo: var(--bar); }
				@property --foo {
					syntax: "<color>";
					inherits: false;
					initial-value: #c0ffee;
				}
			`
    },
    {
      code: stripIndent`a {
				top: /* stylelint-disable-next-line scss/declaration-property-value-no-unknown */
					red;
			}`
    },
    {
      code: "a { height: calc-size(auto, size); }"
    },
    {
      code: "a { width: calc-size(auto, round(up, size, 1px)); }"
    },
    {
      code: "a { height: calc-size(max-content, size + 2rem); }"
    },
    {
      code: "a { height: calc-size(calc-size(max-content, size), size + 2rem); }"
    },
    {
      code: "a { transition-timing-function: linear(0 0%, 0.999 44.8%, 0.866 58.4%, 0.998 77.2%, 1 100%) }"
    },
    {
      code: "a { container-type: scroll-state }"
    },
    {
      code: "a { inset: anchor(center) }"
    },
    {
      code: stripIndent`a {
				background: linear-gradient(in hsl longer hue, red, red);
				background: radial-gradient(in hsl longer hue, red, red);
				background: conic-gradient(in hsl longer hue, red, red);
				background: repeating-linear-gradient(in hsl longer hue, red, red 50px);
				background: repeating-radial-gradient(in hsl longer hue, red, red 50px);
				background: repeating-conic-gradient(in hsl longer hue, red 0%, yellow 15%, red 33%);
			}`
    },
    {
      code: "a { appearance: base-select }"
    },
    {
      code: "a { height: calc(2px * 2); }",
      description: "calc with valid multiplication"
    },
    {
      code: "a { height: calc(10px / 2); }",
      description: "calc with valid division"
    },
    {
      code: "a { height: calc(10px + 20px); }",
      description: "calc with dimension + dimension"
    },
    {
      code: "a { height: calc(100% - 10px); }",
      description: "calc with percentage - dimension"
    },
    {
      code: "a { height: calc(10px + 10%); }",
      description: "calc with dimension + percentage"
    },
    {
      code: "a { height: calc(2 * 3px); }",
      description: "calc with number * dimension"
    },
    {
      code: "a { height: calc(var(--foo) + 2); }",
      description: "calc with var() is skipped"
    },
    {
      code: "a { height: calc(var(--foo) * 2); }",
      description: "calc with var() multiplication is skipped"
    },
    {
      code: "a { z-index: calc(2); }",
      description: "calc resulting in number for property that accepts number"
    },
    {
      code: "a { z-index: calc(2 + 2); }",
      description: "calc resulting in number for property that accepts number"
    },
    {
      code: "a { opacity: calc(0.5 + 0.3); }",
      description: "calc resulting in number for property that accepts number"
    },
    {
      code: "a { width: min(10px, 20px); }",
      description: "min function with valid dimensions"
    },
    {
      code: "a { width: max(10px, 20px); }",
      description: "max function with valid dimensions"
    },
    {
      code: "a { width: clamp(10px, 50%, 100px); }",
      description: "clamp function with valid dimensions"
    },
    {
      code: "a { height: calc(env(--some-var) + 10px); }",
      description: "calc with env() is skipped"
    },
    {
      code: "a { width: round(nearest, 10px, 1px); }",
      description: "round function with valid dimensions"
    },
    {
      code: "a { width: mod(10px, 3px); }",
      description: "mod function with valid dimensions"
    },
    {
      code: "a { width: rem(10px, 3px); }",
      description: "rem function with valid dimensions"
    },
    {
      code: "a { width: abs(-10px); }",
      description: "abs function with valid dimension"
    },
    {
      code: "a { z-index: sign(-10); }",
      description: "sign function with valid number"
    },
    {
      code: "a { width: calc(abs(10px) + max(5px, 2px)); }",
      description: "nested math functions without type mix"
    },
    {
      code: "a { width: max(min(10px, 20px), 5px); }",
      description: "nested min inside max function"
    },
    {
      code: "a { width: calc(clamp(5px, 10px, 15px) + 5px); }",
      description: "calc with nested clamp function"
    },
    {
      code: "a { width: calc(10px * 2 / 2); }",
      description: "calc with multiplication and division (no type mix)"
    },
    {
      code: "a { font-size: calc(1em + 2px); }",
      description: "calc with different length units (valid)"
    },
    {
      code: "a { line-height: calc(1.5 * 1.2); }",
      description: "calc with number multiplication for unitless property"
    },
    {
      code: "a { flex-grow: calc(2 - 1); }",
      description: "calc with number subtraction for number property"
    },
    {
      code: "a { width: hypot(3px, 4px); }",
      description: "hypot function with dimensions"
    },
    {
      code: "a { rotate: atan2(1, 1); }",
      description: "atan2 function with numbers"
    },
    {
      code: "a { width: calc(sqrt(4) * 1px); }",
      description: "sqrt function in calc"
    },
    {
      code: "a { width: calc(); }",
      description: "calc with no arguments (empty tokens)"
    },
    {
      code: '@property { syntax: "<color>"; }',
      description: "@property rule with empty params (no property name)"
    },
    {
      code: '@property foo { syntax: "<color>"; }',
      description: "@property rule with non-custom property name"
    },
    {
      code: '@font-face { src: url("font.woff2"); }',
      description: "descriptor declaration inside @font-face (standard syntax)"
    },
    {
      code: "@counter-style thumbs { system: cyclic; }",
      description: "descriptor declaration inside @counter-style"
    },
    {
      code: "@page { margin: 1cm; }",
      description: "descriptor declaration inside @page"
    },
    {
      code: "a { top: calc(0.3 * 100% + 10px); }",
      description:
        "mixed units and percentages checking respects operator precedence"
    },
    {
      code: "a { top: calc(0.3 * 100vh + 15px); }",
      description:
        "mixed units and percentages checking respects operator precedence"
    },
    {
      code: "a { margin-inline: calc(10px)calc(20px); }",
      description: "functions can be written without separating whitespace"
    },
    {
      code: `
      @function get-color() {
        @return #336699;
      }
      .element {
        color: get-color();
      }
    `,
      description: "Function call as value"
    },
    {
      code: `
      @function get-color() {
        @return #336699;
      }
      .element {
        backround: border-box get-color();
      }
    `,
      description: "Function call as value in shorthand format"
    },
    {
      code: `
      $var1: 1px;
      a {
        margin: 2px $var1;
      }
    `,
      description: "SCSS variable as value"
    },
    {
      code: `
      $rounded-corners: false;
      .button {
        border-radius: if($rounded-corners, 5px, null);
      }
    `,
      description: "Hidden declarations as value"
    },
    {
      code: `
      a {
        margin: 3px + 10px;
      }
      `,
      description: "Plus operator"
    },
    {
      code: `
      a {
        margin: 3px - 10px;
      }
      `,
      description: "Less operator"
    },
    {
      code: `
      a {
        margin: 1 + 2 * 3 == 1 + (2 * 3);
      }
      `,
      description: "Several operators"
    },
    {
      code: `
      a {
        padding: 1px +2px;
      }
      `,
      description: "Several operators"
    },
    {
      code: `
      .transparent-blue {
        filter: opacity(10% + 25%);
      }
      `,
      description: "Operators as function arguments"
    },
    {
      code: `
      $var1: minmax($var1, max-content);
      a {
        grid-template-columns: repeat(
          auto-fit,
          $var1
        );
      }`,
      description: "Var as argument in function"
    },
    {
      code: `
      $var1: 3px;
      a {
        grid-template-columns: repeat(
          auto-fit,
          minmax($var1, max-content)
        );
      }`,
      description: "Var as argument in nested functions"
    },
    {
      code: `
        background: transparent
        linear-gradient(
          to right,
          rgba($mat-gray-300, 0) 0%,
          rgba($mat-gray-300, 0.2) 20%,
          rgba($mat-gray-300, 0.5) 50%,
          rgba($mat-gray-300, 0.2) 80%,
          rgba($mat-gray-300, 0) 100%
        )
        repeat-y;`,
      description: "Function call in shorthand format"
    },
    {
      code: `
      @use 'foo';
      .b {
        font-size: foo.bar(26px);
      }`
    },
    {
      code: `
      @use foo;
      .b {
        background-color: foo.$color;
      }`,
      description: "Value is a explicit namespace variable."
    },
    {
      code: `
      @use 'foo';
      .b {
        transition: background-color 0.3s 
        foo.$bar;
      }
      `,
      description: "Multi-line value is a explicit namespace variable."
    },
    {
      code: `
    $acx-white: "#fff";
    .b {
        background: {
          clip: padding-box;
          color: $acx-white;
        }
    }
    `,
      description: "Nested properties in nested declarations."
    },
    {
      code: `
    @use "foo";
    @function color(){
      @return 'blue';
    }
    .b {
        background: {
          clip: foo.clip();
          color: color();
        }
    }
    `,
      description: "Nested properties in nested declarations using functions."
    },
    {
      code: `
    div {
      border: solid #000 {
        width: 1px 1px 1px 7px;
      }
    }
    `,
      description: "Nested properties and shorthand values."
    },
    {
      code: `
      @use "qux";
      .b {
        margin: $foo;
        margin: (-$foo);
        margin: qux.$f-123;
      }
      `
    },
    {
      code: `
        .a {
          box-shadow: half(-1px) 0px half(1px) half(2px)
            colors.get('first');
        }
      `,
      description: "Multiline values with function calls."
    },
    {
      code: `
        @use 'foo/bar';
        .a {
          background-image: linear-gradient(
            to right,
            bar.get('blue') 27%,
            bar.get('red') 73%
          );
        }
      `,
      description:
        "Multiline values with explicit namespace function calls within a function."
    },
    {
      code: `
        .a {
          background-color: rgba(#000, 0.59);
        }
      `,
      description: "Sass rgba() function supporting hex values."
    },
    {
      code: "a { color: rgba(red, 0.5); }",
      description: "Sass rgba() with a named color"
    },
    {
      code: "a { color: rgb(#fff, 50%); }",
      description: "Sass rgb() with a color and alpha"
    },
    {
      code: "a { color: rgba(rgb(1, 2, 3), 0.5); }",
      description: "Sass rgba() with a color function"
    },
    {
      code: "a { color: saturate(red, 10%); }",
      description: "Sass saturate()"
    },
    {
      code: "a { color: invert(#fff, 50%); }",
      description: "Sass invert()"
    },
    {
      code: "a { color: grayscale(red); }",
      description: "Sass grayscale()"
    },
    {
      code: "a { opacity: opacity(red); }",
      description: "Sass opacity()"
    },
    {
      code: "a { color: saturate(rgba(red, 0.5), 10%); }",
      description: "Sass saturate() with a Sass rgba() color"
    },
    {
      code: "a { color: invert(rgb(#fff, 50%)); }",
      description: "Sass invert() with a Sass rgb() color"
    },
    {
      code: "a { border: 1px solid rgba(black, 0.1); }",
      description: "Sass rgba() in a shorthand"
    },
    {
      code: "a { filter: saturate(10%) invert(1) grayscale(1) opacity(0.5); }",
      description: "CSS filter functions"
    },
    {
      code: "a { color: rgb(from red r g b / 50%); }",
      description: "CSS relative color in rgb()"
    },
    {
      code: "a { color: rgba(from red r g b / 50%); }",
      description: "CSS relative color in rgba()"
    },
    {
      code: "a { color: rgba(transparent, 0.5); }",
      description: "Sass rgba() with transparent"
    },
    {
      code: "a { color: invert(red, 50%, hsl); }",
      description: "Sass invert() with a color space"
    },
    {
      code: "a { border: 1px solid invert(red); }",
      description: "Sass invert() in a shorthand"
    },
    {
      code: "a { background: linear-gradient(saturate(red, 10%), blue); }",
      description: "Sass saturate() inside a CSS function"
    },
    {
      code: "a { color: rgba(invert(red), 0.5); }",
      description: "Sass rgba() with a Sass invert() color"
    },
    {
      code: "a { color: rgba(red, calc(1 - 0.5)); }",
      description: "Sass rgba() with a math function"
    },
    {
      code: "a { color: saturate(red, calc(5% + 5%)); }",
      description: "Sass saturate() with a math function"
    },
    {
      code: '@use "sass:color" as *; a { color: invert(red); }',
      description: "Sass invert() from a module without a namespace"
    },
    {
      code: `
        border: solid #000 {
          width: 1px 1px 1px 7px;
        }
      `,
      description: "Nested properties and shorthand values."
    },
    {
      code: `
        .element {
          background-image: linear-gradient(
            45deg,
            css-vars.var(background, hover) 20%,
            transparent 20%
          );
        }
      `,
      description: "Namespace function call nested in linear-gradient."
    },
    {
      code: `
        .element {
          background-color: css-vars.var(background, hover);
        }
      `,
      description: "Namespace function call as declaration value."
    }
  ],

  reject: [
    {
      code: "a { margin: 1px 2px\n    3px\n    4foo; }",
      message: messages.rejected("margin", "4foo"),
      line: 3,
      column: 5,
      endLine: 3,
      endColumn: 9,
      description: "position in a multi-line value"
    },
    {
      code: "a { margin: 1px\n    4foo; }",
      message: messages.rejected("margin", "4foo"),
      line: 2,
      column: 5,
      endLine: 2,
      endColumn: 9,
      description: "position after a single newline"
    },
    {
      code: "a { height:\n    1px\n    calc(2); }",
      message: messages.rejectedMath("height", "2"),
      line: 3,
      column: 10,
      endLine: 3,
      endColumn: 11,
      description: "math expression in a multi-line value"
    },
    {
      code: "a { color: null !important; }",
      message: messages.rejected("color", "null"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 16,
      description: "Sass keeps null declarations with !important"
    },
    {
      code: "a { color: NULL; }",
      message: messages.rejected("color", "NULL"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 16,
      description: "Sass null is case-sensitive"
    },
    {
      code: '@property --foo { syntax: "<color>"; inherits: false; initial-value: red; } a { --foo: null; }',
      message: messages.rejected("--foo", "null", "<color>"),
      line: 1,
      column: 88,
      endLine: 1,
      endColumn: 92,
      description: "null is a literal in a custom property"
    },
    {
      code: "a { text-box-edge: text ex; }",
      message: messages.rejected("text-box-edge", "ex"),
      line: 1,
      column: 25,
      endLine: 1,
      endColumn: 27
    },
    {
      code: "a { text-box-trim: foo; }",
      message: messages.rejected("text-box-trim", "foo"),
      line: 1,
      column: 20,
      endLine: 1,
      endColumn: 23
    },
    {
      code: "a { text-spacing-trim: bar; }",
      message: messages.rejected("text-spacing-trim", "bar"),
      line: 1,
      column: 24,
      endLine: 1,
      endColumn: 27
    },
    {
      code: "a { text-wrap: foo; }",
      message: messages.rejected("text-wrap", "foo"),
      line: 1,
      column: 16,
      endLine: 1,
      endColumn: 19
    },
    {
      code: "a { view-timeline-name: foo; }",
      message: messages.rejected("view-timeline-name", "foo"),
      line: 1,
      column: 25,
      endLine: 1,
      endColumn: 28
    },
    {
      code: "a { view-transition-name:; }",
      message: messages.rejected("view-transition-name", ""),
      line: 1,
      column: 26,
      endLine: 1,
      endColumn: 27
    },
    {
      code: "a { anchor-name: foo; }",
      message: messages.rejected("anchor-name", "foo"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 21
    },
    {
      code: "a { field-sizing: bar; }",
      message: messages.rejected("field-sizing", "bar"),
      line: 1,
      column: 19,
      endLine: 1,
      endColumn: 22
    },
    {
      code: "a { top: unknown; }",
      message: messages.rejected("top", "unknown"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 17
    },
    /* Valid syntax in Sass, should not be rejected.
    {
      code: "a { height: calc-size(foo, 10px * 1.5); }",
      message: messages.rejected("height", "calc-size(foo, 10px * 1.5)"),
      line: 1,
      column: 13,
      endLine: 1,
      endColumn: 39,
      description: "calc-size without size keyword is still validated"
    },
    */
    {
      code: "a { @media screen { top: unknown; } }",
      message: messages.rejected("top", "unknown"),
      line: 1,
      column: 26,
      endLine: 1,
      endColumn: 33
    },
    {
      code: "a { @starting-style { padding: auto; } }",
      message: messages.rejected("padding", "auto"),
      line: 1,
      column: 32,
      endLine: 1,
      endColumn: 36
    },
    {
      code: "a { top: red; }",
      message: messages.rejected("top", "red"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 13
    },
    {
      code: stripIndent`a {
				top: /* a comment */
					red;
			}`,
      message: messages.rejected("top", "red"),
      line: 3,
      column: 6,
      endLine: 3,
      endColumn: 9
    },
    {
      code: "a { color: ; }",
      message: messages.rejected("color", ""),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 13
    },
    {
      code: "a { padding: auto; }",
      message: messages.rejected("padding", "auto"),
      line: 1,
      column: 14,
      endLine: 1,
      endColumn: 18
    },
    {
      code: "a { display: fixed }",
      message: messages.rejected("display", "fixed"),
      line: 1,
      column: 14,
      endLine: 1,
      endColumn: 19
    },
    {
      code: "a { transition: background-color 0.6s ease-in-out 0; }",
      message: messages.rejected("transition", "0"),
      line: 1,
      column: 51,
      endLine: 1,
      endColumn: 52
    },
    {
      code: 'a { margin-top: "10px"; }',
      message: messages.rejected("margin-top", '"10px"'),
      line: 1,
      column: 17,
      endLine: 1,
      endColumn: 23
    },
    {
      code: "a { color: greem; }",
      message: messages.rejected("color", "greem"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 17
    },
    {
      code: "a { filter: alpha(opacity=30); }",
      message: messages.rejectedParseError("filter", "alpha(opacity=30)"),
      line: 1,
      column: 13,
      endLine: 1,
      endColumn: 30
    },
    {
      code: "a { width: calc(1px + 2px)); }",
      description: "parse error next to a math function",
      message: messages.rejectedParseError("width", "calc(1px + 2px))"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 28
    },
    {
      code: `
        a {
          color: red;
          font: {
            size: red;
          }
        }
      `,
      message: messages.rejected("font-size", "red"),
      line: 5,
      column: 19,
      endLine: 5,
      endColumn: 22
    },
    {
      code: stripIndent`
				a { --foo: 10px; }
				@property --foo {
					syntax: "<color>";
					inherits: false;
					initial-value: #c0ffee;
				}
			`,
      message: messages.rejected("--foo", "10px", "<color>"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 16
    },
    {
      code: stripIndent`
				a { --foo: calc(1px + 1s); }
				@property --foo {
					syntax: "<color>";
					inherits: false;
					initial-value: #c0ffee;
				}
			`,
      description: "unsolvable math function for a typed custom property",
      message: messages.rejected("--foo", "calc(1px + 1s)", "<color>"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 26
    },
    {
      code: "a { color: calc(1px + 1s); }",
      description: "unsolvable math function",
      message: messages.rejected("color", "calc(1px + 1s)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 26
    },
    {
      code: "a { color: CALC(1px + 1s); }",
      description: "uppercase math function",
      message: messages.rejected("color", "CALC(1px + 1s)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 26
    },
    {
      code: "@function rgb($a) { @return $a; } a { color: RGB(1); }",
      description: "declared function names are case-sensitive",
      message: messages.rejected("color", "RGB(1)"),
      line: 1,
      column: 46,
      endLine: 1,
      endColumn: 52
    },
    {
      code: "a { color: RGB(0 0 0 0 0); }",
      description: "uppercase function",
      message: messages.rejected("color", "RGB(0 0 0 0 0)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 26
    },
    {
      code: "a { transform: TRANSLATEX(red); }",
      description: "uppercase camelCase function",
      message: messages.rejected("transform", "TRANSLATEX(red)"),
      line: 1,
      column: 16,
      endLine: 1,
      endColumn: 31
    },
    {
      code: "a { transform: translateX(red); }",
      description: "camelCase function",
      message: messages.rejected("transform", "translateX(red)"),
      line: 1,
      column: 16,
      endLine: 1,
      endColumn: 31
    },
    {
      code: 'a { font-family: "Foo" serif; }',
      message: messages.rejected("font-family", "serif"),
      line: 1,
      column: 24,
      endLine: 1,
      endColumn: 29
    },
    {
      code: 'a { font-family: "Foo"  serif; }',
      message: messages.rejected("font-family", "serif"),
      line: 1,
      column: 25,
      endLine: 1,
      endColumn: 30
    },
    {
      code: "a { font-family: serif sans-serif; }",
      message: messages.rejected("font-family", "sans-serif"),
      line: 1,
      column: 24,
      endLine: 1,
      endColumn: 34
    },
    {
      code: "a { font-family: math math; }",
      message: messages.rejected("font-family", "math"),
      line: 1,
      column: 23,
      endLine: 1,
      endColumn: 27
    },
    {
      code: "a { font: serif; }",
      message: messages.rejected("font", "serif"),
      line: 1,
      column: 11,
      endLine: 1,
      endColumn: 16
    },
    {
      code: "a { font: math; }",
      message: messages.rejected("font", ""),
      line: 1,
      column: 15,
      endLine: 1,
      endColumn: 16
    },
    {
      code: "a { color: rgb(67 67 67 70%); }",
      message: messages.rejected("color", "rgb(67 67 67 70%)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 29
    },
    /* Sass supports hex inside rgba(), should not be rejected.
    {
      code: "a { box-shadow: 0 4px 8px 0 rgba(#ff611d, 0.5); }",
      message: messages.rejected("box-shadow", "rgba(#ff611d, 0.5)"),
      line: 1,
      column: 29,
      endLine: 1,
      endColumn: 47,
      description: "a hex color inside rgba()"
    },
    */
    {
      code: "a { color: hsl(#ff611d, 50%, 50%); }",
      message: messages.rejected("color", "hsl(#ff611d, 50%, 50%)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 34,
      description: "a hex color inside hsl()"
    },
    {
      code: "a { background-color: color-mix(in unknown, red, blue); }",
      message: messages.rejected(
        "background-color",
        "color-mix(in unknown, red, blue)"
      ),
      line: 1,
      column: 23,
      endLine: 1,
      endColumn: 55,
      description: "an unknown color space in color-mix()"
    },
    {
      code: "a { background: rgba(255, 255); }",
      message: messages.rejected("background", "rgba(255, 255)"),
      line: 1,
      column: 17,
      endLine: 1,
      endColumn: 31,
      description: "too few arguments in rgba()"
    },
    {
      code: "a { color: rgba(currentcolor, 0.5); }",
      message: messages.rejected("color", "rgba(currentcolor, 0.5)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 35,
      description: "currentcolor in Sass rgba()"
    },
    {
      code: "a { color: rgba(#fff); }",
      message: messages.rejected("color", "rgba(#fff)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 22,
      description: "Sass rgba() without alpha"
    },
    {
      code: "a { color: saturate(10%); }",
      message: messages.rejected("color", "saturate(10%)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 25,
      description: "CSS filter function as a color"
    },
    {
      code: "a { color: saturate(red 10%); }",
      message: messages.rejected("color", "saturate(red 10%)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 29,
      description: "Sass saturate() with a list as its first argument"
    },
    {
      code: "a { color: SATURATE(red, 10%); }",
      message: messages.rejected("color", "SATURATE(red, 10%)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 30,
      description: "uppercase saturate() is a CSS filter, not the Sass function"
    },
    {
      code: "a { color: RGBA(#fff, 0.5); }",
      message: messages.rejected("color", "RGBA(#fff, 0.5)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 27,
      description: "uppercase rgba() is not the Sass function"
    },
    {
      code: "a { width: invert(red); }",
      message: messages.rejected("width", "invert(red)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 23,
      description: "Sass invert() where a color is invalid"
    },
    {
      code: "a { color: opacity(red); }",
      message: messages.rejected("color", "opacity(red)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 24,
      description: "Sass opacity() returns a number"
    },
    {
      code: "a { width: rgba(black, 0.1); }",
      message: messages.rejected("width", "rgba(black, 0.1)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 28,
      description: "Sass rgba() where a color is invalid"
    },
    {
      code: "a { border: 1foo solid saturate(red, 10%); }",
      message: messages.rejected("border", "1foo"),
      line: 1,
      column: 13,
      endLine: 1,
      endColumn: 17,
      description: "an unknown value next to Sass saturate()"
    },
    {
      code: "a { color: saturate(red); }",
      message: messages.rejected("color", "saturate(red)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 25,
      description: "too few arguments in Sass saturate()"
    },
    {
      code: "a { color: saturate(red, 10%, 5); }",
      message: messages.rejected("color", "saturate(red, 10%, 5)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 33,
      description: "too many arguments in Sass saturate()"
    },
    {
      code: "a { color: grayscale(red, 10%); }",
      message: messages.rejected("color", "grayscale(red, 10%)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 31,
      description: "too many arguments in Sass grayscale()"
    },
    {
      code: '@property --foo { syntax: "<color>"; inherits: false; initial-value: red; } a { --foo: saturate(red, 10%); }',
      message: messages.rejected("--foo", "saturate(red, 10%)", "<color>"),
      line: 1,
      column: 88,
      endLine: 1,
      endColumn: 106,
      description: "Sass saturate() is not evaluated in a custom property"
    },
    {
      code: '@property --foo { syntax: "<color>"; inherits: false; initial-value: red; } a { --foo: rgba(red, 0.5); }',
      message: messages.rejected("--foo", "rgba(red, 0.5)", "<color>"),
      line: 1,
      column: 88,
      endLine: 1,
      endColumn: 102,
      description: "Sass rgba() is not evaluated in a custom property"
    },
    {
      code: "a { color: rgb(from red, r, g, b); }",
      message: messages.rejected("color", "rgb(from red, r, g, b)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 34,
      description: "legacy syntax does not support relative colors"
    },
    {
      code: "a { color: rgb(from red l c h); }",
      message: messages.rejected("color", "rgb(from red l c h)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 31,
      description: "component keywords are specific to each color function"
    },
    {
      code: "a { height: calc(2); }",
      message: messages.rejectedMath("height", "2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 19,
      description: "calc resulting in number where length is expected"
    },
    {
      code: "a { height: calc(2 + 2); }",
      message: messages.rejectedMath("height", "2 + 2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 23,
      description: "calc resulting in number where length is expected"
    },
    {
      code: "a { height: calc(2 * 2); }",
      message: messages.rejectedMath("height", "2 * 2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 23,
      description: "calc resulting in number where length is expected"
    },
    {
      code: "a { height: calc(2px + 2); }",
      message: messages.rejectedMath("height", "2px + 2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 25,
      description: "calc with incompatible types: dimension + number"
    },
    {
      code: "a { height: calc(2 + 2px); }",
      message: messages.rejectedMath("height", "2 + 2px"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 25,
      description: "calc with incompatible types: number + dimension"
    },
    {
      code: "a { height: calc(2px - 2); }",
      message: messages.rejectedMath("height", "2px - 2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 25,
      description: "calc with incompatible types: dimension - number"
    },
    {
      code: "a { height: calc(2% + 2); }",
      message: messages.rejectedMath("height", "2% + 2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 24,
      description: "calc with incompatible types: percentage + number"
    },
    {
      code: "a { height: calc(min(1px + 1, 2px)); }",
      message: messages.rejectedMath("height", "1px + 1"),
      line: 1,
      column: 22,
      endLine: 1,
      endColumn: 29,
      description: "calc with nested math function type mix"
    },
    {
      code: "a { height: min(calc(1px + 1), 2px); }",
      message: messages.rejectedMath("height", "1px + 1"),
      line: 1,
      column: 22,
      endLine: 1,
      endColumn: 29,
      description: "calc nested inside min function with type mix"
    },
    {
      code: "a { height: max(calc(10px + 1), 5px); }",
      message: messages.rejectedMath("height", "10px + 1"),
      line: 1,
      column: 22,
      endLine: 1,
      endColumn: 30,
      description: "max function with nested calc that has invalid type mix"
    },
    {
      code: "a { height: calc(max(10px, 5px) + 2 + 3px); }",
      message: messages.rejectedMath("height", "max(10px, 5px) + 2"),
      line: 1,
      column: 18,
      endLine: 1,
      endColumn: 36,
      description: "calc with nested function, number, and dimension operands"
    },
    {
      code: "a { height: min(1px + 2, 5px); }",
      message: messages.rejectedMath("height", "1px + 2"),
      line: 1,
      column: 17,
      endLine: 1,
      endColumn: 24,
      description: "min function with type mix in first argument"
    },
    {
      code: "a { height: clamp(1px, 2 + 3px, 10px); }",
      message: messages.rejectedMath("height", "2 + 3px"),
      line: 1,
      column: 24,
      endLine: 1,
      endColumn: 31,
      description: "clamp function with type mix"
    },
    {
      code: "a { width: calc(10% - 5); }",
      message: messages.rejectedMath("width", "10% - 5"),
      line: 1,
      column: 17,
      endLine: 1,
      endColumn: 24,
      description: "calc with percentage minus number"
    },
    {
      code: "a { background: url(foo.png) calc(10px + 1); }",
      message: messages.rejectedMath("background", "10px + 1"),
      line: 1,
      column: 35,
      endLine: 1,
      endColumn: 43,
      description: "value with non-math function before invalid calc"
    },
    {
      code: "a { background: image-set(calc(1px + 1) 1x) calc(2px + 3); }",
      message: messages.rejectedMath("background", "1px + 1"),
      line: 1,
      column: 32,
      endLine: 1,
      endColumn: 39,
      description: "nested calc inside non-math function found first"
    },
    {
      code: "a { background: image-set(calc(1px + 1) 1x); }",
      message: messages.rejectedMath("background", "1px + 1"),
      line: 1,
      column: 32,
      endLine: 1,
      endColumn: 39,
      description: "nested calc can be found"
    },
    {
      code: "a { width: linear-gradient(red, blue) calc(3 - 1px); }",
      message: messages.rejectedMath("width", "3 - 1px"),
      line: 1,
      column: 44,
      endLine: 1,
      endColumn: 51,
      description: "non-math function without nested math before invalid calc"
    },
    {
      code: "a { margin-inline: calc(3px - 1px) calc(3 - 1px); }",
      message: messages.rejectedMath("margin-inline", "3 - 1px"),
      line: 1,
      column: 41,
      endLine: 1,
      endColumn: 48,
      description: "multiple values in a declaration"
    },
    {
      code: "a { margin-inline: calc(3px - 1px) calc(3 - 1); }",
      message: messages.rejectedMath("margin-inline", "3 - 1"),
      line: 1,
      column: 41,
      endLine: 1,
      endColumn: 46,
      description: "multiple values in a declaration"
    },
    {
      code: "a { margin-inline: calc((3px + 2px) - (1)); }",
      message: messages.rejectedMath("margin-inline", "3px + 2px) - (1"),
      line: 1,
      column: 26,
      endLine: 1,
      endColumn: 41,
      description: "type mix between expressions wrapped in parenthesis"
    },
    /* Valid syntax in Sass, should not be rejected.
    {
      code: "a { filter: alpha(opacity=calc(20 + 10)); }",
      message: messages.rejectedParseError(
        "filter",
        "alpha(opacity=calc(20 + 10))"
      ),
      line: 1,
      column: 13,
      endLine: 1,
      endColumn: 41,
      description: "parse error after math expression"
    },
    */
    {
      code: `
      $var1: 1px;
      a {
        margin: 10px $ var1;
      }
    `,
      message: messages.rejectedParseError("margin", "10px $ var1")
    }
  ]
});

testRule({
  ruleName,
  config: [
    true,
    {
      ignoreProperties: {
        top: "/.+/",
        padding: ["auto"],
        "/.+/": /--foo/
      }
    }
  ],

  accept: [
    {
      code: "a { top: 0; }"
    },
    {
      code: "a { top: red; }"
    },
    {
      code: "a { padding: auto; }"
    },
    {
      code: "a { margin: 10px --foo; }"
    }
  ],

  reject: [
    {
      code: "a { color: 1; }",
      message: messages.rejected("color", "1"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 13
    },
    {
      code: "a { padding-left: auto; }",
      message: messages.rejected("padding-left", "auto"),
      line: 1,
      column: 19,
      endLine: 1,
      endColumn: 23
    },
    {
      code: "a { padding: 10px --bar; }",
      message: messages.rejected("padding", "--bar"),
      line: 1,
      column: 19,
      endLine: 1,
      endColumn: 24
    }
  ]
});

testRule({
  ruleName,
  config: [true, { propertiesSyntax: { size: "<length-percentage>" } }],

  accept: [
    {
      code: "a { size: 10px; }"
    }
  ],

  reject: [
    {
      code: "a { size: red; }",
      message: messages.rejected("size", "red"),
      line: 1,
      column: 11,
      endLine: 1,
      endColumn: 14
    }
  ]
});

testRule({
  ruleName,
  config: [
    true,
    {
      propertiesSyntax: { top: "| <--foo()>" },
      typesSyntax: { "--foo()": "--foo( <length-percentage> )" }
    }
  ],

  accept: [
    {
      code: "a { top: 10px; }"
    },
    {
      code: "a { top: --foo(5px); }"
    }
  ],

  reject: [
    {
      code: "a { top: --foo(red); }",
      description: "a function type declared in typesSyntax",
      message: messages.rejected("top", "--foo(red)"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 20
    },
    {
      code: "a { top: red; }",
      message: messages.rejected("top", "red"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 13
    }
  ]
});

testRule({
  ruleName,
  config: [
    true,
    { typesSyntax: { "rgba()": "rgba( <hex-color> , <percentage> )" } }
  ],

  accept: [
    {
      code: "a { color: rgba(#fff, 50%); }",
      description: "a Sass function overridden in typesSyntax"
    }
  ],

  reject: [
    {
      code: "a { color: rgba(red, 0.5); }",
      message: messages.rejected("color", "rgba(red, 0.5)"),
      line: 1,
      column: 12,
      endLine: 1,
      endColumn: 26,
      description: "typesSyntax wins over the Sass function"
    }
  ]
});

testRule({
  ruleName,
  config: [true, { typesSyntax: { foo: "<length" } }],

  accept: [
    {
      code: stripIndent`
				@property --foo {
					syntax: "<color>";
					inherits: false;
					initial-value: red;
				}
				a { --foo: 10px; }
			`,
      description:
        "registered syntaxes are not checked when a typesSyntax entry is unparseable"
    },
    {
      code: stripIndent`
				@property --foo {
					syntax: "<not-a-type>";
					inherits: false;
					initial-value: red;
				}
				a { --foo: red; }
			`,
      description:
        "an unknown type in a registered syntax doesn't throw when a typesSyntax entry is unparseable"
    }
  ]
});

testRule({
  ruleName,
  config: true,
  languageOptions: {
    syntax: {
      properties: { top: "| <foo>" },
      types: { foo: "red" }
    }
  },

  accept: [
    {
      code: "a { top: 10px; }"
    },
    {
      code: "a { top: red; }"
    }
  ],

  reject: [
    {
      code: "a { top: blue; }",
      message: messages.rejected("top", "blue"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 14
    }
  ]
});

testRule({
  ruleName,
  config: [true, { propertiesSyntax: { top: "| blue" } }],
  languageOptions: {
    syntax: {
      properties: { top: "| red" }
    }
  },

  accept: [
    {
      code: "a { top: blue; }"
    }
  ],

  reject: [
    {
      code: "a { top: red; }",
      message: messages.rejected("top", "red"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 13
    }
  ]
});

testRule({
  ruleName,
  config: true,
  customSyntax: "postcss-scss",

  accept: [
    {
      code: "a { $foo: bar; }"
    },
    {
      code: "a { top: #{foo}; }"
    },
    {
      // https://github.com/stylelint/stylelint/issues/7403
      code: stripIndent`
				a {
					top: #{
						foo
					};
				}
			`
    }
  ]
});

testRule({
  ruleName,
  config: true,
  languageOptions: {
    syntax: {
      properties: { top: "| <--foo()>" },
      types: { "--foo()": "--foo( <length-percentage> )" }
    }
  },

  accept: [
    {
      code: "a { top: 10px; }"
    },
    {
      code: "a { top: --foo(5px); }"
    }
  ],

  reject: [
    {
      code: "a { top: unknown; }",
      message: messages.rejected("top", "unknown"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 17
    }
  ]
});

testRule({
  ruleName,
  config: true,
  languageOptions: {
    syntax: {}
  },

  accept: [
    {
      code: "a { top: 0; }",
      description: "languageOptions with empty syntax object"
    }
  ],

  reject: [
    {
      code: "a { top: unknown; }",
      message: messages.rejected("top", "unknown"),
      line: 1,
      column: 10,
      endLine: 1,
      endColumn: 17,
      description:
        "languageOptions with empty syntax object - rejects unknown value"
    }
  ]
});

test("doesn't let an @function in one file turn off checks in another", async t => {
  const lint = code =>
    stylelint.lint({
      code,
      config: { plugins: [plugin], rules: { [ruleName]: true } }
    });

  await lint("@function rgb($a) { @return $a; }");

  const { results } = await lint("a { color: rgb(1); }");

  t.assert.strictEqual(results[0].warnings.length, 1);
});
