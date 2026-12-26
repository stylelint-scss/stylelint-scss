import testRule from "../../../testUtils/testRule.js";

import rule from "../index.js";

const { ruleName, messages } = rule;

testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",

  accept: [
    {
      code: "a { color: hwb(240 100% 50%); }",
      description: "Normal CSS function"
    },
    {
      code: "a { color: hsl(240 100% 50%); }",
      description: "Function both in CSS and SCSS"
    },
    {
      code: "a { color: if(true, green, red); }",
      description: "SCSS function"
    },
    {
      code: "a { color: adjust-color(#6b717f, $red: 15); }"
    },
    {
      code: "a { color: color.adjust(#6b717f, $red: 15); }"
    },
    {
      code: `
      @use 'mymodule';

      .foobar {
        property: mymodule.myfunction();
      }
      `,
      description: "@use namespaced function. issue #760"
    },
    {
      code: `
      @use "mymodule";

      .foobar {
        property: mymodule.myfunction();
      }
      `,
      description: "@use namespaced function. issue #760"
    },
    {
      code: `
      @use "src/mymodule";

      .foobar {
        property: mymodule.myfunction();
      }
      `,
      description:
        "@use namespaced function (By default, the namespace is just the last component of the module's URL.) issue #760"
    },
    {
      code: `
      @use "src/mymodule" as m;

      .foobar {
        property: m.myfunction();
      }
      `,
      description: "@use namespaced function, 'as' keyword. issue #760"
    },
    {
      code: `
      @use 'library' with (
        $black: #222,
        $border-radius: 0.1rem
      );

      .foobar {
        property: library.fn();
      }
      `,
      description: "@use namespaced function, 'with' keyword. issue #760"
    },
    {
      code: `
      @use 'sass:math';

      $half: math.percentage(1/2);
      `,
      description: "@use built-in function."
    },
    {
      code: `
      @use 'sass:map';
      @use 'sass:string';

      $map-get: map.get(('key': 'value'), 'key');
      $str-index: string.index('string', 'i');
      `,
      description: "@use built-in function."
    },
    {
      code: `
      --background-mark-yellow: #{color.adjust(
        $mdn-color-light-theme-yellow-30,
        $alpha: -0.6
      )};
      `,
      description: "built-in function inside interpolation, issue #817"
    },
    {
      code: `
      $test-sass-variable: 5rem;

      .test-rule {
        width: calc(100% - #{$test-sass-variable});
        max-width: calc(100% - 5rem);
      }
      `,
      description: "interpolation inside calc() function, issue #975"
    },
    {
      code: "a { animation-name: if(sass($edge == start): show; else: hide); }",
      description: "sass() condition in the CSS-style if() syntax"
    },
    {
      code: "a { width: if(not sass($a) and sass(map.has-key($m, k)): 1px); }",
      description: "several sass() conditions in one if() condition"
    },
    {
      code: "a { width: if(not (sass($a)): 1px; sass($b): if(sass($c): 2px; else: 3px)); }",
      description: "sass() conditions in parentheses and in a nested if()"
    },
    {
      code: "$value: if(sass($condition): 10px; else: 15px);",
      description: "sass() condition in a variable declaration"
    },
    {
      code: `
      @function get-color() {
        @return #333ccc;
      }

      .element {
        color: get-color();
      }
      `,
      description:
        "function defined with @function in the same file, issue #1177"
    },
    {
      code: `
      .element {
        padding: double($base) half($base, $round: true);
      }

      @function double($value) {
        @return $value * 2;
      }

      @function half ($value, $round: false) {
        @return $value / 2;
      }
      `,
      description:
        "functions with arguments defined later in the same file, issue #1177"
    },
    {
      code: `
      @function get_color() {
        @return #333ccc;
      }

      .element {
        color: get-color();
        background: #{get_color()};
      }
      `,
      description:
        "local function called with hyphens and underscores swapped, issue #1177"
    }
  ],

  reject: [
    {
      code: "a { color: unknown(1); }",
      message: messages.rejected("unknown"),
      line: 1,
      column: 12
    },
    {
      code: `
      @function get-color() {
        @return #333ccc;
      }

      .element {
        color: get-colour();
      }
      `,
      message: messages.rejected("get-colour"),
      line: 7,
      column: 16,
      description: "unknown function in a file that defines other functions"
    },
    {
      code: "a { color: color.unknown(#6b717f, $red: 15); }",
      message: messages.rejected("color.unknown"),
      line: 1,
      column: 12
    },
    {
      code: `
      @use 'mymodule';

      .foobar {
        property: othermodule.myfunction();
      }
      `,
      message: messages.rejected("othermodule.myfunction"),
      line: 5,
      column: 19,
      description: "non-matching @use namespace"
    },
    {
      code: `
      @use "mymodule" as m;

      .foobar {
        property: c.myfunction();
      }
      `,
      message: messages.rejected("c.myfunction"),
      line: 5,
      column: 19,
      description: "non-matching @use namespace, 'as' keyword"
    },
    {
      code: `
      @use 'something' as *

      .class {
        color: myFn();
      }
      `,
      message: messages.rejected("myFn"),
      line: 5,
      column: 16,
      description: "@use without a namespace"
    },
    {
      code: "a { width: sass($a); }",
      message: messages.rejected("sass"),
      line: 1,
      column: 12,
      description: "sass() outside of an if() condition"
    },
    {
      code: "a { color: rgb(sass($a), 0, 0); }",
      message: messages.rejected("sass"),
      line: 1,
      column: 16,
      description: "sass() inside a function other than if()"
    }
    /* TODO: find a way to make this test fail
    {
      code: `
      --background-mark-yellow: #{some-fn(
        $mdn-color-light-theme-yellow-30,
        $alpha: -0.6
      )};
      `,
      description: "unknown function inside interpolation, issue #817",
      message: messages.rejected("some-fn"),
      line: 2,
      column: 35
    }
    */
  ]
});

testRule({
  ruleName,
  config: [true, { ignoreFunctions: ["/^my-/i", /foo$/, "bar"] }],
  customSyntax: "postcss-scss",

  accept: [
    {
      code: "a { color: my-func(1); }"
    },
    {
      code: "a { color: MY-FUNC(1); }"
    },
    {
      code: "a { color: func-foo(1); }"
    },
    {
      code: "a { color: bar(1); }"
    },
    {
      code: `
      --background-mark-yellow: #{bar(
        $mdn-color-light-theme-yellow-30,
        $alpha: -0.6
      )};
      `,
      description: "ignored function inside interpolation, issue #817"
    }
  ],

  reject: [
    {
      code: "a { color: my(1); }",
      message: messages.rejected("my"),
      line: 1,
      column: 12
    },
    {
      code: "a { color: foo-func(1); }",
      message: messages.rejected("foo-func"),
      line: 1,
      column: 12
    },
    {
      code: "a { color: barrr(1); }",
      message: messages.rejected("barrr"),
      line: 1,
      column: 12
    }
  ]
});
