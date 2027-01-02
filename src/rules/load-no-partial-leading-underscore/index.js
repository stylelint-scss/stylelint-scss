import namespace from "../../utils/namespace.js";
import ruleUrl from "../../utils/ruleUrl.js";
import stylelint from "stylelint";

const { utils } = stylelint;

const ruleName = namespace("load-no-partial-leading-underscore");

const messages = utils.ruleMessages(ruleName, {
  expected: "Unexpected leading underscore in imported partial name"
});

const meta = {
  url: ruleUrl(ruleName)
};

/** @type {import('stylelint').RuleBase<true>} */
function rule(actual) {
  return (root, result) => {
    const validOptions = utils.validateOptions(result, ruleName, { actual });

    if (!validOptions) {
      return;
    }

    const hasArgumentsRegExp = /\([^)]+\)/;

    /**
     * @param {string} path
     * @param {import('postcss').AtRule} atrule
     * @returns {void}
     */
    function checkPathForUnderscore(path, atrule) {
      // Stripping trailing quotes and whitespaces, if any
      const pathStripped = path
        .replace(/^\s*["']\s*/, "")
        .replace(/\s*["']\s*$/, "");

      // Searching a _ at the start of filename
      if (pathStripped.search(/(?:^|\/|\\)_[^/]+$/) === -1) {
        return;
      }

      // Skipping importing CSS: url(), ".css", URI with a protocol, media
      if (
        pathStripped.slice(0, 4) === "url(" ||
        pathStripped.slice(-4) === ".css" ||
        pathStripped.search("//") !== -1 ||
        pathStripped.search(/[\s,)"']\w+$/) !== -1
      ) {
        return;
      }

      utils.report({
        message: messages.expected,
        node: atrule,
        result,
        ruleName,
        word: pathStripped
      });
    }

    root.walkAtRules(atrule => {
      if (
        atrule.name === "import" ||
        atrule.name === "use" ||
        atrule.name === "forward"
      ) {
        // Stripping the namespace or prefix (`as ...`), the member lists
        // (`show ...`, `hide ...`) and the configuration (`with (...)`), which
        // may contain commas, of @use and @forward
        const params =
          atrule.name === "import"
            ? atrule.params
            : atrule.params.replace(
                /(["'])\s+(?:as|show|hide|with)\b[\s\S]*$/,
                "$1"
              );

        // Processing comma-separated lists of import paths
        params.split(",").forEach(path => {
          checkPathForUnderscore(path, atrule);
        });
      }

      if (atrule.name === "include") {
        // Processing meta.load-css url
        if (atrule.params.match(/load-css/)) {
          const args = hasArgumentsRegExp.exec(atrule.params);

          if (args) {
            const [url = ""] = args[0].split(",", 1);

            checkPathForUnderscore(url.replace(/[()]/g, ""), atrule);
          }
        }
      }
    });
  };
}

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default rule;
