import { isAtRule } from "../../utils/typeGuards.js";
import { isDollarVarDeclaration } from "../../utils/isDollarVarDeclaration.js";
import namespace from "../../utils/namespace.js";
import optionsHaveException from "../../utils/optionsHaveException.js";
import optionsHaveIgnored from "../../utils/optionsHaveIgnored.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("dollar-variable-first-in-block");

const messages = utils.ruleMessages(ruleName, {
  expected: "Expected $-variable to be first in block"
});

const meta = {
  url: ruleUrl(ruleName)
};

/** @type {import('stylelint').RuleBase<true, { ignore?: string | Array<string>, except?: string | Array<string> } | undefined>} */
function rule(primary, options) {
  return (root, result) => {
    const validOptions = utils.validateOptions(
      result,
      ruleName,
      {
        actual: primary
      },
      {
        actual: options,
        possible: {
          ignore: ["comments", "imports"],
          except: ["root", "at-rule", "function", "mixin", "if-else", "loops"]
        },
        optional: true
      }
    );

    if (!validOptions) {
      return;
    }

    root.walkDecls(decl => {
      const { parent } = decl;

      // Ignore declarations that aren't variables.
      // ------------------------------------------
      if (!parent || !isDollarVarDeclaration(decl)) {
        return;
      }

      // If selected, ignore declarations in root.
      // -----------------------------------------
      if (optionsHaveException(options, "root") && parent === root) {
        return;
      }

      // If selected, ignore declarations in different types of at-rules.
      // ----------------------------------------------------------------
      if (isAtRule(parent)) {
        if (
          optionsHaveException(options, "at-rule") ||
          (optionsHaveException(options, "function") &&
            parent.name === "function") ||
          (optionsHaveException(options, "mixin") && parent.name === "mixin") ||
          (optionsHaveException(options, "if-else") &&
            (parent.name === "if" || parent.name === "else")) ||
          (optionsHaveException(options, "loops") &&
            (parent.name === "each" ||
              parent.name === "for" ||
              parent.name === "while"))
        ) {
          return;
        }
      }

      const previous = decl.prev();

      // If first or preceded by another variable.
      // -----------------------------------------
      if (!previous || isDollarVarDeclaration(previous)) {
        return;
      }

      // Check if preceded only by allowed types.
      // ----------------------------------------
      let precededOnlyByAllowed = true;
      const allowComments = optionsHaveIgnored(options, "comments");
      const allowImports = optionsHaveIgnored(options, "imports");
      const importAtRules = ["import", "use", "forward"];

      for (const sibling of parent.nodes) {
        if (sibling === decl) {
          break;
        } else if (
          !isDollarVarDeclaration(sibling) &&
          !(
            (allowComments && sibling.type === "comment") ||
            (allowImports &&
              sibling.type === "atrule" &&
              importAtRules.includes(sibling.name))
          )
        ) {
          precededOnlyByAllowed = false;
        }
      }

      if (precededOnlyByAllowed) {
        return;
      }

      utils.report({
        message: messages.expected,
        node: decl,
        result,
        ruleName
      });
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
