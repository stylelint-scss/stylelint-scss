import { test } from "node:test";

import * as scss from "postcss-scss";
import isInlineComment from "../isInlineComment.js";
import postcss from "postcss";

test("Single-line comment, after ruleset.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a {} // comment
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), true);
  });
});

test("CSS comment, after ruleset.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a {} /* comment */
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), true);
  });
});

test("Single-line comment, after a decl.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a {
        width: 10px; // hmm
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), true);
  });
});

test("CSS comment, before a decl.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a {
        /* CSS comment, before a decl */ width: 10px;
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), true);
  });
});

test("Inline comment, after a {.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a { // Inline comment, after a {.
        width: 10px;
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), true);
  });
});

test("Inline comment, after a selector (in a list). IGNORED.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a, // comment
      b {
        width: 10px;
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  let res = null;

  result.root.walkComments(comment => {
    res = isInlineComment(comment);
  });
  t.assert.strictEqual(res, null);
});

test("Inline comment, after a selector, comment prior. IGNORED.", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a,
      b {
        width: /* comment inside decl */ 10px;
      }
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  let res = null;

  result.root.walkComments(comment => {
    res = isInlineComment(comment);
  });
  t.assert.strictEqual(res, null);
});

test("Multi-line comment, after a ruleset (new line).", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a {}
      /* comment */
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), false);
  });
});

test("Single-line comment, after a ruleset (new line).", async t => {
  t.plan(1);

  const result = await postcss().process(
    `
      a {}
      // comment
    `,
    { syntax: scss, from: undefined, parser: scss }
  );

  result.root.walkComments(comment => {
    t.assert.strictEqual(isInlineComment(comment), false);
  });
});
