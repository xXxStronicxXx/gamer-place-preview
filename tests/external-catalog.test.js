import test from "node:test";
import assert from "node:assert/strict";
import { normalizeExternalGame, normalizeExternalGameResults, searchExternalGameCatalog, mergeExternalCatalogSuggestions, storeExternalCatalogCache } from "../src/core/external-catalog.js";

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

test("external catalog client validates input and normalizes endpoint responses", async () => {
  let received = null;
  const invoke = async body => {
    received = body;
    return {
      data: { games: [
        { id: 8, name: "  Valid Game  ", cover: { url: "https://example.test/cover.jpg" } },
        { id: -1, name: "Invalid" },
        { id: 8, name: "Duplicate" }
      ] },
      error: null
    };
  };
  const result = await searchExternalGameCatalog("  example  ", invoke);
  assert.deepEqual(received, { query: "example" });
  assert.equal(result.error, null);
  assert.deepEqual(result.games.map(game => game.name), ["Valid Game"]);
  assert.equal("cover" in result.games[0], false);
});

test("external catalog client fails closed for invalid input, errors and malformed data", async () => {
  assert.equal((await searchExternalGameCatalog("", async () => ({}))).error, "invalid_query");
  assert.equal((await searchExternalGameCatalog("x".repeat(81), async () => ({}))).error, "invalid_query");
  assert.equal((await searchExternalGameCatalog("game", null)).error, "not_configured");
  assert.equal((await searchExternalGameCatalog("game", async () => ({ error: new Error("offline") }))).error, "catalog_unavailable");
  assert.equal((await searchExternalGameCatalog("game", async () => ({ data: {}, error: null }))).error, "invalid_response");
  assert.equal((await searchExternalGameCatalog("game", async () => { throw new Error("offline"); })).error, "catalog_unavailable");
});

test("merges online suggestions without replacing curated matches or duplicating names", () => {
  const local = [
    { name: "Grand Theft Auto V", platforms: ["xbox", "pc"] },
    { name: "Minecraft", platforms: ["xbox", "nintendo"] }
  ];
  const remote = [
    { id: 1, name: "Grand Theft Auto V" },
    { id: 2, name: "Grand Theft Auto VI" },
    { id: 3, name: "Cyberpunk 2077" }
  ];
  const merged = mergeExternalCatalogSuggestions(local, remote, 3);
  assert.deepEqual(merged.map(game => game.name), ["Grand Theft Auto V", "Minecraft", "Grand Theft Auto VI"]);
  assert.deepEqual(merged[0].platforms, ["xbox", "pc"]);
  assert.equal(merged[2].source, "igdb");
  assert.deepEqual(merged[2].platforms, []);
});

test("external catalog bounds record and platform scanning", () => {
  const oversizedPlatforms = normalizeExternalGame({ id: 20, name: "Game", platforms: [...Array(100).fill(0), 49] });
  assert.deepEqual(oversizedPlatforms.platforms, []);
  const rows = [...Array(500).fill(null), { id: 21, name: "Beyond scan cap" }];
  assert.deepEqual(normalizeExternalGameResults(rows), []);
});

test("external catalog rejects oversized raw queries before trimming", async () => {
  let invoked = false;
  const result = await searchExternalGameCatalog(" ".repeat(1_000_000), async () => {
    invoked = true;
    return { data: { games: [] }, error: null };
  });
  assert.equal(result.error, "invalid_query");
  assert.equal(invoked, false);
});

test("external catalog merge bounds local suggestion scanning", () => {
  const local = [...Array(500).fill(null), { name: "Beyond local scan cap", platforms: ["xbox"] }];
  const merged = mergeExternalCatalogSuggestions(local, [], 20);
  assert.equal(merged.some(game => game.name === "Beyond local scan cap"), false);
});


test("external catalog bounds raw provider and local names before normalization", () => {
  const huge = " ".repeat(1_000_000) + "Game";
  assert.equal(normalizeExternalGame({ id: 30, name: huge }), null);
  const local = [{ name: "G".repeat(1_000_000), platforms: ["xbox"] }];
  assert.doesNotThrow(() => mergeExternalCatalogSuggestions(local, [
    { id: 31, name: "G".repeat(1_000_000) },
    { id: 32, name: "Safe Game" }
  ], 5));
  const merged = mergeExternalCatalogSuggestions(local, [
    { id: 31, name: "G".repeat(1_000_000) },
    { id: 32, name: "Safe Game" }
  ], 5);
  assert.equal(merged.some(game => game.name === "Safe Game"), true);
});

test("external catalog summary text is bounded before trimming", () => {
  const result = normalizeExternalGame({ id: 33, name: "Game", summary: " ".repeat(1_000_000) });
  assert.equal(result.summary, "");
});


test("external catalog cache is bounded and refreshes recently used entries", () => {
  const cache = new Map();
  const games = [{ id: 1, name: "Game One" }];
  assert.equal(storeExternalCatalogCache(cache, "one", games, 2), true);
  assert.equal(storeExternalCatalogCache(cache, "two", games, 2), true);
  assert.equal(storeExternalCatalogCache(cache, "one", games, 2), true);
  assert.equal(storeExternalCatalogCache(cache, "three", games, 2), true);
  assert.deepEqual([...cache.keys()], ["one", "three"]);
  assert.equal(cache.get("one")[0].name, "Game One");
  assert.equal(storeExternalCatalogCache(cache, "normalized", [{ externalId: 7, name: "Normalized Game", platforms: [49] }], 2), true);
  assert.equal(cache.get("normalized")[0].name, "Normalized Game");
  assert.equal(storeExternalCatalogCache(cache, "x".repeat(101), games, 2), false);
  assert.equal(storeExternalCatalogCache(cache, "invalid", "not-an-array", 2), false);
  assert.equal(cache.size, 2);
});
