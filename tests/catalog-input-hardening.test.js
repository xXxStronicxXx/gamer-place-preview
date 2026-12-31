import test from "node:test";
import assert from "node:assert/strict";
import { findCatalogGame, searchCatalog } from "../src/core/catalog.js";

test("catalog lookup ignores malformed query values without coercion", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  assert.deepEqual(searchCatalog(hostile), []);
  assert.equal(findCatalogGame(hostile), null);
  assert.deepEqual(searchCatalog("halo"), searchCatalog("HALO"));
});

test("catalog lookup rejects oversized query strings before normalization", () => {
  const oversized = "a".repeat(1000000);
  assert.deepEqual(searchCatalog(oversized), []);
  assert.equal(findCatalogGame(oversized), null);
});
