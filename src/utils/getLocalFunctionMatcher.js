/**
 * Collect the names of the functions defined with `@function` in the file.
 * Sass treats hyphens and underscores in names as the same character, so
 * `get_color()` calls `@function get-color`.
 * @see https://sass-lang.com/documentation/at-rules/function
 *
 * @param {import('postcss').Root} root
 * @returns {(name: string) => boolean} Whether `name` is a local function
 */
export default function getLocalFunctionMatcher(root) {
  const names = new Set();

  root.walkAtRules(/^function$/i, atRule => {
    const matched = atRule.params.match(/^\s*([^\s(]+)/);

    if (matched?.[1]) {
      names.add(matched[1].replace(/_/g, "-"));
    }
  });

  return name => names.has(name.replace(/_/g, "-"));
}
