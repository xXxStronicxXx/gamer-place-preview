import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, app] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../src/app.js", import.meta.url), "utf8")
]);

test("gaming statistics expose and render the current play-session streak", () => {
  assert.match(html, /id="stats-current-streak"/);
  assert.match(app, /stats\.currentStreakDays/);
  assert.match(app, /#stats-current-streak/);
});
