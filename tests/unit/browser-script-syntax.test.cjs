const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");

test("login browser regression script remains valid Python before Playwright runs", () => {
  const result = spawnSync("python3", ["-c",
    "import ast, pathlib; ast.parse(pathlib.Path('tests/login_browser.py').read_text(encoding='utf-8'))"
  ], { cwd: root, encoding: "utf8" });

  assert.equal(result.status, 0,
    `tests/login_browser.py must parse before browser checks run.\n${result.stderr || result.stdout}`);
});
