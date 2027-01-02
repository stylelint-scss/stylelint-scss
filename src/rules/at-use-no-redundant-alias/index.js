import atRuleParamIndex from "../../utils/atRuleParamIndex.js";
import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("at-use-no-redundant-alias");

const messages = utils.ruleMessages(ruleName, {
  rejected: "Unexpected redundant namespace."
});

const meta = {
  url: ruleUrl(ruleName),
  fixable: true
};

function getDefaultNamespace(module) {
  const namespaceName = module.match(/([^/:]+)$/)?.[1];

  return namespaceName ? namespaceName.replace(/\.[^.]|"+$/, "") : "";
}

function separateEachParams(paramString) {
  const parts = paramString.replace(/"|'/g, "").split(/\s+as\s+|\s+with\s+/);

  if (parts.length < 2) return;

  return parts;
}

/**
 * Remove the `as <alias>` part from @use params. Comments sitting between
 * `as` and the alias are kept, as are comments anywhere else in the params.
 *
 * @param {string} params
 * @param {string} alias
 * @returns {string}
 */
function removeAlias(params, alias) {
  const moduleString = params.match(/["'][^"']*["']/);
  const moduleEnd = moduleString
    ? (moduleString.index ?? 0) + moduleString[0].length
    : 0;

  const head = params.slice(0, moduleEnd);
  const rest = params.slice(moduleEnd);
  const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const aliasPattern = new RegExp(
    String.raw`\s+as\b((?:\s|/\*[\s\S]*?\*/|//[^\n]*\n)*)${escapedAlias}\b`
  );

  return (
    head +
    rest.replace(aliasPattern, (_match, between, offset, string) => {
      const comments = between.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g);
      // Removing the match must not pull the rest of the statement into a
      // line comment sitting before `as`.
      const afterLineComment = /\/\/[^\n]*$/.test(string.slice(0, offset));

      if (!comments) return afterLineComment ? "\n" : "";

      const kept = comments.join(" ");

      if (afterLineComment) return `\n ${kept}\n`;

      return kept.startsWith("//") || kept.includes("\n//")
        ? ` ${kept}\n`
        : ` ${kept}`;
    })
  );
}

function rule(actual) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, { actual });

    if (!validOptions) {
      return;
    }

    root.walkAtRules("use", atRule => {
      const parts = separateEachParams(atRule.params);

      if (parts && getDefaultNamespace(parts[0]) === parts[1]) {
        const fix = () => {
          const alias = parts[1].trim();

          atRule.params = removeAlias(atRule.params, alias);

          if (atRule.raws.params) {
            atRule.raws.params.raw = removeAlias(atRule.raws.params.raw, alias);
            atRule.raws.params.value = atRule.params;

            if (atRule.raws.params.scss) {
              atRule.raws.params.scss = removeAlias(
                atRule.raws.params.scss,
                alias
              );
            }
          }
        };

        const matchedAlias = atRule.params.match(/as\s+\S+/);

        if (!matchedAlias) return;

        const index = atRuleParamIndex(atRule) + matchedAlias.index;

        utils.report({
          message: messages.rejected,
          node: atRule,
          result,
          ruleName,
          index,
          endIndex: index + matchedAlias[0].length,
          fix
        });
      }
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
