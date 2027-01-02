import { test } from "node:test";

import * as scss from "postcss-scss";
import findCommentsInRaws from "../findCommentsInRaws.js";
import postcss from "postcss";

test("// is the first statement in the file", async t => {
  const result = await postcss().process("// comment", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "comment");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.strictEqual(comments[0].inlineBefore, false);
  t.assert.deepStrictEqual(comments[0].source, { start: 0, end: 9 });
});

test("// is the first statement in a string, w/o pre-whs", async t => {
  const result = await postcss().process(
    `a { width: 10; }
// comment`,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "comment");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.strictEqual(comments[0].inlineBefore, false);
  t.assert.deepStrictEqual(comments[0].source, { start: 17, end: 26 });
});

test("CSS-comment is the first statement (and the last one) in a file", async t => {
  const result = await postcss().process("/* comment1 */", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "comment1");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.strictEqual(comments[0].inlineBefore, false);
  t.assert.deepStrictEqual(comments[0].source, { start: 0, end: 13 });
});

test("CSS-comment is the first statement (and the last one) in a string", async t => {
  const result = await postcss().process(
    `
/* comment1 */
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "comment1");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.strictEqual(comments[0].inlineBefore, false);
  t.assert.deepStrictEqual(comments[0].source, { start: 1, end: 14 });
});

test("Various.", async t => {
  const result = await postcss().process(
    `
      /**! comment */
      a
      {}

      b // there's a trailing whitespace at the end
      {
        width: /* comment 3 */ 100px;
        background: url(http://lol);
        $var: "http://some-url";
        content: ' /* Haha, this
          comment is ignored! */
          // this one too
        ';
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 3);
  t.assert.strictEqual(comments[0].text, "comment");
  t.assert.strictEqual(comments[0].raws.startToken, "/**!");
  t.assert.strictEqual(comments[0].raws.endToken, "*/");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.deepStrictEqual(comments[0].source, { start: 7, end: 21 });
  t.assert.strictEqual(comments[1].type, "double-slash");
  t.assert.strictEqual(
    comments[1].text,
    "there's a trailing whitespace at the end"
  );
  t.assert.deepStrictEqual(comments[1].source, { start: 49, end: 91 });
  t.assert.strictEqual(comments[1].inlineAfter, true);
  t.assert.strictEqual(comments[2].inlineBefore, true);
  t.assert.strictEqual(comments[2].inlineAfter, true);
  // Here we take into account the fact that postcss-scss transforms
  // `// comment` -> `/* comment*/`, thus adding 2 symbols to the end
  t.assert.deepStrictEqual(comments[2].source, { start: 118, end: 132 });
});

test("//", async t => {
  const result = await postcss().process(
    `
      //
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.deepStrictEqual(comments[0].source, { start: 7, end: 8 });
});

test("// Inline comment, after {.", async t => {
  const result = await postcss().process(
    `
      a { // Inline comment, after {.
        width: 10px;
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "Inline comment, after {.");
  t.assert.strictEqual(comments[0].inlineAfter, true);
});

test("} // comment", async t => {
  const result = await postcss().process(
    `
      a {} // comment
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].inlineAfter, true);
});

test("Triple-slash comment", async t => {
  const result = await postcss().process("a {} /// comment", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].text, "comment");
  t.assert.strictEqual(comments[0].raws.startToken, "///");
  t.assert.strictEqual(comments[0].inlineAfter, true);
  t.assert.strictEqual(comments[0].raws.left, " ");
});

test("Some fancy comment", async t => {
  const result = await postcss().process(
    `
      /*!
       *  Font Awesome 4.6.3 by @davegandy - http://fontawesome.io - @fontawesome
       *  License - http://fontawesome.io/license (Font: SIL OFL 1.1, CSS: MIT License)
       */
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].raws.startToken, "/*!");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.strictEqual(
    comments[0].raws.left,
    `
       `
  );
  t.assert.deepStrictEqual(comments[0].source, { start: 7, end: 189 });
});

test("Another fancy comment", async t => {
  const result = await postcss().process(
    `
      /* Example with animate.css
      @import "animate.css/source/_base.css";
      "aaand if we try to close it here? */
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.strictEqual(comments[0].raws.startToken, "/*");
  t.assert.strictEqual(comments[0].inlineAfter, false);
  t.assert.strictEqual(comments[0].raws.left, " ");
  t.assert.strictEqual(
    comments[0].text,
    'Example with animate.css\n      @import "animate.css/source/_base.css";\n      "aaand if we try to close it here?'
  );
});

test("Comments inside comments", async t => {
  const result = await postcss().process(
    `
      /* Text.. /* is that a new comment? */
      // And /* this */ ?
      /* And // this? */
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 3);
  t.assert.strictEqual(comments[0].text, "Text.. /* is that a new comment?");
  t.assert.deepStrictEqual(comments[0].source, { start: 7, end: 44 });
  t.assert.strictEqual(comments[1].text, "And /* this */ ?");
  t.assert.deepStrictEqual(comments[1].source, { start: 52, end: 70 });
  t.assert.strictEqual(comments[2].text, "And // this?");
  t.assert.deepStrictEqual(comments[2].source, { start: 80, end: 97 });
});

test("No comments, but parsing a selector with ().", async t => {
  const result = await postcss().process(
    `
      .dropdown-menu:not(.level-0) {
        margin: 0;

        a {
          white-space: normal;
        }
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 0);
});

test("Double backslash inside a string (issue #294)", async t => {
  const result = await postcss().process(
    `
      $breadcrumbs-item-separator-item-rtl: '\\\\';
      $button-background: background('');
    `,
    { syntax: scss, from: undefined, parser: scss }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 0);
});

test("//-comment, Unix newlines", async t => {
  const result = await postcss().process("\n   // comment \n", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.deepStrictEqual(comments[0].source, { start: 4, end: 14 });
});

test("CSS comment, Unix newlines", async t => {
  const result = await postcss().process("\n   /* part 1 \n part 2*/ \n", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.deepStrictEqual(comments[0].source, { start: 4, end: 23 });
});

test("//-comment, Windows-newline", async t => {
  const result = await postcss().process("\r\n   // comment \r\n", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.deepStrictEqual(comments[0].source, { start: 5, end: 15 });
});

test("CSS comment, Windows newlines", async t => {
  const result = await postcss().process(
    "\r\n   /* part 1 \r\n part 2*/ \r\n",
    {
      syntax: scss,
      from: undefined,
      parser: scss
    }
  );
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 1);
  t.assert.deepStrictEqual(comments[0].source, { start: 5, end: 25 });
});

test("No comments; testing a dangerous case in function detection [`@media( ... )`]", async t => {
  const result = await postcss().process("@media(min-width: 480px) { }", {
    syntax: scss,
    from: undefined,
    parser: scss
  });
  const css = result.root.source.input.css;
  const comments = findCommentsInRaws(css);

  t.assert.strictEqual(comments.length, 0);
});
