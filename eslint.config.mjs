import jsdoc from "eslint-plugin-jsdoc";
import nodeTest from "eslint-node-test";
import stylelintConfig from "eslint-config-stylelint";

export default [
  ...stylelintConfig,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module"
    }
  },
  {
    files: ["**/*.js"],
    ignores: ["**/__tests__/**"],
    plugins: { jsdoc },
    settings: {
      jsdoc: { mode: "typescript", preferredTypes: { "[]": "Array<>" } }
    },
    rules: {
      "jsdoc/check-tag-names": "error",
      "jsdoc/check-types": ["error", { noDefaults: true }],
      "jsdoc/no-bad-blocks": "error",
      "jsdoc/reject-function-type": "error",
      "jsdoc/ts-ban-ts-comment": "error",
      "jsdoc/ts-no-empty-object-type": "error"
    }
  },
  {
    ...nodeTest.configs.recommended,
    files: ["**/__tests__/**"],
    rules: {
      ...nodeTest.configs.recommended.rules,
      "node-test/consistent-test-it": "error",
      "node-test/no-assert-in-hook": "error",
      "node-test/no-commented-tests": "error",
      "node-test/no-done-callback": "error",
      "node-test/no-skip-without-reason": "error",
      "node-test/no-sleep-in-test": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            ":matches([type=/^For/], [callee.property.name='forEach']):has(CallExpression[callee.name=/^(test|it|describe|testRule)$/])",
          message: "Write each test out in full instead of using a loop."
        }
      ]
    }
  },
  {
    files: ["**/__tests__/**"],
    rules: {
      "n/no-unsupported-features/node-builtins": [
        "error",
        // `engines` also allows Node.js 21, which isn't tested.
        { version: "^20.19.0 || >=22" }
      ]
    }
  }
];
