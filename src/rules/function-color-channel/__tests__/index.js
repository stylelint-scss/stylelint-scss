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
        @use 'sass:color';
        p {
          opacity: color.channel(hsl(80deg 30% 50%), "opacity");
        }
      `,
      description: "accepts the color.channel function"
    },
    {
      code: `
        p {
          color: scale-color(blue, $alpha: -40%);
        }
      `,
      description: "accepts the scale-color function"
    },
    {
      code: `
        p {
          filter: opacity(50%);
        }
      `,
      description: "ignores a color function inside the filter property"
    },
    {
      code: `
        p {
          filter: drop-shadow(0 0 5px black) opacity(50%);
        }
      `,
      description:
        "ignores a color function inside the filter property when multiple values are used"
    },
    {
      code: `
        @use 'sass:color';
        @function get-red($color) {
          @return "#{color.channel($color, "red")}";
        }
      `,
      description: "accepts the color.channel function in @return"
    },
    {
      code: `
        @function get-red($color) {
          @return "\\#{red($color)}";
        }
      `,
      description: "ignores an escaped interpolation in @return"
    },
    {
      code: `
        @function red($color) {
          @return $color;
        }
        @function get-red($color) {
          @return red($color);
        }
      `,
      description: "ignores a function defined with @function in the file"
    },
    {
      code: `
        @use 'sass:color';
        @function get-red($color) {
          @return (x:// color.red($color)
            1);
        }
      `,
      description: "ignores the color.red function in a comment in @return"
    }
  ],

  reject: [
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.alpha(#e1d7d2);
        }
      `,
      description: "does not accept the color.alpha function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 31
    },
    {
      code: `
        p {
          opacity: alpha(#e1d7d2);
        }
      `,
      description: "does not accept the alpha function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 25
    },
    {
      code: `
        p {
          opacity: opacity(#e1d7d2);
        }
      `,
      description: "does not accept the opacity function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 27
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.blackness(#e1d7d2);
        }
      `,
      description: "does not accept the color.blackness function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 35
    },
    {
      code: `
        p {
          opacity: blackness(#e1d7d2);
        }
      `,
      description: "does not accept the blackness function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 29
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.blue(#e1d7d2);
        }
      `,
      description: "does not accept the color.blue function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 30
    },
    {
      code: `
        p {
          opacity: blue(#e1d7d2);
        }
      `,
      description: "does not accept the blue function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 24
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.green(#e1d7d2);
        }
      `,
      description: "does not accept the color.green function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 31
    },
    {
      code: `
        p {
          opacity: green(#e1d7d2);
        }
      `,
      description: "does not accept the green function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 25
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.hue(#e1d7d2);
        }
      `,
      description: "does not accept the color.hue function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 29
    },
    {
      code: `
        p {
          opacity: hue(#e1d7d2);
        }
      `,
      description: "does not accept the hue function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 23
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.lightness(#e1d7d2);
        }
      `,
      description: "does not accept the color.lightness function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 35
    },
    {
      code: `
        p {
          opacity: lightness(#e1d7d2);
        }
      `,
      description: "does not accept the lightness function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 29
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.red(#e1d7d2);
        }
      `,
      description: "does not accept the color.red function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 29
    },
    {
      code: `
        p {
          opacity: red(#e1d7d2);
        }
      `,
      description: "does not accept the red function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 23
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.saturation(#e1d7d2);
        }
      `,
      description: "does not accept the color.saturation function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 36
    },
    {
      code: `
        p {
          opacity: saturation(#e1d7d2);
        }
      `,
      description: "does not accept the saturation function",
      message: messages.expected,
      line: 3,
      column: 20,
      endLine: 3,
      endColumn: 30
    },
    {
      code: `
        @use 'sass:color';
        p {
          opacity: color.whiteness(#e1d7d2);
        }
      `,
      description: "does not accept the color.whiteness function",
      message: messages.expected,
      line: 4,
      column: 20,
      endLine: 4,
      endColumn: 35
    },
    {
      code: `
        @use 'sass:color';
        @function get-alpha($color) {
          @return color.alpha($color);
        }
      `,
      description: "does not accept the color.alpha function in @return",
      message: messages.expected,
      line: 4,
      column: 19,
      endLine: 4,
      endColumn: 30
    },
    {
      code: `
        @use 'sass:color';
        @function color-to-rgb-string($hexColor) {
          @return "#{color.red($hexColor)}, #{color.green($hexColor)}, #{blue($hexColor)}";
        }
      `,
      description:
        "does not accept color functions in interpolation in @return",
      warnings: [
        {
          message: messages.expected,
          line: 4,
          column: 22,
          endLine: 4,
          endColumn: 31
        },
        {
          message: messages.expected,
          line: 4,
          column: 47,
          endLine: 4,
          endColumn: 58
        },
        {
          message: messages.expected,
          line: 4,
          column: 74,
          endLine: 4,
          endColumn: 78
        }
      ]
    },
    {
      code: `
        @function get-red($color) {
          @return "#{if(true, '}', red($color))}";
        }
      `,
      description:
        "does not accept the red function after a brace in a string in interpolation",
      message: messages.expected,
      line: 3,
      column: 36,
      endLine: 3,
      endColumn: 39
    },
    {
      code: `
        @function get-red($color) {
          @return 1 /* note */ + red($color);
        }
      `,
      description:
        "does not accept the red function after a comment in @return",
      message: messages.expected,
      line: 3,
      column: 34,
      endLine: 3,
      endColumn: 37
    },
    {
      code: `
        @use 'sass:color';
        @function get-red($color) {
          @return (url(//cdn.example.com/a.png), color.red($color));
        }
      `,
      description:
        "does not accept the color.red function after an unquoted url in @return",
      message: messages.expected,
      line: 4,
      column: 50,
      endLine: 4,
      endColumn: 59
    }
  ]
});
