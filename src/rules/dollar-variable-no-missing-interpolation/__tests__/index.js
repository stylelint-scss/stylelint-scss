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
      $var: "my-anim";

      .class {
        animation-name: #{$var};
      }
    `,
      description:
        "when variable is a string and it is interpolated in animation-name property"
    },
    {
      code: `
      $var: "my-anim";

      @keyframes #{$var} {}
    `,
      description:
        "when variable is a string and it is interpolated in @keyframes"
    },
    {
      code: `
      $var: my-anim;

      .class {
        animation-name: $var;
      }
    `,
      description:
        "when variable is not a string and it is used in animation-name property"
    },
    {
      code: `
      $var: my-anim;

      .class {
        animation-name: #{$var};
      }
    `,
      description:
        "when variable is not a string and it is interpolated in animation-name property"
    },
    {
      code: `
      $var: my-counter;

      body {
        counter-reset: $var;
      }
    `,
      description:
        "when variable is not a string and it is interpolated in counter-reset property"
    },
    {
      code: `
      $var: my-anim;

      @keyframes #{$var} {}
    `,
      description:
        "when variable is not a string and it is interpolated in @keyframes"
    },
    {
      code: `
      $var: circled-digits;

      @counter-style #{$var} {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      description:
        "when variable is a not string and it is interpolated in @counter-style"
    },
    {
      code: `
      $var: my-anim;

      @supports (animation-name: #{$var}) {
        @keyframes {}
      }
    `,
      description:
        "when variable is not a string and it is interpolated in @supports"
    },
    {
      code: `
      $var: "my-anim";

      @supports (animation-name: #{$var}) {
        @keyframes {}
      }
    `,
      description:
        "when variable is a string and it is interpolated in @supports"
    },
    {
      code: `
      $var: my-anim;

      @supports (animation-name: $var) {
        @keyframes {}
      }
    `,
      description: "when variable is not a string and it is used in @supports"
    },
    {
      code: `
      $var: "my-var";
      $foo: "$var";

      div {
        $bar: "$var";
      }
    `,
      description:
        "when variable is a string and the same name is used inside another string"
    },
    {
      code: `
      $var: "my-var";
      div {
        content: $var;
      }
    `,
      description:
        "when variable is a string and it is used with content property"
    },
    {
      code: `
      $my-var-foo: "my-var";
      div {
        content: $my-var-foo;
      }
    `,
      description:
        "when variable name has dashes and it is used with content property"
    },
    {
      code: `
      @mixin test() {
        $var: "my-anim";

        @keyframes #{$var} {}
      }
    `,
      description:
        "when variable is a string and it is interpolated in @keyframes inside a mixin"
    },
    {
      code: `
      $var-with-dash: "my-anim";

      @keyframes #{$var-with-dash} {}
    `,
      description: "when variable with hyphen is properly interpolated"
    },
    {
      code: `
      $var_with_underscore: "my-anim";

      @keyframes #{$var_with_underscore} {}
    `,
      description: "when variable with underscore is properly interpolated"
    },
    {
      code: `
      $color: "red";

      .class {
        --custom-color: #{$color};
      }
    `,
      description: "when variable is interpolated in CSS custom property"
    },
    {
      code: `
      $size: 10px;

      .class {
        --custom-size: #{$size};
      }
    `,
      description:
        "when non-string variable is interpolated in CSS custom property"
    },
    {
      code: `
      $foo: 5;

      a {
        --scale: #{calculate-scale($foo)};
      }
    `,
      description: "when variable is already inside interpolation"
    },
    {
      code: `
      @use 'variables';

      a {
        --foo: #{variables.$someVariable};
      }
      `,
      description:
        "when namespaced variable is interpolated in CSS custom property"
    },
    {
      code: `
      @use "variables" as ns;

      $a: primary;

      a {
        --x: var(--c-#{$a}-#{ns.$b});
        --y: var(--c-#{ns.$b});
      }
      `,
      description:
        "when namespaced variable is interpolated inside a custom property name (issue #1403)"
    },
    {
      code: `
      @use 'svg';

      $external-link-icon: "<svg></svg>";

      :root {
        --external-link-icon: #{svg.encode-svg($external-link-icon)};
      }
      `,
      description:
        "when Sass function call is interpolated in CSS custom property"
    },
    {
      code: `
      @use 'sass:map';
      @use 'sass:meta';

      $theme: (font: serif);

      :root {
        --font: #{meta.inspect(map.get($theme, font))};
      }
      `,
      description:
        "when nested Sass function call is interpolated in CSS custom property"
    },
    {
      code: `
      $size: 10px;

      :root {
        --custom-size: calc(#{$size} * 2);
      }
      `,
      description:
        "when variable inside native CSS function is interpolated in CSS custom property"
    }
  ],

  reject: [
    {
      code: `
      .class {
        $var: "my-anim";
        animation-name: $var;
      }
    `,
      line: 4,
      column: 25,
      endLine: 4,
      endColumn: 29,
      message: messages.rejected("animation-name", "$var"),
      description:
        "when variable is a string and it is not interpolated in animation-name property"
    },
    {
      code: `
      $var: "my-anim";

      .class {
        animation-name: $var;
      }
    `,
      line: 5,
      column: 25,
      endLine: 5,
      endColumn: 29,
      message: messages.rejected("animation-name", "$var"),
      description:
        "when variable is a string and it is not interpolated in animation-name property"
    },
    {
      code: `
      $var: "my-counter";

      body {
        counter-reset: $var;
      }
    `,
      line: 5,
      endLine: 5,
      column: 24,
      endColumn: 28,
      message: messages.rejected("counter-reset", "$var"),
      description:
        "when variable is a string and it is not interpolated in counter-reset"
    },
    {
      code: `
      $var: my-anim;

      @keyframes $var {}
    `,
      line: 4,
      column: 18,
      endLine: 4,
      endColumn: 22,
      message: messages.rejected("@keyframes", "$var"),
      description: "when variable is not a string and it is used in @keyframes"
    },
    {
      code: `
      $var: "my-anim";

      @keyframes $var {}
    `,
      line: 4,
      endLine: 4,
      column: 18,
      endColumn: 22,
      message: messages.rejected("@keyframes", "$var"),
      description:
        "when variable is a string and it is not interpolated in @keyframes"
    },
    {
      code: `
      $var: 'my-anim';

      @keyframes $var {}
    `,
      line: 4,
      endLine: 4,
      column: 18,
      endColumn: 22,
      message: messages.rejected("@keyframes", "$var"),
      description:
        "when variable is a string and it is not interpolated in @keyframes"
    },
    {
      code: `
      $var: "circled-digits";

      @counter-style $var {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      line: 4,
      column: 22,
      endLine: 4,
      endColumn: 26,
      message: messages.rejected("@counter-style", "$var"),
      description: "when variable is a string and it is used in @counter-style"
    },
    {
      code: `
      $var: circled-digits;

      @counter-style $var {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      line: 4,
      endLine: 4,
      column: 22,
      endColumn: 26,
      message: messages.rejected("@counter-style", "$var"),
      description:
        "when variable is not a string and it is used in @counter-style"
    },
    {
      code: `
      $var: "my-anim";

      @supports (animation-name: $var) {
        @keyframes {}
      }
    `,
      line: 4,
      column: 34,
      endLine: 4,
      endColumn: 38,
      message: messages.rejected("@supports", "$var"),
      description: "when variable is a string and it is used in @supports"
    },
    {
      code: `
      $var: "my-anim";

      @supports ( animation-name : $var ) {
        @keyframes {}
      }
    `,
      line: 4,
      endLine: 4,
      column: 36,
      endColumn: 40,
      message: messages.rejected("@supports", "$var"),
      description:
        "when variable is a string and it is used in @supports and there is whitespace"
    },
    {
      code: `
      @mixin test() {
        $var: "my-anim";

        @keyframes $var {}
      }
    `,
      line: 5,
      endLine: 5,
      column: 20,
      endColumn: 24,
      message: messages.rejected("@keyframes", "$var"),
      description:
        "when variable is a string and it is not interpolated in @keyframes inside a mixin"
    },
    {
      code: `
      $color: "red";

      .class {
        --custom-color: $color;
      }
    `,
      line: 5,
      endLine: 5,
      column: 25,
      endColumn: 31,
      message: messages.rejected("--custom-color", "$color"),
      description:
        "when variable is used in CSS custom property without interpolation"
    },
    {
      code: `
      $size: 10px;

      .class {
        --custom-size: $size;
      }
    `,
      line: 5,
      endLine: 5,
      column: 24,
      endColumn: 29,
      message: messages.rejected("--custom-size", "$size"),
      description:
        "when non-string variable is used in CSS custom property without interpolation"
    },
    {
      code: `
      @use 'variables';

      a {
        --foo: variables.$someVariable;
      }  
      `,
      line: 5,
      endLine: 5,
      colum: 15,
      endColumn: 39,
      message: messages.rejected("--foo", "variables.$someVariable"),
      description:
        "when namespaced variable is used in CSS custom property without interpolation"
    },
    {
      code: `
      @use "../utilities/" as ns;

      a {
        --foo: ns.$b;
      }
      `,
      line: 5,
      column: 16,
      endLine: 5,
      endColumn: 21,
      message: messages.rejected("--foo", "ns.$b"),
      description: "when the @use path ends with a slash"
    },
    {
      code: `
      @use "config" as *;

      $gap: 8px;

      :root {
        --a: calc($gap * 2);
        --b: calc($radius * 2);
      }
    `,
      warnings: [
        {
          message: messages.rejected("--a", "$gap"),
          line: 7,
          column: 19,
          endLine: 7,
          endColumn: 23
        },
        {
          message: messages.rejected("--b", "$radius"),
          line: 8,
          column: 19,
          endLine: 8,
          endColumn: 26
        }
      ],
      description:
        "when local and undeclared/imported vars inside calc in CSS custom properties (issue #1361)"
    },
    {
      code: `
      @use "config" as *;

      :root {
        --b: calc($radius * 2);
      }
    `,
      line: 5,
      column: 19,
      endLine: 5,
      endColumn: 26,
      message: messages.rejected("--b", "$radius"),
      description:
        "when @use-only stylesheet uses imported var inside calc in CSS custom property (no same-file allVars)"
    }
  ]
});

testRule({
  ruleName,
  config: [true],
  customSyntax: "postcss-scss",
  fix: true,

  accept: [
    {
      code: `
      $var: "my-anim";

      .class {
        animation-name: #{$var};
      }
    `,
      description: "when variable is already interpolated (no fix needed)"
    },
    {
      code: `
      $var: my-anim;

      @keyframes #{$var} {}
    `,
      description:
        "when at-rule variable is already interpolated (no fix needed)"
    }
  ],

  reject: [
    {
      code: `
      @use "variables" as ns;

      $a: primary;

      a {
        --x: var(--c-#{$a}-ns.$b);
      }
    `,
      fixed: `
      @use "variables" as ns;

      $a: primary;

      a {
        --x: var(--c-#{$a}-#{ns.$b});
      }
    `,
      line: 7,
      column: 28,
      endLine: 7,
      endColumn: 33,
      message: messages.rejected("--x", "ns.$b"),
      description:
        "should fix only the bare variable next to an interpolated one in a custom property name"
    },
    {
      code: `
      @use "design-tokens";

      a {
        --x: var(--c-design-tokens.$b);
      }
    `,
      fixed: `
      @use "design-tokens";

      a {
        --x: var(--c-#{design-tokens.$b});
      }
    `,
      message: messages.rejected("--x", "design-tokens.$b"),
      description:
        "should fix a hyphenated namespace inside a custom property name"
    },
    {
      code: `
      @use "variables" as ns;

      $a: primary;

      a {
        --x: #{$a}-ns.$b;
      }
    `,
      fixed: `
      @use "variables" as ns;

      $a: primary;

      a {
        --x: #{$a}-#{ns.$b};
      }
    `,
      message: messages.rejected("--x", "ns.$b"),
      description:
        "should fix a variable after a leading interpolation in a custom property"
    },
    {
      code: `
      .class {
        $var: "my-anim";
        animation-name: $var;
      }
    `,
      fixed: `
      .class {
        $var: "my-anim";
        animation-name: #{$var};
      }
    `,
      message: messages.rejected("animation-name", "$var"),
      description: "should fix string variable in animation-name property"
    },
    {
      code: `
      $var: "my-anim";

      .class {
        animation-name: $var;
      }
    `,
      fixed: `
      $var: "my-anim";

      .class {
        animation-name: #{$var};
      }
    `,
      message: messages.rejected("animation-name", "$var"),
      description: "should fix string variable in animation-name property"
    },
    {
      code: `
      $var: "my-counter";

      body {
        counter-reset: $var;
      }
    `,
      fixed: `
      $var: "my-counter";

      body {
        counter-reset: #{$var};
      }
    `,
      message: messages.rejected("counter-reset", "$var"),
      description: "should fix string variable in counter-reset"
    },
    {
      code: `
      $var: my-anim;

      @keyframes $var {}
    `,
      fixed: `
      $var: my-anim;

      @keyframes #{$var} {}
    `,
      message: messages.rejected("@keyframes", "$var"),
      description: "should fix variable in @keyframes"
    },
    {
      code: `
      $var: "my-anim";

      @keyframes $var {}
    `,
      fixed: `
      $var: "my-anim";

      @keyframes #{$var} {}
    `,
      message: messages.rejected("@keyframes", "$var"),
      description: "should fix string variable in @keyframes"
    },
    {
      code: `
      $var: "circled-digits";

      @counter-style $var {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      fixed: `
      $var: "circled-digits";

      @counter-style #{$var} {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      message: messages.rejected("@counter-style", "$var"),
      description: "should fix string variable in @counter-style"
    },
    {
      code: `
      $var: circled-digits;

      @counter-style $var {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      fixed: `
      $var: circled-digits;

      @counter-style #{$var} {
        system: fixed;
        symbols: ➀ ➁ ➂;
        suffix: ' ';
        speak-as: numbers;
      }
    `,
      message: messages.rejected("@counter-style", "$var"),
      description: "should fix non-string variable in @counter-style"
    },
    {
      code: `
      $var: "my-anim";

      @supports (animation-name: $var) {
        @keyframes {}
      }
    `,
      fixed: `
      $var: "my-anim";

      @supports (animation-name: #{$var}) {
        @keyframes {}
      }
    `,
      message: messages.rejected("@supports", "$var"),
      description: "should fix string variable in @supports"
    },
    {
      code: `
      $var: "my-anim";

      @supports ( animation-name : $var ) {
        @keyframes {}
      }
    `,
      fixed: `
      $var: "my-anim";

      @supports ( animation-name : #{$var} ) {
        @keyframes {}
      }
    `,
      message: messages.rejected("@supports", "$var"),
      description: "should fix string variable in @supports with whitespace"
    },
    {
      code: `
      @mixin test() {
        $var: "my-anim";

        @keyframes $var {}
      }
    `,
      fixed: `
      @mixin test() {
        $var: "my-anim";

        @keyframes #{$var} {}
      }
    `,
      message: messages.rejected("@keyframes", "$var"),
      description: "should fix string variable in @keyframes inside a mixin"
    },
    {
      code: `
      $var1: "anim1";
      $var2: "anim2";

      .class {
        animation: $var1 5s, $var2 3s;
      }
    `,
      fixed: `
      $var1: "anim1";
      $var2: "anim2";

      .class {
        animation: #{$var1} 5s, #{$var2} 3s;
      }
    `,
      message: messages.rejected("animation", "$var1"),
      description: "should fix multiple variables in animation property"
    },
    {
      code: `
      $var-with-dash: "my-anim";

      @keyframes $var-with-dash {}
    `,
      fixed: `
      $var-with-dash: "my-anim";

      @keyframes #{$var-with-dash} {}
    `,
      message: messages.rejected("@keyframes", "$var-with-dash"),
      description: "should fix variable with hyphen in @keyframes"
    },
    {
      code: `
      $var_with_underscore: "my-anim";

      @keyframes $var_with_underscore {}
    `,
      fixed: `
      $var_with_underscore: "my-anim";

      @keyframes #{$var_with_underscore} {}
    `,
      message: messages.rejected("@keyframes", "$var_with_underscore"),
      description: "should fix variable with underscore in @keyframes"
    },
    {
      code: `
      $color: "red";

      .class {
        --custom-color: $color;
      }
    `,
      fixed: `
      $color: "red";

      .class {
        --custom-color: #{$color};
      }
    `,
      message: messages.rejected("--custom-color", "$color"),
      description: "should fix string variable in CSS custom property"
    },
    {
      code: `
      $size: 10px;

      .class {
        --custom-size: $size;
      }
    `,
      fixed: `
      $size: 10px;

      .class {
        --custom-size: #{$size};
      }
    `,
      message: messages.rejected("--custom-size", "$size"),
      description: "should fix non-string variable in CSS custom property"
    },
    {
      code: `
      @use 'variables';

      a {
        --foo: variables.$someVariable;
      }
      `,
      fixed: `
      @use 'variables';

      a {
        --foo: #{variables.$someVariable};
      }
      `,
      message: messages.rejected("--foo", "variables.$someVariable"),
      description: "should fix namespaced variable in CSS custom property"
    },
    {
      code: `
      @use 'svg';

      $external-link-icon: "<svg></svg>";

      :root {
        --external-link-icon: svg.encode-svg($external-link-icon);
      }
      `,
      fixed: `
      @use 'svg';

      $external-link-icon: "<svg></svg>";

      :root {
        --external-link-icon: #{svg.encode-svg($external-link-icon)};
      }
      `,
      message: messages.rejected("--external-link-icon", "$external-link-icon"),
      description:
        "should fix Sass function calls in CSS custom properties by interpolating the function"
    },
    {
      code: `
      @use 'sass:map';
      @use 'sass:meta';

      $theme: (font: serif);

      :root {
        --font: meta.inspect(map.get($theme, font));
      }
      `,
      fixed: `
      @use 'sass:map';
      @use 'sass:meta';

      $theme: (font: serif);

      :root {
        --font: #{meta.inspect(map.get($theme, font))};
      }
      `,
      message: messages.rejected("--font", "$theme"),
      description:
        "should fix nested Sass function calls in CSS custom properties by interpolating the outer function"
    },
    {
      code: `
      $size: 10px;

      :root {
        --custom-size: calc($size * 2);
      }
      `,
      fixed: `
      $size: 10px;

      :root {
        --custom-size: calc(#{$size} * 2);
      }
      `,
      message: messages.rejected("--custom-size", "$size"),
      description:
        "should fix variables inside native CSS functions in CSS custom properties"
    },
    {
      code: `
      $primary: "blue";
      $secondary: "green";

      .class {
        --color-primary: $primary;
        --color-secondary: $secondary;
      }
    `,
      fixed: `
      $primary: "blue";
      $secondary: "green";

      .class {
        --color-primary: #{$primary};
        --color-secondary: #{$secondary};
      }
    `,
      warnings: [
        {
          message: messages.rejected("--color-primary", "$primary"),
          line: 6,
          column: 26,
          endLine: 6,
          endColumn: 34
        },
        {
          message: messages.rejected("--color-secondary", "$secondary"),
          line: 7,
          column: 28,
          endLine: 7,
          endColumn: 38
        }
      ],
      description: "should fix multiple variables in CSS custom properties"
    }
  ]
});
