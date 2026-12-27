import { describe, it } from "node:test";

import moduleNamespace from "../moduleNamespace.js";
import postcss from "postcss";

describe("moduleNamespace", () => {
  it("should return 'map' when module import was not found", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:color';", "sass:map"),
      "map"
    );
  });

  it("should return 'map' on default namespace", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map';", "sass:map"),
      "map"
    );
  });

  it("should return 'map' on default namespace using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map' with ();", "sass:map"),
      "map"
    );
  });

  it("should return 'map' on default namespace using 'with' (with multiple spaces)", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use  'sass:map'  with  ();", "sass:map"),
      "map"
    );
  });

  it("should return null on no namespace", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map' as *;", "sass:map"),
      null
    );
  });

  it("should return null on no namespace using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map' as * with ();", "sass:map"),
      null
    );
  });

  it("should return null on no namespace using 'with' (with multiple spaces)", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use  'sass:map'  as  *  with  ();", "sass:map"),
      null
    );
  });

  it("should return null on no namespace using 'with' (without spaces)", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map'as*with ();", "sass:map"),
      null
    );
  });

  it("should return null on no namespace using 'with' (without spaces, with line breaks)", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use\n'sass:map'\nas\n*\nwith\n();", "sass:map"),
      null
    );
  });

  it("should return null on no namespace using 'with' (with multiple spaces, with line breaks)", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use  \n  'sass:map'  \n  as  \n  *  \n  with  \n  ();",
        "sass:map"
      ),
      null
    );
  });

  it("should return 'ns' on custom namespace", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map' as ns;", "sass:map"),
      "ns"
    );
  });

  it("should return 'ns' on custom namespace using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'sass:map' as ns with ();", "sass:map"),
      "ns"
    );
  });

  it("should return 'ns' on custom namespace using 'with' (with multiple spaces)", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use  'sass:map'  as  ns  with  ();", "sass:map"),
      "ns"
    );
  });

  it("should return 'ns' on custom namespace using 'with' (with multiple spaces, with line breaks)", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use  \n \n  'sass:map'  \n \n  as  \n \n  ns  \n \n  with  \n \n  ();",
        "sass:map"
      ),
      "ns"
    );
  });

  it("should return 'custom-module' when module import is 'custom-module'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'custom-module';", "custom-module"),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'custom-module' using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'custom-module' with ();", "custom-module"),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'custom-module.scss'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'custom-module.scss';", "custom-module.scss"),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'custom-module.scss' using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use 'custom-module.scss' with ();",
        "custom-module.scss"
      ),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'path/to/custom-module'", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use 'path/to/custom-module';",
        "path/to/custom-module"
      ),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'path/to/custom-module' using with ()", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use 'path/to/custom-module' with ();",
        "path/to/custom-module"
      ),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'path/to/custom-module.scss'", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use 'path/to/custom-module.scss';",
        "path/to/custom-module.scss"
      ),
      "custom-module"
    );
  });

  it("should return 'custom-module' when module import is 'path/to/custom-module.scss' using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use 'path/to/custom-module.scss' with ();",
        "path/to/custom-module.scss"
      ),
      "custom-module"
    );
  });

  it("should return `null` on no namespace when module import is 'custom-module'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'custom-module' as *;", "custom-module"),
      null
    );
  });

  it("should return `null` on no namespace when module import is 'custom-module' using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'custom-module' as * with ();", "custom-module"),
      null
    );
  });

  it("should return 'ns' on custom namespace when module import is 'custom-module'", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use 'custom-module' as ns;", "custom-module"),
      "ns"
    );
  });

  it("should return 'ns' on custom namespace when module import is 'custom-module' using 'with'", t => {
    t.assert.strictEqual(
      getModuleNamespace(
        "@use 'custom-module' as ns with ();",
        "custom-module"
      ),
      "ns"
    );
  });

  it("should return an empty string on default namespace when the path ends with a slash", t => {
    t.assert.strictEqual(getModuleNamespace("@use '../a/';", "../a/"), "");
  });

  it("should return 'ns' on custom namespace when the path ends with a slash", t => {
    t.assert.strictEqual(
      getModuleNamespace("@use '../a/' as ns;", "../a/"),
      "ns"
    );
  });
});

function getModuleNamespace(css, module) {
  const root = postcss.parse(css);

  return moduleNamespace(root, module);
}
