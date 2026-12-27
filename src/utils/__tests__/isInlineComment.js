import { test } from "node:test";

import * as scss from "postcss-scss";
import isInlineComment from "../isInlineComment.js";
import postcss from "postcss";

test("Single-line comment, after ruleset.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a {} // comment
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), true);
      });
    });
});

test("CSS comment, after ruleset.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a {} /* comment */
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), true);
      });
    });
});

test("Single-line comment, after a decl.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a {
        width: 10px; // hmm
      }
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), true);
      });
    });
});

test("CSS comment, before a decl.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a {
        /* CSS comment, before a decl */ width: 10px;
      }
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), true);
      });
    });
});

test("Inline comment, after a {.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a { // Inline comment, after a {.
        width: 10px;
      }
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), true);
      });
    });
});

test("Inline comment, after a selector (in a list). IGNORED.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a, // comment
      b {
        width: 10px;
      }
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      let res = null;

      result.root.walkComments(comment => {
        res = isInlineComment(comment);
      });
      t.assert.strictEqual(res, null);
    });
});

test("Inline comment, after a selector, comment prior. IGNORED.", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a,
      b {
        width: /* comment inside decl */ 10px;
      }
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      let res = null;

      result.root.walkComments(comment => {
        res = isInlineComment(comment);
      });
      t.assert.strictEqual(res, null);
    });
});

test("Multi-line comment, after a ruleset (new line).", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a {}
      /* comment */
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), false);
      });
    });
});

test("Single-line comment, after a ruleset (new line).", t => {
  t.plan(1);

  return postcss()
    .process(
      `
      a {}
      // comment
    `,
      { syntax: scss, from: undefined, parser: scss }
    )
    .then(result => {
      result.root.walkComments(comment => {
        t.assert.strictEqual(isInlineComment(comment), false);
      });
    });
});
