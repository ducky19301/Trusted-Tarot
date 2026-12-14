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

  const browserScript = require("node:fs").readFileSync(path.join(root, "tests/login_browser.py"), "utf8");
  assert.match(browserScript, /app_context = browser\.new_context\([^\n]*service_workers="block"/,
    "the synthetic app flow must block service workers so its Supabase mock cannot be bypassed");
});
