# dollar-variable-colon-newline-after

Require a newline after the colon in `$`-variable declarations.

```scss
$box-shadow:
  0 0 0 1px #5b9dd9,
  0 0 2px 1px rgba(30, 140, 190, 0.8);
        /* ↑ */
/**        ↑
 * The newline after this colon */
```

The [`fix` option](https://stylelint.io/user-guide/usage/options#fix) can automatically fix all of the problems reported by this rule.

## Options

`string`: `"always"|"always-multi-line"`

### `"always"`

A newline is required after the colon for all values except [those listed below](#exceptions).

The following patterns are considered warnings:

```scss
$var:100px;
```

```scss
a { $var:100px; }
```

```scss
$var: 100px;
```

The following patterns are *not* considered warnings:

```scss
$var:
  100px;
```

```scss
a {
  $var:
    100px;
}
```

### `"always-multi-line"`

A newline is required after the colon for *multi-line values* except [those listed below](#exceptions).

The following patterns are considered warnings:

```scss
$box-shadow: 0 0 0 1px #5b9dd9,
  0 0 2px 1px rgba(30, 140, 190, 0.8);
```

The following patterns are *not* considered warnings:

```scss
$box-shadow:
  0 0 0 1px #5b9dd9,
  0 0 2px 1px rgba(30, 140, 190, 0.8);
```

```scss
$box-shadow:
  0 0 0 1px #5b9dd9, 0 0 2px 1px rgba(30, 140, 190, 0.8);
// The VALUE is single-line, so a newline after the colon is ignored by this rule.
```

```scss
$var: 100px;
```

### Exceptions

Both options allow a multi-line value in parentheses, such as a map, to start on the same line as the colon, even with a trailing `!default`.
They also allow a single function call that spans multiple lines, optionally followed by `!default`, `!global`, or both.

```scss
$background: linear-gradient(
  #fff,
  #000
) !default;
```

## Optional secondary options

### `disableFix: true`

Disables autofixing for this rule.
