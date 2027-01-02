import {
  isAtRule,
  isNestedDeclaration,
  isRule
} from "../../utils/typeGuards.js";
import { isBoolean, isRegExp, isString } from "../../utils/validateTypes.js";
import hasInterpolation from "../../utils/hasInterpolation.js";
import { isCustomPropertyName } from "../../utils/isCustomPropertyName.js";
import isStandardSyntaxDeclaration from "../../utils/isStandardSyntaxDeclaration.js";
import isStandardSyntaxProperty from "../../utils/isStandardSyntaxProperty.js";
import namespace from "../../utils/namespace.js";
import optionsMatches from "../../utils/optionsMatches.js";
import { all as properties } from "known-css-properties";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("property-no-unknown");

/**
 * @param {string} node
 * @returns {string}
 */
function vendorPrefix(node) {
  const match = node.match(/^-\w+-/);

  if (match) {
    return match[0] || "";
  }

  return "";
}

const messages = utils.ruleMessages(ruleName, {
  rejected: property => `Unexpected unknown property "${property}"`
});

const meta = {
  url: ruleUrl(ruleName)
};

/** @type {import('stylelint').RuleBase<true, { ignoreProperties?: string | RegExp | Array<string | RegExp>, checkPrefixed?: boolean, ignoreSelectors?: string | RegExp | Array<string | RegExp>, ignoreAtRules?: string | RegExp | Array<string | RegExp> } | undefined>} */
function rule(primary, secondaryOptions) {
  const allValidProperties = new Set(properties);

  return (root, result) => {
    const validOptions = utils.validateOptions(
      result,
      ruleName,
      { actual: primary },
      {
        actual: secondaryOptions,
        possible: {
          ignoreProperties: [isString, isRegExp],
          checkPrefixed: [isBoolean],
          ignoreSelectors: [isString, isRegExp],
          ignoreAtRules: [isString, isRegExp]
        },
        optional: true
      }
    );

    if (!validOptions) {
      return;
    }

    const shouldCheckPrefixed =
      secondaryOptions && secondaryOptions.checkPrefixed;

    root.walkDecls(decl => {
      const hasNamespace = decl.prop.indexOf(".");
      let prop =
        hasNamespace > -1 ? decl.prop.slice(hasNamespace + 1) : decl.prop;

      if (
        !isStandardSyntaxProperty(prop) ||
        !isStandardSyntaxDeclaration(decl) ||
        isCustomPropertyName(prop) ||
        hasInterpolation(prop) ||
        (!shouldCheckPrefixed && vendorPrefix(prop)) ||
        optionsMatches(secondaryOptions, "ignoreProperties", prop)
      ) {
        return;
      }

      const parent = decl.parent;

      if (
        parent &&
        isRule(parent) &&
        optionsMatches(secondaryOptions, "ignoreSelectors", parent.selector)
      ) {
        return;
      }

      let node = parent;

      while (node && node.type !== "root") {
        if (
          isAtRule(node) &&
          optionsMatches(secondaryOptions, "ignoreAtRules", node.name)
        ) {
          return;
        }

        node = node.parent;
      }

      // Nested properties
      /** @type {import('postcss').Node | undefined} */
      let pointer = parent;

      while (
        pointer &&
        isRule(pointer) &&
        pointer.selector &&
        pointer.selector.at(-1) === ":" &&
        pointer.selector.substring(0, 2) !== "--"
      ) {
        prop = `${pointer.selector.replace(":", "")}-${prop}`;
        pointer = pointer.parent;
      }

      // Support `nested-property:value { property: value};
      while (pointer && isNestedDeclaration(pointer) && pointer.prop) {
        prop = `${pointer.prop}-${prop}`;
        pointer = pointer.parent;
      }

      if (allValidProperties.has(prop.toLowerCase())) {
        return;
      }

      utils.report({
        message: messages.rejected(prop),
        node: decl,
        word: prop,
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
