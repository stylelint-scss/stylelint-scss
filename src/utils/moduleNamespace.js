/**
 * Returns the namespace of an imported module or `null` if the namespace is removed.
 *
 * Example: no import found, possibly using global function
 * `@use "sass:color";`
 * `moduleNamespace(root, 'sass:map')` returns 'map'
 *
 * Example: default namespace
 * `@use "sass:map";`
 * `moduleNamespace(root, 'sass:map')` returns `map`
 *
 * Example: custom namespace
 * `@use "sass:map" as ns;`
 * `moduleNamespace(root, 'sass:map')` returns 'ns'
 *
 * Example: no namespace
 * `@use "sass:map" as *;`
 * `moduleNamespace(root, 'sass:map')` returns `null`
 *
 * Have a look at the tests for more examples.
 *
 * @param {import('postcss').Root} root
 * @param {string} module
 * @returns {string | null}
 */
export default function moduleNamespace(root, module) {
  /** @type {string | null} */
  let namespace = getDefaultNamespace(module);

  root.walkAtRules("use", rule => {
    const customNamespace = getCustomNamespace(module, rule);

    switch (customNamespace) {
      case null:
        return;
      case "*":
        namespace = null;

        return;
      default:
        namespace = customNamespace;
    }
  });

  return namespace;
}

/**
 * @param {string} module
 * @returns {string}
 */
function getDefaultNamespace(module) {
  return module.replace(/^.*[/:]/s, "").replace(/\.[^.]+$/, "");
}

/**
 * @param {string} module
 * @param {import('postcss').AtRule} rule
 * @returns {string | null}
 */
function getCustomNamespace(module, rule) {
  const [, afterAs] = rule.params.split(
    new RegExp(`["']${module}['"][ \n]*as`)
  );

  if (afterAs === undefined) {
    return null;
  }

  const customNamespace = afterAs.trim();

  return !customNamespace.startsWith("*")
    ? customNamespace.replace(/ .*$/s, "")
    : "*";
}
