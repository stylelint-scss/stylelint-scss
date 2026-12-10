# at-mixin-named-arguments

Require named parameters in at-mixin call rule.

```scss
@include animation($duration: 250ms) {
//                 ↑
// Require or disallow this
```

## Options

`string`: `"always"|"never"`

### `always`

The following patterns are considered warnings:

```scss
.foo {
  @include animation(250ms, 100ms, infinite);
} 
```

```scss
.foo {
  @include animation(250ms);
} 
```

```scss
.foo {
  @include reset($value: 20, 'bar', $color: #FFF);
}
```

The following patterns are *not* considered warnings:

```scss
.foo {
  @include animation($duration: 250ms);
}
```

```scss
.foo {
  @include animation($duration: 250ms, $delay: 100ms, $direction: infinite);
}
```

### `never`

The following patterns are considered warnings:

```scss
.foo {
  @include reset($value: 20);
}
```

```scss
.foo {
  @include animation($duration: 250ms, $delay: 100ms, $direction: infinite);
}
```

```scss
.foo {
  @include reset($value: 20, 'bar', $color: #FFF);
}
```

The following patterns are *not* considered warnings:

```scss
.foo {
  @include animation(250ms, 100ms, infinite);
} 
```

## Optional secondary options

### `"ignore": ["single-argument"]`

Given:
```json
{ "ignore": ["single-argument"] }
```

The following patterns are *not* considered warnings:

```scss
.foo {
  @include animation($duration: 250ms);
}
```

```scss
.foo {
  @include reset(20);
}
```

### `ignoreMixins: ["/regex/", /regex/, "string"]`

Ignore specified mixins. Accepts exact strings, `"/regex/"` strings (supporting no flags or only the `i` flag), and `RegExp` objects (for other flags). Namespaced calls like `ns.foo` are matched by their full name (`ns.foo`).

Given:

```js
["always", { ignoreMixins: ["/^my-/i", "custom", "ns.foo"] }];
```

The following patterns are *not* considered warnings:

```scss
.foo {
  @include custom(20, 30);
}
```

```scss
.foo {
  @include my-mixin(20, 30);
}
```

```scss
.foo {
  @include MY-MIXIN(20, 30);
}
```

```scss
.foo {
  @include ns.foo(20, 30);
}
```
