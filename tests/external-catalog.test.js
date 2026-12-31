import test from "node:test";
import assert from "node:assert/strict";
import { normalizeExternalGame, normalizeExternalGameResults } from "../src/core/external-catalog.js";

test("normalizes IGDB metadata without exposing image assets", () => {
  const result = normalizeExternalGame({
    id: 1942,
    name: "  Example Game  ",
    summary: "  A short description. ",
    first_release_date: 1700000000,
    platforms: [49, 49, "6", -1],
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
  assert.equal(normalizeExternalGame({ id: -1, name: "Invalid" }), null);
  assert.equal(normalizeExternalGame({ id: 3, name: "n".repeat(200) }).name.length, 160);
  assert.equal(normalizeExternalGame({ id: 4, name: "Game", platforms: [0, -2, 12, 12, "13"] }).platforms.length, 1);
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

import { readFile } from "node:fs/promises";

test("IGDB Edge Function keeps credentials server-side and image fields excluded", async () => {
  const source = await readFile(new URL("../supabase/functions/game-catalog/index.ts", import.meta.url), "utf8");
  const config = await readFile(new URL("../supabase/config.toml", import.meta.url), "utf8");
  assert.match(config, /\[functions\.game-catalog\]\s*verify_jwt\s*=\s*true/);
  assert.match(source, /Deno\.env\.get\("TWITCH_CLIENT_SECRET"\)/);
  assert.match(source, /Deno\.env\.get\("TWITCH_CLIENT_ID"\)/);
  assert.match(source, /https:\/\/api\.igdb\.com\/v4\/games/);
  assert.match(source, /readLimitedJson\(request, 2048\)/);
  assert.match(source, /readLimitedText\(igdbResponse, 256 \* 1024\)/);
  assert.match(source, /AbortSignal\.timeout\(10_000\)/);
  assert.match(source, /PROVIDER_RESPONSE_TOO_LARGE/);
  assert.match(source, /query\.length > 80/);
  assert.match(source, /Access-Control-Allow-Origin/);
  assert.doesNotMatch(source, /fields[^;]*(cover|artworks|screenshots|url)/i);
  assert.doesNotMatch(source, /TWITCH_CLIENT_SECRET\s*[:=]\s*["'][^"']+["']/);
  assert.match(source, /record\.id > 0/);
  assert.match(source, /record\.name\.trim\(\)\.length > 0/);
  assert.match(source, /record\.name\.trim\(\)\.slice\(0, 160\)/);
  assert.match(source, /record\.summary\.trim\(\)\.slice\(0, 1200\)/);
  assert.match(source, /record\.first_release_date > 0/);
});
