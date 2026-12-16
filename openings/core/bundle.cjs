const fs = require("node:fs");
const path = require("node:path");
const base = __dirname;
const source = fs.readFileSync(path.join(base, "loader.js"), "utf8");
const records = fs.readFileSync(path.join(base, "records.tmp.json"), "utf8");
const binary = fs.readFileSync(process.argv[2]);
const compiled = new WebAssembly.Module(binary);
console.log("Wasm imports", WebAssembly.Module.imports(compiled));
fs.writeFileSync(path.join(base, "../../web/openings/index-core.js"),
    "(() => {\n"+source+"\nglobalThis.OEIndex = createOpeningIndex("+records+",\""+
    binary.toString("base64")+"\");\n})();\n");

