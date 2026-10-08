const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const testFiles = fs.readdirSync(path.join(root, "src"), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith(".test.ts"))
  .map(entry => path.join("src", entry.name))
  .sort();

if (testFiles.length === 0) {
  throw new Error("No mobile test files found in src/");
}

const result = spawnSync(process.execPath, [require.resolve("tsx/cli"), "--test", ...testFiles], {
  cwd: root,
  stdio: "inherit"
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
