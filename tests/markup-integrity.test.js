import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, app] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../src/app.js", import.meta.url), "utf8")
]);

test("page markup uses unique non-empty element IDs", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.ok(ids.length > 0, "page should expose stable element IDs");
  assert.ok(ids.every(id => id.trim().length > 0), "element IDs must not be empty");
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], [], "duplicate IDs make navigation and controls ambiguous");
});

test("mobile profile navigation opens the profile dialog instead of navigating to a missing section", () => {
  assert.match(html, /<a[^>]+href="#profile"[^>]*>[^<]*<span>♙<\/span>Profil<\/a>/);
});

test("all in-page navigation links resolve or use the known profile modal hash", () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
  const targets = [...html.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]);
  const missing = [...new Set(targets.filter(target => !ids.has(target)))];
  assert.deepEqual(missing, ["profile"], "the profile link is the only intentional modal hash");
});


test("gaming history exposes a per-game filter and a one-step filter reset", () => {
  assert.match(html, /id="history-game"/);
  assert.match(html, /id="history-reset"/);
  assert.match(app, /filterHistoryEvents\(readHistory\(\), \{ type, source, gameId, query, from, to \}\)/);
  assert.match(app, /#history-reset/);
});
