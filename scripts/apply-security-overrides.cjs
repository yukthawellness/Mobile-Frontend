const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const targets = {
  braces: [["braces"]],
  "node-forge": [["node-forge"], ["expo", "node_modules", "node-forge"]]
};

for (const name of ["braces", "node-forge"]) {
  const source = path.join(root, "vendor", name);
  const sourcePackage = require(path.join(source, "package.json"));
  if (sourcePackage.name !== name) {
    throw new Error(`Vendored security package name mismatch: expected ${name}, received ${sourcePackage.name}`);
  }

  for (const relativeTarget of targets[name]) {
    const target = path.join(root, "node_modules", ...relativeTarget);
    fs.rmSync(target, { recursive: true, force: true });
    fs.cpSync(source, target, { recursive: true });
  }
}
