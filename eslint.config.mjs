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
