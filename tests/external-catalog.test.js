import test from "node:test";
import assert from "node:assert/strict";
import { normalizeExternalGame, normalizeExternalGameResults } from "../src/core/external-catalog.js";

test("normalizes IGDB metadata without exposing image assets", () => {
  const result = normalizeExternalGame({
    id: 1942,
    name: "  Example Game  ",
    summary: "  A short description. ",
    first_release_date: 1700000000,
    platforms: [ XboxId = 49, 49, "6", -1 ],
    cover: { url: "https://images.igdb.com/cover.jpg" },
    artworks: [{ url: "https://images.igdb.com/art.jpg" }]
  });
  assert.deepEqual(result, {
    source: "igdb",
    externalId: 1942,
    name: "Example Game",
    summary: "A short description.",
    firstReleaseDate: 1700000000,
    platforms: [49]
  });
  assert.equal("cover" in result, false);
  assert.equal("artworks" in result, false);
});

test("rejects malformed records and caps metadata fields", () => {
  assert.equal(normalizeExternalGame(null), null);
  assert.equal(normalizeExternalGame({ id: 0, name: "Game" }), null);
  assert.equal(normalizeExternalGame({ id: 1, name: " " }), null);
  const result = normalizeExternalGame({ id: 2, name: "Game", summary: "x".repeat(1500), first_release_date: "soon" });
  assert.equal(result.summary.length, 1200);
  assert.equal(result.firstReleaseDate, null);
});

test("deduplicates results and enforces a safe result limit", () => {
  const rows = [
    { id: 1, name: "One" },
    { id: 1, name: "Duplicate" },
    { id: 2, name: "Two" }
  ];
  assert.deepEqual(normalizeExternalGameResults(rows, 1).map(game => game.name), ["One"]);
  assert.deepEqual(normalizeExternalGameResults(rows).map(game => game.name), ["One", "Two"]);
  assert.deepEqual(normalizeExternalGameResults("not-an-array"), []);
});
