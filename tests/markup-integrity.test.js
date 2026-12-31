import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("page markup uses unique non-empty element IDs", () => {
  const ids = [...html.matchAll(/\\bid="([^"]+)"/g)].map(match => match[1]);
  assert.ok(ids.length > 0, "page should expose stable element IDs");
  assert.ok(ids.every(id => id.trim().length > 0), "element IDs must not be empty");
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
  assert.deepEqual([...new Set(duplicates)], [], "duplicate IDs make navigation and controls ambiguous");
});
