import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("at-rule-conditional-no-parentheses");

const messages = utils.ruleMessages(ruleName, {
  rejected: "Unexpected () used to surround statements for @-rules"
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

// postcss picks up else-if as else.
const conditional_rules = ["if", "while", "else"];

const regexes = {
  outerParens: /^\(.*\)$/,
  logicalKeyword: /^(and|or|not)\s+/i,
  elseIf: /^if ?/
};

function hasOuterParens(params, startIndex = 0) {
  const trimmed = params.substring(startIndex).trim();

  return trimmed.startsWith("(") && regexes.outerParens.test(trimmed);
}

function stripOuterParens(str) {
  return str.slice(1, -1).trim();
}

// Split off any comments at the start of a string, keeping them intact so
// the fix does not delete them. The returned prefix ends with whitespace.
function extractLeadingComments(str) {
  const match = str.match(/^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*(?:\n|$)))+/);

  if (!match) {
    return ["", str];
  }

  let prefix = match[0];
  const rest = str.slice(prefix.length).trimStart();

  if (!/\s$/.test(prefix)) {
    prefix += " ";
  }

  return [prefix, rest];
}

function processLogicalExpression(str) {
  const [comments, rest] = extractLeadingComments(str);
  const keywordMatch = rest.match(regexes.logicalKeyword);

  if (!keywordMatch) {
    return str;
  }

  const keyword = keywordMatch[0];
  const afterKeyword = rest.slice(keyword.length).trim();
  const [innerComments, innerRest] = extractLeadingComments(afterKeyword);

  // Keyword followed by outer parens - remove them
  if (regexes.outerParens.test(innerRest)) {
    return `${comments}${keyword}${innerComments}${stripOuterParens(innerRest)}`;
  }

  // Continue processing remaining content
  return `${comments}${keyword}${processLogicalExpression(afterKeyword)}`;
}

function removeOuterParens(str) {
  const [comments, rest] = extractLeadingComments(str.trim());
  const trimmed = rest;

  if (!regexes.outerParens.test(trimmed)) {
    return str;
  }

  let depth = 0;
  let endIndex = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const char = trimmed[i];
    const next = trimmed[i + 1];

    // Skip comments and strings so parentheses inside them are not counted
    if (char === "/" && next === "*") {
      const close = trimmed.indexOf("*/", i + 2);

      i = close === -1 ? trimmed.length : close + 1;
      continue;
    }

    if (char === "/" && next === "/") {
      const close = trimmed.indexOf("\n", i + 2);

      i = close === -1 ? trimmed.length : close;
      continue;
    }

    if (char === '"' || char === "'") {
      i++;

      while (i < trimmed.length && trimmed[i] !== char) {
        if (trimmed[i] === "\\") i++;
        
        i++;
      }
      continue;
    }

    if (char === "(") depth++;
    else if (trimmed[i] === ")") depth--;

    if (depth === 0) {
      endIndex = i;
      break;
    }
  }

  // Content inside the outer parens: "(contentInside) contentAfter"
  const contentInside = trimmed.substring(1, endIndex).trim();
  // Content after the closing paren
  const contentAfter = trimmed.substring(endIndex + 1).trim();

  if (!contentAfter) {
    return comments + contentInside;
  }

  return `${comments}${contentInside} ${processLogicalExpression(contentAfter)}`;
}

function report(atrule, result, fix) {
  utils.report({
    message: messages.rejected,
    node: atrule,
    result,
    ruleName,
    word: atrule.params.replace(/\bif\b/, ""), // Remove 'if' from '@else if'.
    fix
  });
}

function rule(primary) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, {
      actual: primary
    });

    if (!validOptions) {
      return;
    }

    root.walkAtRules(atrule => {
      // Check if this is a conditional rule.
      if (!conditional_rules.includes(atrule.name)) {
        return;
      }

      const fix = () => {
        let startIndex = 0;
        let prefix = "";

        // Work on the raw params. The parsed params have comments stripped
        // out, so fixing those would delete the comments.
        const rawParams = atrule.raws.params?.raw ?? atrule.params;

        if (atrule.name === "else") {
          const ifMatch = rawParams.match(regexes.elseIf);

          if (ifMatch) {
            prefix = "if ";
            startIndex = ifMatch[0].length;
          }
        }

        if (
          atrule.name !== "else" &&
          !/\/\*|\/\//.test(atrule.raws.afterName ?? "")
        ) {
          atrule.raws.afterName = " ";
        }

        atrule.params =
          prefix + removeOuterParens(rawParams.substring(startIndex));

        if (atrule.raws.params) {
          delete atrule.raws.params;
        }
      };

      if (atrule.name === "else") {
        const ifMatch = atrule.params.match(regexes.elseIf);

        if (ifMatch && hasOuterParens(atrule.params, ifMatch[0].length)) {
          report(atrule, result, fix);
        }
      } else if (hasOuterParens(atrule.params, 0)) {
        report(atrule, result, fix);
      }
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
