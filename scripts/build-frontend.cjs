const fs = require("node:fs/promises");
const path = require("node:path");
const { build } = require("esbuild");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const browserTarget = "chrome53";

async function buildFrontend() {
  await fs.mkdir(dist, { recursive: true });

  const source = await fs.readFile(path.join(root, "app.js"), "utf8");
  const result = await build({
    stdin: {
      contents: `import { invoke } from "@tauri-apps/api/core";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
window.__MY_TV_NATIVE_INVOKE__ = invoke;
window.__MY_TV_GET_VERSION__ = getVersion;
window.__MY_TV_OPEN_URL__ = openUrl;
${source}`,
      resolveDir: root,
      sourcefile: "app.js",
      loader: "js"
    },
    bundle: true,
    platform: "browser",
    format: "iife",
    target: browserTarget,
    write: false,
    banner: {
      js: `if (!Object.getOwnPropertyDescriptors) {
  Object.getOwnPropertyDescriptors = function (object) {
    var descriptors = {};
    Object.getOwnPropertyNames(object).forEach(function (key) {
      descriptors[key] = Object.getOwnPropertyDescriptor(object, key);
    });
    if (Object.getOwnPropertySymbols) Object.getOwnPropertySymbols(object).forEach(function (key) {
      descriptors[key] = Object.getOwnPropertyDescriptor(object, key);
    });
    return descriptors;
  };
}
if (typeof Element !== "undefined" && !Element.prototype.append) {
  Element.prototype.append = function () {
    for (var index = 0; index < arguments.length; index += 1) {
      var value = arguments[index];
      this.appendChild(typeof Node !== "undefined" && value instanceof Node
        ? value
        : document.createTextNode(String(value)));
    }
  };
}
if (typeof Element !== "undefined" && !Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function () {
    while (this.firstChild) this.removeChild(this.firstChild);
    this.append.apply(this, arguments);
  };
}`
    }
  });
  await fs.writeFile(path.join(dist, "app.js"), result.outputFiles[0].contents);

  await Promise.all(["index.html", "styles.css", "manifest.webmanifest", "sw.js"].map(file =>
    fs.copyFile(path.join(root, file), path.join(dist, file))
  ));
}

buildFrontend().catch(error => {
  console.error("Failed to build the Android 7-compatible frontend:", error);
  process.exitCode = 1;
});
