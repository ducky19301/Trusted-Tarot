const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const practice = () => fs.readFileSync(path.join(root, "public/practice.js"), "utf8");

test("Practice home is a learning dashboard rather than a dominant card-draw screen", () => {
  const js = practice();
  assert.match(js, /Tarot Study Studio/);
  assert.match(js, /Continue learning/);
  assert.match(js, /Cards mastered/);
  assert.match(js, /Reviews due/);
  assert.match(js, /Recent practice/);
  assert.match(js, /Hands-on practice/);
  assert.ok(js.indexOf("Tarot Study Studio") < js.indexOf("Shuffle &amp; pick"), "study dashboard must precede optional card-drawing tools");
});

test("Practice home keeps the daily lesson, flashcards, quiz, progress and real-deck entry points", () => {
  const js = practice();
  for (const label of ["Daily lesson", "Flashcards", "Quiz", "Progress", "Real deck practice"]) {
    assert.ok(js.includes(label), "missing Practice entry point: " + label);
  }
});

test("Practice dashboard calculates review counts from persisted review data", () => {
  const js = practice();
  assert.match(js, /Object\.values\(P\.reviews\)/);
  assert.match(js, /dueCount/);
  assert.match(js, /knownCount/);
  assert.doesNotMatch(js, /(?<!\$)\$\([^)]*\)\.forEach/, "single-element selector must not be treated as a collection");
});
