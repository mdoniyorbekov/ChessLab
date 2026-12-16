// Load a classic browser script from web/openings in Node.
// The Chess Lab root package.json declares "type": "module", so plain require() would
// treat these files as ES modules; evaluate them as CommonJS scripts instead.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

module.exports = function loadBrowserScript(name) {
  const file = path.join(__dirname, "../../web/openings", name);
  const module = { exports: {} };
  const wrapper = "(function (exports, module, require, __filename, __dirname) {" +
    fs.readFileSync(file, "utf8") + "\n})";
  vm.runInThisContext(wrapper, { filename: file })(module.exports, module, require, file, path.dirname(file));
  return module.exports;
};
