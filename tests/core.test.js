import test from "node:test";
import assert from "node:assert/strict";
import { validateGame, validateProfile, validateGameCover } from "../src/core/validation.js";
import { validateBackup, isValidBackupFileSize, isValidBackupText, MAX_BACKUP_FILE_BYTES } from "../src/core/backup.js";
import { readJson, readText, writeJson, writeText } from "../src/core/storage.js";
import { MAX_GAMES, MAX_OBJECTIVES_PER_GAME, MAX_ACHIEVEMENTS_PER_GAME, normalizeStoredGames, addGame, isDuplicateGame, removeGameById, searchGames, updateGameById, addObjective, toggleObjective, getObjectiveProgress, addAchievement, toggleAchievement, getAchievementProgress, removeAchievementById, sortGames } from "../src/core/library.js";
import { buildProfile } from "../src/core/profile.js";
import { normalizeStoredHistory } from "../src/core/history.js";
import { buildGamingStats, getGamePlaySessions } from "../src/core/stats.js";


function installStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  globalThis.localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
  };
  return values;
}

test("profile and game validators safely reject null and non-object input", () => {
  assert.equal(validateProfile(null).valid, false);
  assert.equal(validateProfile([]).valid, false);
  assert.equal(validateProfile("Player").valid, false);
  assert.equal(validateGame(null).valid, false);
  assert.equal(validateGame([]).valid, false);
  assert.equal(validateGame("Game").valid, false);
});

test("profile validation trims values and accepts valid limits", () => {
  const result = validateProfile({ name: "  Player One  ", bio: "  Hallo  " });
  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { name: "Player One", bio: "Hallo", avatarStyle: "initials", avatarData: "", background: "graphite" });
});

test("profile validation accepts only supported avatar presets", () => {
  assert.equal(validateProfile({ name: "Player", avatarStyle: "crown" }).value.avatarStyle, "crown");
  assert.equal(validateProfile({ name: "Player", avatarStyle: "custom-script" }).value.avatarStyle, "initials");
  assert.equal(validateProfile({ name: "Player", background: "unknown" }).value.background, "graphite");
  assert.equal(validateProfile({ name: "Player", avatarData: "javascript:alert(1)" }).valid, false);
});

test("profile validation accepts canonical avatar image data URLs", () => {
  for (const mime of ["image/jpeg", "image/png", "image/webp"]) {
    const result = validateProfile({ name: "Player", avatarData: `data:${mime};base64,AAECAw==` });
    assert.equal(result.valid, true);
    assert.equal(result.value.avatarData, `data:${mime};base64,AAECAw==`);
  }
});

test("profile validation rejects malformed or unsupported avatar image data", () => {
  const invalid = [
    "data:image/png;base64,",
    "data:image/png;base64,abc",
    "data:image/png;base64,AA=A",
    "data:image/png;base64,AAECAw==extra",
    "data:image/gif;base64,AAECAw=="
  ];
  for (const avatarData of invalid) {
    assert.equal(validateProfile({ name: "Player", avatarData }).valid, false, avatarData);
  }
});

test("profile validation rejects empty names and oversized bios", () => {
  assert.equal(validateProfile({ name: "   " }).valid, false);
  assert.equal(validateProfile({ name: "Player", bio: "x".repeat(301) }).valid, false);
});

test("game validation accepts supported platforms and trims the name", () => {
  const result = validateGame({ name: "  Example Game ", platform: "xbox" });
  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { name: "Example Game", platform: "xbox" });
});

test("game validation rejects unsupported platforms and empty names", () => {
  assert.equal(validateGame({ name: "Game", platform: "cloud" }).valid, false);
  assert.equal(validateGame({ name: " ", platform: "pc" }).valid, false);
});

test("storage adapter reads and writes JSON and text", () => {
  const values = installStorage();
  assert.equal(writeJson("profile", { name: "Player" }), true);
  assert.deepEqual(readJson("profile"), { name: "Player" });
  assert.equal(writeText("note", "hello"), true);
  assert.equal(readText("note"), "hello");
  assert.equal(values.get("note"), "hello");
});

test("storage adapter returns fallbacks for missing or malformed JSON", () => {
  installStorage({ broken: "{not-json" });
  assert.deepEqual(readJson("missing", []), []);
  assert.equal(readJson("broken", "fallback"), "fallback");
});

test("storage adapter reports unavailable storage instead of false success", () => {
  delete globalThis.localStorage;
  assert.equal(writeJson("profile", {}), false);
  assert.equal(writeText("note", "x"), false);
  assert.deepEqual(readJson("profile", null), null);
  assert.equal(readText("note", "fallback"), "fallback");
});

test("storage adapter catches quota and access errors", () => {
  globalThis.localStorage = {
    getItem() { throw new Error("blocked"); },
    setItem() { throw new Error("quota"); },
  };
  assert.equal(writeJson("profile", {}), false);
  assert.equal(writeText("note", "x"), false);
  assert.deepEqual(readJson("profile", { safe: true }), { safe: true });
  assert.equal(readText("note", "safe"), "safe");
});

test("library detects duplicates by normalized name and platform", () => {
  const games = [{ id: "1", name: "Halo Infinite", platform: "xbox" }];
  assert.equal(isDuplicateGame(games, { name: " halo infinite ", platform: "xbox" }), true);
  assert.equal(isDuplicateGame(games, { name: "Halo Infinite", platform: "pc" }), false);
});

test("library adds games without mutating the original array", () => {
  const games = [{ id: "1", name: "Existing", platform: "pc" }];
  const result = addGame(games, { id: "2", name: "New", platform: "xbox" });
  assert.equal(result.added, true);
  assert.equal(result.games.length, 2);
  assert.equal(games.length, 1);
  assert.equal(addGame(games, { id: "3", name: " existing ", platform: "pc" }).reason, "duplicate");
});

test("library refuses games beyond the shared maximum without changing existing data", () => {
  const games = Array.from({ length: MAX_GAMES }, (_, index) => ({ id: String(index), name: `Game ${index}`, platform: "pc" }));
  const result = addGame(games, { id: "overflow", name: "One more", platform: "xbox" });
  assert.equal(result.added, false);
  assert.equal(result.reason, "limit");
  assert.equal(result.games, games);
  assert.equal(result.games.length, MAX_GAMES);
});

test("library removes only the requested game", () => {
  const games = [{ id: "1" }, { id: "2" }];
  assert.deepEqual(removeGameById(games, "1"), [{ id: "2" }]);
  assert.equal(games.length, 2);
});

test("library updates a game while preserving its identity", () => {
  const games = [{ id: "1", name: "Game", platform: "xbox", notes: "" }];
  const updated = updateGameById(games, "1", { notes: "Done", id: "changed" });
  assert.deepEqual(updated[0], { id: "1", name: "Game", platform: "xbox", notes: "Done" });
  assert.equal(games[0].notes, "");
});


test("profile model creates a normalized profile with an explicit timestamp", () => {
  const result = buildProfile({ name: "  Player Two ", bio: "  Ready  " }, "2026-12-30T12:00:00.000Z");
  assert.equal(result.valid, true);
  assert.deepEqual(result.value, { name: "Player Two", bio: "Ready", avatarStyle: "initials", avatarData: "", background: "graphite", updatedAt: "2026-12-30T12:00:00.000Z" });
});

test("profile model rejects invalid data without producing a saved profile", () => {
  const result = buildProfile({ name: " ", bio: "" }, "2026-12-30T12:00:00.000Z");
  assert.equal(result.valid, false);
  assert.equal("value" in result, false);
});

test("profile model accepts maximum supported name and bio lengths", () => {
  const result = buildProfile({ name: "N".repeat(40), bio: "B".repeat(300) });
  assert.equal(result.valid, true);
  assert.equal(result.value.name.length, 40);
  assert.equal(result.value.bio.length, 300);
  assert.equal(result.value.avatarStyle, "initials");
  assert.equal(result.value.background, "graphite");
});


test("library search matches game details, objectives, and achievements", () => {
  const games = [
    { id: "1", name: "Halo Infinite", platform: "xbox", progress: "In Bearbeitung", notes: "Campaign", objectives: [{ text: "Find the hidden signal" }], achievements: [{ name: "First contact" }] },
    { id: "2", name: "Stardew Valley", platform: "pc", progress: "Abgeschlossen", notes: "Farm", objectives: [{ text: "Plant parsnips" }], achievements: [{ name: "Green thumb" }] }
  ];
  assert.deepEqual(searchGames(games, "HALO").map(game => game.id), ["1"]);
  assert.deepEqual(searchGames(games, "xbox").map(game => game.id), ["1"]);
  assert.deepEqual(searchGames(games, "abgeschlossen").map(game => game.id), ["2"]);
  assert.deepEqual(searchGames(games, "farm").map(game => game.id), ["2"]);
  assert.deepEqual(searchGames(games, "hidden signal").map(game => game.id), ["1"]);
  assert.deepEqual(searchGames(games, "green thumb").map(game => game.id), ["2"]);
});

test("library search returns all games for an empty query and handles invalid input", () => {
  const games = [{ id: "1", name: "Halo" }];
  assert.deepEqual(searchGames(games, "   "), games);
  assert.notEqual(searchGames(games, ""), games);
  assert.deepEqual(searchGames(null, "halo"), []);
  assert.deepEqual(searchGames(games, "missing"), []);
});

test("game objectives add normalized unique goals", () => {
  const first = addObjective([], "  Finish campaign  ", "o1");
  assert.equal(first.added, true);
  assert.equal(first.objectives[0].text, "Finish campaign");
  assert.equal(addObjective(first.objectives, "finish CAMPAIGN", "o2").reason, "duplicate");
  assert.equal(addObjective(first.objectives, "   ").reason, "invalid");
  assert.equal(addObjective([], { text: "script" }).reason, "invalid");
});

test("game objectives enforce the per-game limit", () => {
  const objectives = Array.from({ length: MAX_OBJECTIVES_PER_GAME }, (_, index) => ({ id: String(index), text: `Goal ${index}` }));
  const result = addObjective(objectives, "One more");
  assert.equal(result.reason, "limit");
  assert.equal(result.objectives, objectives);
});

test("game objectives toggle completion without mutating source", () => {
  const items = [{ id: "o1", text: "Collect items", done: false }];
  const updated = toggleObjective(items, "o1", true);
  assert.equal(updated[0].done, true);
  assert.equal(items[0].done, false);
  assert.equal(toggleObjective(items, "o1", "false")[0].done, false);
});

test("game objective progress counts completed goals", () => {
  assert.deepEqual(getObjectiveProgress([{ done: true }, { done: false }, { done: true }]), { total: 3, completed: 2, percent: 67 });
  assert.deepEqual(getObjectiveProgress([]), { total: 0, completed: 0, percent: 0 });
});

test("manual achievements validate, add and reject duplicates", () => {
  const first = addAchievement([], "First Win", 25, "a1");
  assert.equal(first.added, true);
  assert.deepEqual(first.achievements[0], { id: "a1", name: "First Win", gamerscore: 25, unlocked: false, createdAt: first.achievements[0].createdAt });
  assert.equal(addAchievement(first.achievements, "first win", 10).reason, "duplicate");
  assert.equal(addAchievement(first.achievements, "", 10).reason, "invalid");
  assert.equal(addAchievement(first.achievements, "Bad score", 1001).reason, "invalid");
  assert.equal(addAchievement(first.achievements, "Fraction", 2.5).reason, "invalid");
  assert.equal(addAchievement(first.achievements, "Text score", "25").reason, "invalid");
  assert.equal(addAchievement(first.achievements, { name: "script" }, 25).reason, "invalid");
});

test("manual achievements enforce the per-game limit", () => {
  const achievements = Array.from({ length: MAX_ACHIEVEMENTS_PER_GAME }, (_, index) => ({ id: String(index), name: `Achievement ${index}`, gamerscore: 0 }));
  const result = addAchievement(achievements, "One more", 0);
  assert.equal(result.reason, "limit");
  assert.equal(result.achievements, achievements);
});

test("manual achievement toggling preserves source and calculates Gamerscore", () => {
  const items = [{ id: "a1", name: "Win", gamerscore: 20, unlocked: false }, { id: "a2", name: "Explore", gamerscore: 10, unlocked: true }];
  const updated = toggleAchievement(items, "a1", true);
  assert.equal(updated[0].unlocked, true);
  assert.equal(items[0].unlocked, false);
  assert.deepEqual(getAchievementProgress(updated), { total: 2, unlocked: 2, gamerscore: 30, unlockedGamerscore: 30, percent: 100 });
  assert.deepEqual(getAchievementProgress([]), { total: 0, unlocked: 0, gamerscore: 0, unlockedGamerscore: 0, percent: 0 });
  assert.equal(toggleAchievement(items, "a1", "false")[0].unlocked, false);
  assert.deepEqual(getAchievementProgress([{ gamerscore: "100", unlocked: true }, { gamerscore: 1001, unlocked: true }, { gamerscore: 25, unlocked: true }]), { total: 3, unlocked: 3, gamerscore: 25, unlockedGamerscore: 25, percent: 100 });
});


test("manual achievement removal deletes only the selected entry", () => {
  const items = [{ id: "a1", name: "Win" }, { id: "a2", name: "Explore" }];
  const remaining = removeAchievementById(items, "a1");
  assert.deepEqual(remaining, [{ id: "a2", name: "Explore" }]);
  assert.equal(items.length, 2);
  assert.deepEqual(removeAchievementById(null, "a1"), []);
});


import { addHistoryEvent, createHistoryEvent, filterHistoryEvents, MAX_HISTORY_EVENTS, updateHistoryEventTimestamp } from "../src/core/history.js";

test("gaming history validates events and normalizes timestamps", () => {
  const result = createHistoryEvent({
    title: "  Erfolg freigeschaltet  ",
    type: "achievement-unlocked",
    source: "manual",
    occurredAt: "2026-12-30T10:00:00+01:00",
    gameId: "game-1"
  }, "h1");
  assert.equal(result.valid, true);
  assert.equal(result.value.title, "Erfolg freigeschaltet");
  assert.equal(result.value.occurredAt, "2026-12-30T09:00:00.000Z");
  assert.equal(result.value.gameId, "game-1");
});

test("gaming history rejects invalid event type, source, title and date", () => {
  assert.equal(createHistoryEvent({ title: "x", type: "unknown" }).valid, false);
  assert.equal(createHistoryEvent({ title: "x", type: "note", source: "cloud" }).valid, false);
  assert.equal(createHistoryEvent({ title: " ", type: "note" }).valid, false);
  assert.equal(createHistoryEvent({ title: "x", type: "note", occurredAt: "not-a-date" }).valid, false);
});

test("gaming history rejects malformed types and inconsistent play-session durations", () => {
  assert.equal(createHistoryEvent(null).reason, "input");
  assert.equal(createHistoryEvent([]).reason, "input");
  assert.equal(createHistoryEvent({ title: {}, type: "note" }).reason, "title");
  assert.equal(createHistoryEvent({ title: "x", type: 7 }).reason, "type");
  assert.equal(createHistoryEvent({ title: "x", type: "note", source: 4 }).reason, "source");
  assert.equal(createHistoryEvent({ title: "x", type: "note", occurredAt: 123 }).reason, "date");
  assert.equal(createHistoryEvent({ title: "x", type: "note", gameId: "   " }).reason, "game-id");
  assert.equal(createHistoryEvent({ title: "x", type: "note", details: {} }).reason, "details");
  assert.equal(createHistoryEvent({ title: "x", type: "note", durationMinutes: 30 }).reason, "duration");
  assert.equal(createHistoryEvent({ title: "x", type: "play-session" }).reason, "duration");
  assert.equal(createHistoryEvent({ title: "x", type: "play-session", durationMinutes: 30 }).valid, true);
});

test("gaming history adds newest first and prevents duplicate keys", () => {
  const first = addHistoryEvent([], {
    title: "Erfolg freigeschaltet", type: "achievement-unlocked",
    source: "manual", occurredAt: "2026-12-29T10:00:00Z", dedupeKey: "game-1:achievement-1"
  }, "h1");
  const second = addHistoryEvent(first.events, {
    title: "Spiel hinzugefügt", type: "game-added",
    source: "manual", occurredAt: "2026-12-30T10:00:00Z"
  }, "h2");
  assert.equal(second.events[0].id, "h2");
  const duplicate = addHistoryEvent(second.events, {
    title: "Erfolg erneut erkannt", type: "achievement-unlocked",
    source: "screenshot", dedupeKey: "game-1:achievement-1"
  }, "h3");
  assert.equal(duplicate.added, false);
  assert.equal(duplicate.reason, "duplicate");
  assert.equal(second.events.length, 2);
});

test("gaming history filters by type, game, source and text", () => {
  const events = [
    { id: "1", type: "achievement-unlocked", gameId: "g1", source: "manual", title: "First Win", details: "Campaign", occurredAt: "2026-12-30T10:00:00.000Z" },
    { id: "2", type: "collectible-found", gameId: "g1", source: "screenshot", title: "Hidden package", details: "North area", occurredAt: "2026-12-30T11:00:00.000Z" },
    { id: "3", type: "note", gameId: "g2", source: "manual", title: "Remember", details: "", occurredAt: "2026-12-30T12:00:00.000Z" }
  ];
  assert.deepEqual(filterHistoryEvents(events, { type: "collectible-found" }).map(e => e.id), ["2"]);
  assert.deepEqual(filterHistoryEvents(events, { gameId: "g1", source: "manual" }).map(e => e.id), ["1"]);
  assert.deepEqual(filterHistoryEvents(events, { query: "north" }).map(e => e.id), ["2"]);
  assert.equal(filterHistoryEvents(events, { gameId: "missing" }).length, 0);
  assert.deepEqual(filterHistoryEvents(events, null), events);
});


import { createRankState, normalizeStoredRankState, getRankProgress, awardRankXp, prestigeRank } from "../src/core/ranks.js";


test("rank helpers safely normalize null, arrays and primitive input", () => {
  for (const invalid of [null, [], "rank", 42]) {
    assert.deepEqual(createRankState(invalid), { xp: 0, totalXp: 0, prestige: 0, awardedKeys: [] });
    assert.equal(getRankProgress(invalid).level, 1);
    assert.equal(prestigeRank(invalid).reason, "level-required");
  }
});

test("rank award keys are trimmed, deduplicated and reject blank values", () => {
  const normalized = createRankState({ xp: 50, totalXp: 50, awardedKeys: [" event:one ", "event:one", "", "   ", 7] });
  assert.deepEqual(normalized.awardedKeys, ["event:one"]);
  const awarded = awardRankXp(normalized, 25, " event:two ");
  assert.equal(awarded.awarded, true);
  assert.deepEqual(awarded.state.awardedKeys, ["event:one", "event:two"]);
  assert.equal(awardRankXp(awarded.state, 25, "event:two").reason, "duplicate");
  assert.equal(awardRankXp(awarded.state, 25, "   ").reason, "invalid");
});

test("rank progression starts at level one and calculates XP to next level", () => {
  assert.deepEqual(getRankProgress({}), { xp: 0, totalXp: 0, prestige: 0, awardedKeys: [], level: 1, currentLevelXp: 0, xpToNextLevel: 1000, progress: 0, maxLevel: 70, maxPrestige: 10, canPrestige: false, isPrestigeComplete: false, title: "Rekrut" });
  const progress = getRankProgress({ xp: 2450, totalXp: 2450 });
  assert.equal(progress.level, 3);
  assert.equal(progress.currentLevelXp, 450);
  assert.equal(progress.xpToNextLevel, 550);
  assert.equal(progress.progress, 45);
});

test("rank XP awards are validated and deduplicated by event key", () => {
  const first = awardRankXp(createRankState(), 100, "achievement:g1:a1");
  assert.equal(first.awarded, true);
  assert.equal(first.state.xp, 100);
  const duplicate = awardRankXp(first.state, 100, "achievement:g1:a1");
  assert.equal(duplicate.awarded, false);
  assert.equal(duplicate.reason, "duplicate");
  assert.equal(awardRankXp(first.state, -10, "bad").awarded, false);
});

test("rank caps at level 70 and prestige resets current XP but preserves lifetime XP", () => {
  const atMax = getRankProgress({ xp: 69000, totalXp: 69000 });
  assert.equal(atMax.level, 70);
  assert.equal(atMax.canPrestige, true);
  const result = prestigeRank(atMax);
  assert.equal(result.changed, true);
  assert.equal(result.state.prestige, 1);
  assert.equal(result.state.xp, 0);
  assert.equal(result.state.totalXp, 69000);
  assert.equal(prestigeRank({ xp: 1000 }).changed, false);
  assert.equal(prestigeRank({ xp: 69000, prestige: 10 }).reason, "prestige-limit");
});

test("rank title changes at the intended ten-level bands", () => {
  const cases = [
    [1, "Rekrut"], [9, "Rekrut"], [10, "Veteran"], [19, "Veteran"],
    [20, "Leutnant"], [29, "Leutnant"], [30, "Hauptmann"], [39, "Hauptmann"],
    [40, "Major"], [49, "Major"], [50, "Oberst"], [59, "Oberst"],
    [60, "Kommandant"], [70, "Kommandant"]
  ];
  for (const [level, title] of cases) {
    assert.equal(getRankProgress({ xp: (level - 1) * 1000 }).title, title);
  }
});

test("rank progression marks the final level and final prestige correctly", () => {
  const finalLevel = getRankProgress({ xp: 69000, totalXp: 69000, prestige: 9 });
  assert.equal(finalLevel.level, 70);
  assert.equal(finalLevel.progress, 100);
  assert.equal(finalLevel.canPrestige, true);
  const finalPrestige = getRankProgress({ xp: 69000, totalXp: 690000, prestige: 10 });
  assert.equal(finalPrestige.canPrestige, false);
  assert.equal(finalPrestige.isPrestigeComplete, true);
  assert.equal(prestigeRank(finalPrestige).reason, "prestige-limit");
});

test("stored rank normalization safely filters malformed XP state and bounds award keys", () => {
  assert.deepEqual(normalizeStoredRankState(null), { xp: 0, totalXp: 0, prestige: 0, awardedKeys: [] });
  assert.deepEqual(normalizeStoredRankState([]), { xp: 0, totalXp: 0, prestige: 0, awardedKeys: [] });
  const normalized = normalizeStoredRankState({
    xp: -1,
    totalXp: 12,
    prestige: 99,
    awardedKeys: ["achievement:one", "achievement:one", "  ", "x".repeat(181), 7]
  });
  assert.deepEqual(normalized, { xp: 0, totalXp: 12, prestige: 0, awardedKeys: ["achievement:one"] });
  const large = normalizeStoredRankState({
    xp: 1200, totalXp: 2200, prestige: 2,
    awardedKeys: Array.from({ length: 10001 }, (_, index) => "event:" + index)
  });
  assert.equal(large.awardedKeys.length, 2000);
  assert.equal(large.awardedKeys[0], "event:8001");
  assert.equal(large.awardedKeys.at(-1), "event:10000");
});

import { GAME_CATALOG, searchCatalog, findCatalogGame } from "../src/core/catalog.js";

test("game catalog searches known titles without changing the catalog", () => {
  assert.ok(GAME_CATALOG.length >= 10);
  assert.equal(searchCatalog("grand theft").some(game => game.name === "Grand Theft Auto V"), true);
  assert.equal(searchCatalog("not a real title").length, 0);
  assert.equal(searchCatalog("").length, 0);
});

test("game catalog ranks exact aliases and token matches ahead of loose substring matches", () => {
  const exact = searchCatalog("gta 5");
  assert.equal(exact[0].name, "Grand Theft Auto V");

  const tokenMatches = searchCatalog("duty warfare", 8);
  assert.ok(tokenMatches.length > 0);
  assert.equal(tokenMatches[0].name, "Call of Duty: Modern Warfare");

  const limited = searchCatalog("call of duty", 2);
  assert.equal(limited.length, 2);
  assert.equal(limited[0].name, "Call of Duty: Black Ops 6");
});

test("game catalog lookup is case-insensitive and returns supported platform metadata", () => {
  const game = findCatalogGame("  MINECRAFT ");
  assert.deepEqual(game.platforms, ["xbox", "playstation", "pc", "nintendo"]);
  assert.equal(findCatalogGame("unknown game"), null);
});

import { createScanBatch, addScanFiles, setScanDetection, getScanBatchSummary, removeScanItem, clearScanBatch, normalizeScanBatch } from "../src/core/smart-sync.js";

test("Smart Sync batch intake validates files and rejects duplicates", () => {
  const file = (name, type, size, lastModified = 1) => ({ name, type, size, lastModified });
  const first = file("progress.png", "image/png", 1200);
  const result = addScanFiles(createScanBatch("batch-1"), [first, first, file("bad.exe", "application/octet-stream", 20), file("huge.mp4", "video/mp4", 30 * 1024 * 1024)]);
  assert.equal(result.added, 1);
  assert.deepEqual(result.rejected.map(item => item.reason), ["duplicate", "type", "size"]);
  assert.deepEqual(getScanBatchSummary(result.batch), { total: 1, pending: 1, review: 0, confirmed: 0 });
});

test("Smart Sync stores detections for review but never auto-confirms them", () => {
  const result = addScanFiles(createScanBatch("batch-2"), [{ name: "clip.mp4", type: "video/mp4", size: 900, lastModified: 2 }]);
  const itemId = result.batch.items[0].id;
  const reviewed = setScanDetection(result.batch, itemId, { gameName: "Example", summary: "Possible progress", confidence: 1.4 });
  assert.equal(reviewed.items[0].status, "review");
  assert.equal(reviewed.items[0].detected.confidence, 1);
  assert.equal(getScanBatchSummary(reviewed).confirmed, 0);
  assert.equal(setScanDetection(reviewed, "missing", {}).items[0].status, "review");
});


test("Smart Sync removes one queued item and clears a batch", () => {
  const added = addScanFiles(createScanBatch("batch-3"), [
    { name: "one.png", type: "image/png", size: 100, lastModified: 1 },
    { name: "two.png", type: "image/png", size: 200, lastModified: 2 }
  ]);
  const remaining = removeScanItem(added.batch, added.batch.items[0].id);
  assert.deepEqual(remaining.items.map(item => item.name), ["two.png"]);
  assert.equal(added.batch.items.length, 2);
  assert.equal(clearScanBatch(remaining).items.length, 0);
  assert.equal(clearScanBatch(null).items.length, 0);
});


test("Smart Sync restores only safe metadata and drops invalid entries", () => {
  const restored = normalizeScanBatch({ id: "restore-1", createdAt: "2026-12-30T00:00:00Z", items: [
    { id: "ok", name: "screen.png", fingerprint: "screen.png:100:image/png:1", type: "image/png", size: 100, status: "pending" },
    { id: "bad", name: "evil.exe", fingerprint: "bad", type: "application/octet-stream", size: 100, status: "pending" }
  ] });
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0].name, "screen.png");
  assert.equal(normalizeScanBatch({}).items.length, 0);
});


test("Smart Sync restore drops duplicate IDs and file fingerprints", () => {
  const item = (id, name, fingerprint) => ({
    id, name, fingerprint, type: "image/png", size: 100, status: "pending"
  });
  const restored = normalizeScanBatch({
    id: "duplicates",
    items: [
      item("same-id", "first.png", "first"),
      item("same-id", "second.png", "second"),
      item("third", "copy.png", "first"),
      item("fourth", "valid.png", "valid")
    ]
  });
  assert.deepEqual(restored.items.map(entry => entry.name), ["first.png", "valid.png"]);
  assert.equal(new Set(restored.items.map(entry => entry.id)).size, 2);
  assert.equal(new Set(restored.items.map(entry => entry.fingerprint)).size, 2);
});

test("Smart Sync restore trims metadata and rejects blank normalized values", () => {
  const restored = normalizeScanBatch({
    items: [
      { id: "  item-1  ", name: "  screenshot.png  ", fingerprint: "  file-a  ", type: "image/png", size: 100, status: "pending" },
      { id: "item-2", name: "   ", fingerprint: "file-b", type: "image/png", size: 100, status: "pending" },
      { id: "item-3", name: "clip.png", fingerprint: "   ", type: "image/png", size: 100, status: "pending" },
      { id: "item-4", name: "copy.png", fingerprint: "file-a", type: "image/png", size: 100, status: "pending" }
    ]
  });
  assert.deepEqual(restored.items.map(({ id, name, fingerprint }) => ({ id, name, fingerprint })), [
    { id: "item-1", name: "screenshot.png", fingerprint: "file-a" }
  ]);
});

test("Smart Sync assigns unique IDs after removing an item", () => {
  const first = addScanFiles(createScanBatch("batch-unique"), [
    { name: "one.png", type: "image/png", size: 100, lastModified: 1 },
    { name: "two.png", type: "image/png", size: 200, lastModified: 2 },
    { name: "three.png", type: "image/png", size: 300, lastModified: 3 }
  ]).batch;
  const reduced = removeScanItem(first, "scan-item-1");
  const added = addScanFiles(reduced, [{ name: "four.png", type: "image/png", size: 400, lastModified: 4 }]).batch;
  assert.equal(new Set(added.items.map(item => item.id)).size, 3);
  assert.deepEqual(added.items.map(item => item.id), ["scan-item-2", "scan-item-3", "scan-item-4"]);
});

import { validateAuthInput, getAuthErrorMessage } from "../src/core/auth.js";

test("authentication input normalizes email and validates password confirmation", () => {
  assert.deepEqual(validateAuthInput({ email: "  PLAYER@Example.com  ", password: "securepass", confirmPassword: "securepass" }), {
    valid: true, email: "player@example.com"
  });
  assert.equal(validateAuthInput({ email: "not-an-email", password: "securepass" }).valid, false);
  assert.equal(validateAuthInput({ email: "player@example.com", password: "short" }).valid, false);
  assert.equal(validateAuthInput({ email: "player@example.com", password: "securepass", confirmPassword: "different" }).valid, false);
  assert.equal(validateAuthInput({ email: "player@example.com", password: "securepass", confirmPassword: "" }).valid, false);
});

test("authentication errors are translated without exposing raw server details", () => {
  assert.equal(getAuthErrorMessage({ code: "invalid_credentials" }), "E-Mail-Adresse oder Passwort ist nicht korrekt.");
  assert.equal(getAuthErrorMessage({ code: "email_not_confirmed" }), "Bitte bestätige zuerst deine E-Mail-Adresse. Wir können dir die Bestätigung erneut senden.");
  assert.equal(getAuthErrorMessage({ message: "internal database detail" }), "Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es später erneut.");
});


import { buildCloudSyncPreview } from "../src/core/cloud-mapping.js";

test("cloud mapping preview preserves local IDs and maps objectives without uploading", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  const cloudGameId = "22222222-2222-4222-8222-222222222222";
  const result = buildCloudSyncPreview({
    userId,
    profile: { name: "Player", bio: "Hallo", avatarStyle: "crown", background: "graphite", avatarData: "data:image/png;base64,abc" },
    rank: { xp: 125, totalXp: 125, prestige: 0 },
    games: [{ id: "local-game-1", name: "Example", platform: "xbox", objectives: [{ id: "obj-1", text: "Finish", done: true }], achievements: [{ id: "ach-1", name: "Win", unlocked: false }] }],
    history: [{ id: "h1", title: "Ziel erledigt", type: "objective-completed", source: "manual", occurredAt: "2026-12-30T10:00:00Z", gameId: "local-game-1" }],
    gameIdMap: { "local-game-1": cloudGameId }
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.user_games[0].id, cloudGameId);
  assert.equal(result.preview.user_games[0].game_data.localId, "local-game-1");
  assert.deepEqual(result.preview.game_progress.map(row => [row.item_type, row.item_key, row.state]), [
    ["objective", "obj-1", "completed"], ["achievement", "ach-1", "unknown"]
  ]);
  assert.equal(result.preview.game_history[0].user_game_id, cloudGameId);
  assert.equal(result.preview.player_profiles[0].profile_data.rank.xp, 125);
  assert.equal(result.preview.player_profiles[0].profile_data.avatarData, undefined);
  assert.ok(result.warnings.some(warning => warning.includes("Profilbild")));
  assert.deepEqual(result.preview.xp_ledger, []);
});

test("cloud mapping preview refuses missing user or stable game UUIDs", () => {
  const result = buildCloudSyncPreview({
    profile: {}, games: [{ id: "local-1", name: "Example", platform: "pc" }],
    history: [], gameIdMap: {}
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes("Benutzer-ID")));
  assert.ok(result.errors.some(error => error.includes("stabile Cloud-UUID")));
  assert.equal("preview" in result, false);
});


test("cloud mapping preview omits a missing profile and rejects invalid game rows", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  const cloudGameId = "22222222-2222-4222-8222-222222222222";
  const result = buildCloudSyncPreview({
    userId, games: [{ id: "local-1", name: " ", platform: "xbox" }],
    history: [], gameIdMap: { "local-1": cloudGameId }
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.includes("gültigen Namen")));
  assert.equal("preview" in result, false);
});

test("cloud mapping preview does not emit a profile row when no profile exists", () => {
  const result = buildCloudSyncPreview({
    userId: "11111111-1111-4111-8111-111111111111",
    games: [], history: []
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.preview.player_profiles, []);
});


import { buildStableGameIdMap } from "../src/core/cloud-game-ids.js";

test("cloud game ID mapping preserves existing UUIDs and adds stable IDs for new games", () => {
  const games = [{ id: "local-1" }, { id: "local-2" }];
  const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
  const first = buildStableGameIdMap(games, {}, () => ids.shift());
  assert.equal(first.valid, true);
  assert.equal(first.added, 2);
  assert.equal(first.map["local-1"], "11111111-1111-4111-8111-111111111111");
  assert.equal(first.map["local-2"], "22222222-2222-4222-8222-222222222222");
  const second = buildStableGameIdMap([...games, { id: "local-3" }], first.map, () => "33333333-3333-4333-8333-333333333333");
  assert.equal(second.valid, true);
  assert.equal(second.added, 1);
  assert.equal(second.map["local-1"], first.map["local-1"]);
  assert.equal(second.map["local-2"], first.map["local-2"]);
  assert.equal(second.map["local-3"], "33333333-3333-4333-8333-333333333333");
});

test("cloud game ID mapping rejects invalid or duplicate stored UUIDs", () => {
  const duplicate = "11111111-1111-4111-8111-111111111111";
  const result = buildStableGameIdMap([{ id: "local-1" }], { old: duplicate, other: duplicate }, () => "22222222-2222-4222-8222-222222222222");
  assert.equal(result.valid, false);
  assert.match(result.errors[0], /ungültig|doppelte/);
});

test("cloud game ID mapping rejects missing local IDs and invalid UUID generation", () => {
  assert.equal(buildStableGameIdMap([{ name: "No ID" }], {}, () => "bad").valid, false);
  assert.equal(buildStableGameIdMap([{ id: "local-1" }], {}, () => "bad").valid, false);
});


import { prepareAndStoreCloudGameIds, CLOUD_GAME_ID_MAP_KEY } from "../src/core/cloud-game-id-storage.js";

test("cloud game ID storage creates and persists stable IDs only when explicitly called", () => {
  const values = installStorage();
  const ids = [
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
  ];
  let index = 0;
  const first = prepareAndStoreCloudGameIds([{ id: "local-1" }, { id: "local-2" }], globalThis.localStorage, () => ids[index++]);
  assert.equal(first.valid, true);
  assert.equal(first.stored, true);
  assert.equal(first.added, 2);
  assert.deepEqual(JSON.parse(values.get(CLOUD_GAME_ID_MAP_KEY)), first.map);

  const second = prepareAndStoreCloudGameIds([{ id: "local-1" }, { id: "local-2" }], globalThis.localStorage, () => {
    throw new Error("must not create another ID");
  });
  assert.equal(second.valid, true);
  assert.equal(second.stored, false);
  assert.deepEqual(second.map, first.map);
});

test("cloud game ID storage refuses damaged mappings without overwriting them", () => {
  const values = installStorage({ [CLOUD_GAME_ID_MAP_KEY]: "{broken" });
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], globalThis.localStorage);
  assert.equal(result.valid, false);
  assert.equal(values.get(CLOUD_GAME_ID_MAP_KEY), "{broken");
});

test("cloud game ID storage does not write when UUID creation fails", () => {
  const values = installStorage();
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], globalThis.localStorage, () => "invalid");
  assert.equal(result.valid, false);
  assert.equal(values.has(CLOUD_GAME_ID_MAP_KEY), false);
});


import { prepareLocalCloudPreview } from "../src/core/cloud-preview.js";

test("local cloud preview prepares stable IDs and returns rows without uploading", () => {
  const values = installStorage();
  const result = prepareLocalCloudPreview({
    userId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    profile: { name: "Player" },
    games: [{ id: "local-game", name: "Example Game", platform: "xbox", objectives: [{ id: "goal-1", done: true }] }],
    history: [{ title: "Game added", type: "game-added", source: "manual", occurredAt: "2026-12-30T10:00:00Z", gameId: "local-game" }]
  }, globalThis.localStorage, () => "dddddddd-dddd-4ddd-8ddd-dddddddddddd");

  assert.equal(result.valid, true);
  assert.equal(result.mapping.added, 1);
  assert.equal(result.preview.user_games[0].id, "dddddddd-dddd-4ddd-8ddd-dddddddddddd");
  assert.equal(result.preview.game_progress[0].item_key, "goal-1");
  assert.equal(result.preview.game_history[0].user_game_id, "dddddddd-dddd-4ddd-8ddd-dddddddddddd");
  assert.ok(values.has(CLOUD_GAME_ID_MAP_KEY));
  assert.deepEqual(result.preview.xp_ledger, []);
  assert.deepEqual(result.preview.coin_ledger, []);
});

test("local cloud preview refuses invalid account IDs before creating stable mappings", () => {
  const values = installStorage();
  const result = prepareLocalCloudPreview({
    userId: "not-a-uuid",
    games: [{ id: "local-game", name: "Example Game", platform: "xbox" }]
  }, globalThis.localStorage, () => "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");

  assert.equal(result.valid, false);
  assert.equal(values.has(CLOUD_GAME_ID_MAP_KEY), false);
  assert.match(result.errors.join(" "), /Benutzer-ID/);
});


test("rank XP awards refuse safe-integer overflow without changing state", () => {
  const state = { xp: Number.MAX_SAFE_INTEGER - 5, totalXp: Number.MAX_SAFE_INTEGER - 5, prestige: 0, awardedKeys: [] };
  const result = awardRankXp(state, 10, "overflow:event");
  assert.equal(result.awarded, false);
  assert.equal(result.reason, "limit");
  assert.deepEqual(result.state, state);
});


test("objectives and achievements receive unique IDs when timestamps collide", () => {
  const objectiveFirst = addObjective([], "First", "same-id");
  const objectiveSecond = addObjective(objectiveFirst.objectives, "Second", "same-id");
  assert.deepEqual(objectiveSecond.objectives.map(item => item.id), ["same-id", "same-id-2"]);
  const achievementFirst = addAchievement([], "First", 10, "same-id");
  const achievementSecond = addAchievement(achievementFirst.achievements, "Second", 20, "same-id");
  assert.deepEqual(achievementSecond.achievements.map(item => item.id), ["same-id", "same-id-2"]);
});


test("gaming history filters out malformed backup entries before rendering", () => {
  const events = [
    null,
    { title: "Missing date", type: "note", source: "manual" },
    { title: "Bad type", type: "other", source: "manual", occurredAt: "2026-12-30T10:00:00Z" },
    { title: "Valid note", type: "note", source: "manual", occurredAt: "2026-12-30T10:00:00Z" }
  ];
  assert.deepEqual(filterHistoryEvents(events).map(event => event.title), ["Valid note"]);
});


test("game library sorting supports newest, alphabetical and progress order without mutation", () => {
  const games = [
    { id: "old", name: "Zelda", progress: "Abgeschlossen", addedAt: "2026-01-01T10:00:00Z" },
    { id: "new", name: "Halo", progress: "In Arbeit", addedAt: "2026-12-30T10:00:00Z" },
    { id: "middle", name: "Apex", progress: "Nicht begonnen", addedAt: "2026-06-01T10:00:00Z" }
  ];
  assert.deepEqual(sortGames(games).map(game => game.id), ["new", "middle", "old"]);
  assert.deepEqual(sortGames(games, "name").map(game => game.id), ["middle", "new", "old"]);
  assert.deepEqual(sortGames(games, "status").map(game => game.id), ["new", "middle", "old"]);
  assert.deepEqual(games.map(game => game.id), ["old", "new", "middle"]);
});


test("expanded game catalog includes a broad cross-platform selection", () => {
  assert.ok(GAME_CATALOG.length >= 90);
  assert.ok(GAME_CATALOG.some(game => game.name === "Battlefield 6"));
  assert.ok(GAME_CATALOG.some(game => game.name === "Animal Crossing: New Horizons"));
  assert.ok(GAME_CATALOG.some(game => game.name === "God of War Ragnarök"));
});

test("game catalog resolves common abbreviations and alternate spellings", () => {
  assert.equal(findCatalogGame("GTA 6").name, "Grand Theft Auto VI");
  assert.equal(findCatalogGame("MW3").name, "Call of Duty: Modern Warfare III");
  assert.equal(findCatalogGame("Pokemon Arceus").name, "Pokémon Legends: Arceus");
  assert.equal(findCatalogGame("God of War Ragnarok").name, "God of War Ragnarök");
  assert.equal(findCatalogGame("RDR2").name, "Red Dead Redemption 2");
});

test("game catalog search ranks exact aliases and ignores accents and punctuation", () => {
  assert.equal(searchCatalog("gta 5")[0].name, "Grand Theft Auto V");
  assert.equal(searchCatalog("pokemon")[0].name.startsWith("Pokémon"), true);
  assert.equal(searchCatalog("rainbow six").some(game => game.name.includes("Rainbow Six")), true);
  assert.equal(searchCatalog("mw", 1)[0].name, "Call of Duty: Modern Warfare");
});

test("game catalog search limit is bounded and entries are immutable", () => {
  assert.ok(searchCatalog("a", 100).length <= 20);
  assert.equal(searchCatalog("a", 0).length, 1);
  assert.equal(Object.isFrozen(GAME_CATALOG), true);
  assert.equal(Object.isFrozen(GAME_CATALOG[0].platforms), true);
});


test("game cover validation accepts empty and safe image data URLs", () => {
  assert.deepEqual(validateGameCover(""), { valid: true, value: "" });
  assert.equal(validateGameCover("data:image/png;base64,aGVsbG8=").valid, true);
  assert.equal(validateGameCover("data:image/jpeg;base64,aGVsbG8=").valid, true);
  assert.equal(validateGameCover("data:image/webp;base64,aGVsbG8=").valid, true);
});

test("game cover validation rejects unsafe, malformed and oversized image data", () => {
  assert.equal(validateGameCover("https://example.test/cover.png").valid, false);
  assert.equal(validateGameCover("data:image/svg+xml;base64,PHN2Zz4=").valid, false);
  assert.equal(validateGameCover("data:image/png;base64,not base64").valid, false);
  assert.equal(validateGameCover("data:image/png;base64," + "A".repeat(500001)).valid, false);
});


test("backup validation accepts a supported minimal backup", () => {
  assert.equal(validateBackup({ product: "Gamer Place", backupVersion: 1, data: { "gamer-place-demo-games": [] } }).valid, true);
});

test("backup validation accepts valid playtime and rejects invalid playtime", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-games": [{ id: "g1", name: "Game", platform: "xbox", playtimeMinutes: 125 }] } }).valid, true);
  for (const playtimeMinutes of [-1, 1.5, "120", 10000001, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-games": [{ id: "g1", name: "Game", platform: "xbox", playtimeMinutes }] } }).valid, false);
  }
});

test("backup validation rejects invalid profile fields and oversized profile images", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-profile": { name: "Player", bio: "Ready", avatarStyle: "ghost", background: "forest" } } }).valid, true);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-profile": { name: " ", bio: "" } } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-profile": { name: "Player", bio: "x".repeat(301) } } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-profile": { name: "Player", avatarData: "data:image/png;base64,!" } } }).valid, false);
});

test("backup validation rejects malformed Smart Sync metadata", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  const validItem = { id: "scan-1", name: "shot.png", fingerprint: "shot.png:100:image/png:1", type: "image/png", size: 100, status: "pending" };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-smart-sync-batch": { id: "batch-1", items: [validItem] } } }).valid, true);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-smart-sync-batch": { id: "batch-1", items: [{ ...validItem, name: " " }] } } }).valid, false);
  const overLimit = Array.from({ length: 31 }, (_, index) => ({ ...validItem, id: `scan-${index + 1}`, fingerprint: `shot-${index + 1}.png:100:image/png:1` }));
  assert.equal(validateBackup({ ...base, data: { "gamer-place-smart-sync-batch": { id: "batch-1", items: overLimit } } }).valid, false);
  const caseVariantDuplicate = [{ ...validItem, fingerprint: "SHOT.PNG:100:IMAGE/PNG:1" }, { ...validItem, id: "scan-2", fingerprint: "shot.png:100:image/png:1" }];
  assert.equal(validateBackup({ ...base, data: { "gamer-place-smart-sync-batch": { id: "batch-1", items: caseVariantDuplicate } } }).valid, false);
});

test("backup validation rejects unknown data keys and duplicate or malformed games", () => {
  const base = { product: "Gamer Place", backupVersion: 1, data: {} };
  assert.equal(validateBackup({ ...base, data: { unexpected: true } }).valid, false);
  const duplicate = { "gamer-place-demo-games": [
    { id: "same", name: "Game One", platform: "xbox" },
    { id: "same", name: "Game Two", platform: "pc" }
  ] };
  assert.equal(validateBackup({ ...base, data: duplicate }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-games": [{ id: "1", name: "Game", platform: "unknown" }] } }).valid, false);
});

test("backup validation rejects excessive history and feedback collections", () => {
  const base = { product: "Gamer Place", backupVersion: 1, data: {} };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-history": Array(10001).fill({}) } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-feedback": Array(1001).fill({}) } }).valid, false);
});


test("gaming history validates stable event and game identifiers", () => {
  assert.equal(createHistoryEvent({ title: "Note", type: "note" }, "").valid, false);
  assert.equal(createHistoryEvent({ title: "Note", type: "note", gameId: 7 }, "h1").valid, false);
  assert.equal(createHistoryEvent({ title: "Note", type: "note", gameId: "x".repeat(121) }, "h1").valid, false);
  assert.equal(createHistoryEvent({ title: "Note", type: "note" }, "x".repeat(181)).valid, false);
});

test("gaming history refuses additions after its safe event limit", () => {
  const events = Array.from({ length: MAX_HISTORY_EVENTS }, (_, index) => ({ id: String(index) }));
  const result = addHistoryEvent(events, { title: "New event", type: "note" }, "last");
  assert.equal(result.added, false);
  assert.equal(result.reason, "limit");
  assert.equal(result.events, events);
});


test("backup validation rejects malformed gaming history records", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-history": [{ id: "bad", title: "No type", source: "manual" }] } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-history": [{ id: "h1", title: "Valid note", type: "note", source: "manual", occurredAt: "2026-12-30T10:00:00Z", gameId: null, dedupeKey: null, details: "" }] } }).valid, true);
});



test("gaming history accepts dedicated play-session events and filters them", () => {
  const session = addHistoryEvent([], { type: "play-session", title: "Spielzeit erfasst: Testspiel", details: "90 Minuten hinzugefügt · Gesamt 1 Std. 30 Min.", gameId: "g1", durationMinutes: 90 }, "session-1");
  assert.equal(session.added, true);
  assert.equal(filterHistoryEvents(session.events, { type: "play-session" }).length, 1);
  assert.equal(filterHistoryEvents(session.events, { type: "note" }).length, 0);
  assert.equal(session.events[0].durationMinutes, 90);
  assert.equal(addHistoryEvent([], { type: "play-session", title: "Bad duration", durationMinutes: 1441 }, "bad").added, false);
});


test("per-game session history returns up to 50 newest valid sessions", () => {
  const history = Array.from({ length: 60 }, (_, index) => ({
    id: `session-${index}`, type: "play-session", gameId: "g1",
    title: `Sitzung ${index}`, durationMinutes: 30,
    occurredAt: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString()
  }));
  history.push({ id: "wrong-game", type: "play-session", gameId: "g2", durationMinutes: 60, occurredAt: "2026-01-03T00:00:00.000Z" });
  history.push({ id: "invalid", type: "play-session", gameId: "g1", durationMinutes: 0, occurredAt: "2026-01-04T00:00:00.000Z" });
  const sessions = getGamePlaySessions(history, "g1", 50);
  assert.equal(sessions.length, 50);
  assert.equal(sessions[0].id, "session-59");
  assert.equal(sessions.at(-1).id, "session-10");
  assert.equal(getGamePlaySessions(history, "g1", 0).length, 0);
});

test("gaming statistics aggregate game status, objectives, achievements and platforms", () => {
  const stats = buildGamingStats([
    { id:"a",platform:"xbox",progress:"In Arbeit",playtimeMinutes:95,objectives:[{done:true},{done:false}],achievements:[{gamerscore:50,unlocked:true},{gamerscore:100,unlocked:false}] },
    { id:"b",platform:"pc",progress:"Abgeschlossen",playtimeMinutes:125,objectives:[{done:true}],achievements:[{gamerscore:25,unlocked:true}] },
    { id:"c",platform:"xbox",progress:"Nicht begonnen" }
  ], []);
  assert.equal(stats.totalGames,3);
  assert.equal(stats.inProgress,1);
  assert.equal(stats.completed,1);
  assert.equal(stats.notStarted,1);
  assert.equal(stats.totalObjectives,3);
  assert.equal(stats.completedObjectives,2);
  assert.equal(stats.objectivePercent,67);
  assert.equal(stats.totalAchievements,3);
  assert.equal(stats.unlockedAchievements,2);
  assert.equal(stats.unlockedGamerscore,75);
  assert.equal(stats.totalGamerscore,175);
  assert.equal(stats.totalPlaytimeMinutes,220);
  assert.equal(stats.playSessions,0);
  assert.equal(stats.totalPlaytimeHours,3);
  assert.equal(stats.remainingPlaytimeMinutes,40);
  assert.equal(stats.achievementPercent,67);
  assert.deepEqual(stats.platforms.map(item=>[item.name,item.count]),[["Xbox",2],["PC",1]]);
});

test("gaming statistics ignore malformed sessions and invalid gamerscore values", () => {
  const games = [{ id: "g1", name: "Halo", achievements: [
    { gamerscore: 100, unlocked: true }, { gamerscore: "200", unlocked: true },
    { gamerscore: 2.5, unlocked: true }, { gamerscore: -10, unlocked: true },
    { gamerscore: 1001, unlocked: true }, { gamerscore: 50, unlocked: false }
  ] }];
  const history = [
    { type: "play-session", gameId: "g1", durationMinutes: 60, occurredAt: new Date().toISOString() },
    { type: "play-session", gameId: "g1", durationMinutes: 60, occurredAt: 123 },
    { type: "play-session", gameId: 7, durationMinutes: 60, occurredAt: new Date().toISOString() },
    { type: "play-session", gameId: "g1", durationMinutes: 1441, occurredAt: new Date().toISOString() }
  ];
  const stats = buildGamingStats(games, history);
  assert.equal(stats.totalGamerscore, 150);
  assert.equal(stats.unlockedGamerscore, 100);
  assert.equal(stats.unlockedAchievements, 5);
  assert.equal(stats.playSessions, 1);
  assert.equal(stats.sessionMinutes, 60);
  assert.equal(stats.topPlayedGames.length, 1);
  assert.equal(stats.topPlayedGames[0].sessions, 1);
});

test("per-game session history rejects non-string identifiers and timestamps", () => {
  const history = [
    { id: "valid", type: "play-session", gameId: "g1", title: "Valid", durationMinutes: 30, occurredAt: "2026-01-01T10:00:00.000Z" },
    { id: "numeric-date", type: "play-session", gameId: "g1", title: "Bad date", durationMinutes: 30, occurredAt: 123 },
    { id: "numeric-id", type: "play-session", gameId: "g1", title: 7, durationMinutes: 30, occurredAt: "2026-01-01T10:00:00.000Z" },
    { id: "numeric-game", type: "play-session", gameId: 1, title: "Wrong ID", durationMinutes: 30, occurredAt: "2026-01-01T10:00:00.000Z" }
  ];
  assert.deepEqual(getGamePlaySessions(history, "g1").map(event => event.id), ["valid"]);
  assert.deepEqual(getGamePlaySessions(history, 1), []);
});

test("most-played games include latest session timestamp and average duration", () => {
  const games = [{ id:"g1", name:"Halo" }, { id:"g2", name:"Forza" }];
  const history = [
    { type:"play-session", gameId:"g1", durationMinutes:60, occurredAt:"2026-12-29T18:00:00.000Z" },
    { type:"play-session", gameId:"g1", durationMinutes:90, occurredAt:"2026-12-30T20:30:00.000Z" },
    { type:"play-session", gameId:"g2", durationMinutes:45, occurredAt:"2026-12-28T10:00:00.000Z" }
  ];
  const stats = buildGamingStats(games, history);
  assert.equal(stats.topPlayedGames[0].name, "Halo");
  assert.equal(stats.topPlayedGames[0].minutes, 150);
  assert.equal(stats.topPlayedGames[0].averageMinutes, 75);
  assert.equal(stats.topPlayedGames[0].lastPlayedAt, "2026-12-30T20:30:00.000Z");
  assert.equal(stats.topPlayedGames[1].averageMinutes, 45);
});

test("gaming statistics aggregate structured play-session durations", () => {
  const stats = buildGamingStats([], [
    { type: "play-session", durationMinutes: 90, occurredAt: new Date().toISOString() },
    { type: "play-session", durationMinutes: 30, occurredAt: new Date().toISOString() },
    { type: "play-session", durationMinutes: 1441, occurredAt: new Date().toISOString() },
    { type: "note", durationMinutes: 60, occurredAt: new Date().toISOString() }
  ]);
  assert.equal(stats.playSessions, 2);
  assert.equal(stats.sessionMinutes, 120);
  assert.equal(stats.sessionHours, 2);
  assert.equal(stats.sessionRemainingMinutes, 0);
  assert.equal(stats.averageSessionMinutes, 60);
});

test("gaming statistics tolerate missing data and do not mutate source arrays", () => {
  const games=[{id:"x",platform:"xbox",progress:"Unknown",playtimeMinutes:"bad",objectives:"bad",achievements:null}];
  const stats=buildGamingStats(games,[{occurredAt:"not-a-date"}]);
  assert.equal(stats.totalGames,1);
  assert.equal(stats.notStarted,1);
  assert.equal(stats.totalObjectives,0);
  assert.equal(stats.totalAchievements,0);
  assert.equal(stats.totalPlaytimeMinutes,0);
  assert.equal(stats.totalPlaytimeHours,0);
  assert.equal(stats.playSessions,0);
  assert.equal(stats.sessionMinutes,0);
  assert.equal(stats.activeDays,0);
  assert.equal(stats.completionPercent,0);
  assert.deepEqual(games[0].objectives,"bad");
});


test("gaming statistics build a seven-day play-session activity timeline", () => {
  const now = Date.now();
  const stats = buildGamingStats([], [
    { type:"play-session", durationMinutes:45, occurredAt:new Date(now).toISOString() },
    { type:"play-session", durationMinutes:30, occurredAt:new Date(now - 86400000).toISOString() },
    { type:"note", durationMinutes:90, occurredAt:new Date(now).toISOString() },
    { type:"play-session", durationMinutes:60, occurredAt:new Date(now - 9 * 86400000).toISOString() }
  ]);
  assert.equal(stats.weeklyPlayActivity.length, 7);
  assert.equal(stats.weeklyPlayActivity[6].minutes, 45);
  assert.equal(stats.weeklyPlayActivity[6].sessions, 1);
  assert.equal(stats.weeklyPlayActivity[5].minutes, 30);
  assert.equal(stats.weeklyPlayActivity.reduce((sum, day) => sum + day.minutes, 0), 75);
  assert.equal(stats.weeklyPlayActivity.reduce((sum, day) => sum + day.sessions, 0), 2);
});



test("gaming statistics rank the five most-played games by recorded session minutes", () => {
  const games = [{id:"g1",name:"Halo"},{id:"g2",name:"Forza"},{id:"g3",name:"Minecraft"}];
  const history = [
    {type:"play-session",gameId:"g1",durationMinutes:45,occurredAt:"2026-12-29T10:00:00.000Z"},
    {type:"play-session",gameId:"g2",durationMinutes:90,occurredAt:"2026-12-29T11:00:00.000Z"},
    {type:"play-session",gameId:"g1",durationMinutes:30,occurredAt:"2026-12-30T10:00:00.000Z"},
    {type:"play-session",gameId:"missing",durationMinutes:500,occurredAt:"2026-12-30T11:00:00.000Z"},
    {type:"note",gameId:"g3",durationMinutes:999,occurredAt:"2026-12-30T12:00:00.000Z"}
  ];
  const stats = buildGamingStats(games,history);
  assert.deepEqual(stats.topPlayedGames.map(game => ({name:game.name,sessions:game.sessions,minutes:game.minutes})),[
    {name:"Forza",sessions:1,minutes:90},{name:"Halo",sessions:2,minutes:75}
  ]);
});


test("game hub session history returns newest valid sessions for only the selected game", () => {
  const history = [
    { id:"old", type:"play-session", gameId:"g1", title:"Old session", occurredAt:"2026-12-01T10:00:00Z", durationMinutes:45 },
    { id:"other", type:"play-session", gameId:"g2", title:"Other game", occurredAt:"2026-12-30T10:00:00Z", durationMinutes:90 },
    { id:"new", type:"play-session", gameId:"g1", title:"New session", occurredAt:"2026-12-30T20:00:00Z", durationMinutes:60 },
    { id:"bad", type:"play-session", gameId:"g1", occurredAt:"invalid", durationMinutes:30 },
    { id:"note", type:"note", gameId:"g1", occurredAt:"2026-12-31T10:00:00Z", durationMinutes:20 }
  ];
  const stats = buildGamingStats([{ id:"g1", name:"Game" }, { id:"g2", name:"Other" }], history);
  assert.equal(stats.playSessions, 3);
  assert.equal(stats.sessionMinutes, 195);
  assert.equal(stats.topPlayedGames.find(game => game.id === "g1").sessions, 2);
  assert.deepEqual(getGamePlaySessions(history,"g1").map(item=>item.id),["new","old"]);
  assert.deepEqual(getGamePlaySessions(history,"g1",1).map(item=>item.id),["new"]);
  assert.deepEqual(getGamePlaySessions(history,"missing"),[]);
});

test("weekly gaming activity uses local calendar dates", () => {
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const stats = buildGamingStats([], [
    { type:"play-session", durationMinutes:40, occurredAt:new Date(today.getTime()).toISOString() },
    { type:"play-session", durationMinutes:25, occurredAt:new Date(yesterday.getTime()).toISOString() }
  ]);
  assert.equal(stats.weeklyPlayActivity[6].date, [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-"));
  assert.equal(stats.weeklyPlayActivity[6].minutes, 40);
  assert.equal(stats.weeklyPlayActivity[5].minutes, 25);
});



test("weekly gaming activity includes the full first local calendar day across daylight-saving boundaries", () => {
  const now = new Date();
  const firstDay = new Date(now);
  firstDay.setHours(0, 0, 0, 0);
  firstDay.setDate(firstDay.getDate() - 6);
  const stats = buildGamingStats([], [
    { type:"play-session", durationMinutes:35, occurredAt:firstDay.toISOString() }
  ]);
  assert.equal(stats.weeklyPlayActivity[0].date, [firstDay.getFullYear(), String(firstDay.getMonth() + 1).padStart(2, "0"), String(firstDay.getDate()).padStart(2, "0")].join("-"));
  assert.equal(stats.weeklyPlayActivity[0].minutes, 35);
});


test("backup validation caps scan-map groups, total pins and cloud ID mappings", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  const pin = { x: 0.5, y: 0.5, label: "Fundort" };
  const tooManyPins = Object.fromEntries(Array.from({ length: 21 }, (_, index) => [`map-${index}`, Array(500).fill(pin)]));
  assert.equal(validateBackup({ ...base, data: { "gamer-place-scan-map-pins": tooManyPins } }).valid, false);
  const tooManyGroups = Object.fromEntries(Array.from({ length: 2001 }, (_, index) => [`map-${index}`, []]));
  assert.equal(validateBackup({ ...base, data: { "gamer-place-scan-map-pins": tooManyGroups } }).valid, false);
  const tooManyMappings = Object.fromEntries(Array.from({ length: 2001 }, (_, index) => [`game-${index}`, "123e4567-e89b-42d3-a456-426614174000"]));
  assert.equal(validateBackup({ ...base, data: { "gamer-place-cloud-game-id-map": tooManyMappings } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-cloud-game-id-map": { ["x".repeat(121)]: "123e4567-e89b-42d3-a456-426614174000" } } }).valid, false);
  for (const localId of ["__proto__", "prototype", "constructor", " "]) {
    const mapping = JSON.parse(JSON.stringify({ [localId]: "123e4567-e89b-42d3-a456-426614174000" }));
    assert.equal(validateBackup({ ...base, data: { "gamer-place-cloud-game-id-map": mapping } }).valid, false, localId);
  }
});


test("backup validation rejects duplicate gaming history IDs and deduplication keys", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  const event = { id: "history-a", title: "Session", type: "note", source: "manual", occurredAt: "2026-12-30T10:00:00.000Z" };
  const duplicateIds = [event, { ...event, title: "Another title" }];
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-history": duplicateIds } }).valid, false);
  const duplicateKeys = [
    { ...event, id: "history-a", dedupeKey: "same-event" },
    { ...event, id: "history-b", dedupeKey: "same-event" }
  ];
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-history": duplicateKeys } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-history": [event] } }).valid, true);
});


test("backup validation rejects duplicate and blank rank award keys", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  const valid = { xp: 20, totalXp: 20, prestige: 0, awardedKeys: ["achievement:one", "session:two"] };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-rank-state": valid } }).valid, true);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-rank-state": { ...valid, awardedKeys: ["achievement:one", "achievement:one"] } } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-rank-state": { ...valid, awardedKeys: ["   "] } } }).valid, false);
});


test("backup validation rejects malformed feedback records", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  const valid = { message: "Bitte die Suche verbessern.", type: "idea", createdAt: "2026-12-31T05:00:00.000Z" };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-feedback": [valid] } }).valid, true);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-feedback": [{ ...valid, message: "   " }] } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-feedback": [{ ...valid, type: "script" }] } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-feedback": [{ ...valid, createdAt: "not-a-date" }] } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-demo-feedback": [{ message: "x".repeat(2001) }] } }).valid, false);
});


test("backup validation rejects blank and oversized tutorial status values", () => {
  const base = { product: "Gamer Place", backupVersion: 1 };
  assert.equal(validateBackup({ ...base, data: { "gamer-place-tutorial-complete": "completed" } }).valid, true);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-tutorial-complete": "   " } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-tutorial-complete": "x".repeat(121) } }).valid, false);
  assert.equal(validateBackup({ ...base, data: { "gamer-place-tutorial-complete": 42 } }).valid, false);
});


test("backup validation rejects oversized optional scan pin labels", () => {
  const validPin = { x: 0.5, y: 0.5, label: "Fundort" };
  const makeBackup = pin => ({ product: "Gamer Place", backupVersion: 1, data: { "gamer-place-scan-map-pins": { map: [pin] } } });
  assert.equal(validateBackup(makeBackup({ ...validPin, gameId: "game-1", gameName: "Spiel" })).valid, true);
  assert.equal(validateBackup(makeBackup({ ...validPin, gameId: "x".repeat(121) })).valid, false);
  assert.equal(validateBackup(makeBackup({ ...validPin, gameName: "x".repeat(101) })).valid, false);
  assert.equal(validateBackup(makeBackup({ ...validPin, gameId: 7 })).valid, false);
});


test("Smart Sync restore preserves manually confirmed items and their detection metadata", () => {
  const restored = normalizeScanBatch({
    id: "confirmed-restore",
    items: [{
      id: "confirmed-1",
      name: "verified.png",
      fingerprint: "verified.png:100:image/png:1",
      type: "image/png",
      size: 100,
      status: "confirmed",
      detected: { gameName: "Example Game", summary: "Manually checked", confidence: 0.9 }
    }]
  });
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0].status, "confirmed");
  assert.deepEqual(restored.items[0].detected, {
    gameName: "Example Game",
    summary: "Manually checked",
    confidence: 0.9
  });
  assert.equal(getScanBatchSummary(restored).confirmed, 1);
});


test("gaming history updates a session timestamp and re-sorts newest first", () => {
  const events = [
    { id: "older", occurredAt: "2026-12-29T10:00:00.000Z" },
    { id: "session", occurredAt: "2026-12-28T10:00:00.000Z" },
    { id: "newer", occurredAt: "2026-12-30T10:00:00.000Z" }
  ];
  const result = updateHistoryEventTimestamp(events, "session", "2026-12-31T12:30:00+01:00");
  assert.equal(result.updated, true);
  assert.deepEqual(result.events.map(event => event.id), ["session", "newer", "older"]);
  assert.equal(result.events[0].occurredAt, "2026-12-31T11:30:00.000Z");
  assert.equal(events[1].occurredAt, "2026-12-28T10:00:00.000Z");
});

test("gaming history timestamp update rejects invalid dates and missing IDs without mutation", () => {
  const events = [{ id: "session", occurredAt: "2026-12-30T10:00:00.000Z" }];
  assert.equal(updateHistoryEventTimestamp(events, "session", "not-a-date").reason, "date");
  assert.equal(updateHistoryEventTimestamp(events, "missing", "2026-12-31T10:00:00Z").reason, "missing");
  assert.equal(updateHistoryEventTimestamp(null, "session", "2026-12-31T10:00:00Z").reason, "input");
  assert.equal(events[0].occurredAt, "2026-12-30T10:00:00.000Z");
});


test("gaming history filters include both selected calendar dates", () => {
  const events = [
    { id: "before", type: "note", gameId: "g1", source: "manual", title: "Before", occurredAt: "2026-12-29T23:59:59.000Z" },
    { id: "start", type: "note", gameId: "g1", source: "manual", title: "Start", occurredAt: "2026-12-30T00:00:00.000Z" },
    { id: "end", type: "note", gameId: "g1", source: "manual", title: "End", occurredAt: "2026-12-31T23:59:59.000Z" },
    { id: "after", type: "note", gameId: "g1", source: "manual", title: "After", occurredAt: "2027-01-01T00:00:00.000Z" }
  ];
  const filtered = filterHistoryEvents(events, { from: "2026-12-30", to: "2026-12-31" });
  assert.deepEqual(filtered.map(event => event.id), ["start", "end"]);
});

test("gaming history date filters can be used independently", () => {
  const events = [
    { id: "old", type: "note", source: "manual", title: "Old", occurredAt: "2026-12-01T12:00:00.000Z" },
    { id: "recent", type: "note", source: "manual", title: "Recent", occurredAt: "2026-12-30T12:00:00.000Z" }
  ];
  assert.deepEqual(filterHistoryEvents(events, { from: "2026-12-20" }).map(event => event.id), ["recent"]);
  assert.deepEqual(filterHistoryEvents(events, { to: "2026-12-10" }).map(event => event.id), ["old"]);
});

 
test("gaming statistics safely group malformed and prototype-like platforms as other", () => {
  const stats = buildGamingStats([
    { id: "a", platform: "__proto__" },
    { id: "b", platform: "constructor" },
    { id: "c", platform: "toString" },
    { id: "d", platform: "xbox" }
  ], []);
  assert.deepEqual(stats.platforms.map(item => [item.id, item.count]), [["other", 3], ["xbox", 1]]);
  assert.equal(stats.platforms.reduce((sum, item) => sum + item.count, 0), 4);
});

test("storage adapter rejects invalid keys and non-string text without coercion", () => {
  const values = installStorage();
  for (const key of ["", " ", " padded ", "x".repeat(121), null, 7, {}]) {
    assert.equal(readJson(key, "fallback"), "fallback");
    assert.equal(readText(key, "fallback"), "fallback");
    assert.equal(writeJson(key, {}), false);
    assert.equal(writeText(key, "value"), false);
  }
  for (const value of [null, 7, {}, ["text"], true]) {
    assert.equal(writeText("text", value), false);
  }
  assert.equal(values.size, 0);
});

test("storage adapter does not report success for values JSON cannot serialize", () => {
  const values = installStorage();
  assert.equal(writeJson("undefined", undefined), false);
  assert.equal(writeJson("function", () => {}), false);
  const circular = {};
  circular.self = circular;
  assert.equal(writeJson("circular", circular), false);
  assert.equal(values.size, 0);
});

test("storage adapter preserves valid keys and string values", () => {
  const values = installStorage();
  assert.equal(writeText("gamer-place-tutorial-complete", "seen"), true);
  assert.equal(readText("gamer-place-tutorial-complete"), "seen");
  assert.equal(writeJson("gamer-place-rank-state", { xp: 100 }), true);
  assert.deepEqual(readJson("gamer-place-rank-state"), { xp: 100 });
  assert.equal(values.size, 2);
});


test("profile validation rejects non-string optional avatar values instead of treating them as empty", () => {
  for (const avatarData of [false, 0, 1, {}, [], ["data:image/png;base64,AAECAw=="]]) {
    assert.equal(validateProfile({ name: "Player", avatarData }).valid, false);
  }
  for (const avatarData of [undefined, null, ""]) {
    assert.equal(validateProfile({ name: "Player", avatarData }).valid, true);
  }
});


test("storage adapter rejects oversized stored values before JSON parsing or text use", async () => {
  const { MAX_STORAGE_VALUE_LENGTH } = await import("../src/core/storage.js");
  const oversized = "x".repeat(MAX_STORAGE_VALUE_LENGTH + 1);
  installStorage({ hugeJson: oversized, hugeText: oversized, normal: JSON.stringify({ ok: true }) });
  assert.equal(readJson("hugeJson", "fallback"), "fallback");
  assert.equal(readText("hugeText", "fallback"), "fallback");
  assert.deepEqual(readJson("normal"), { ok: true });
});

test("storage adapter refuses oversized writes without touching local storage", async () => {
  const { MAX_STORAGE_VALUE_LENGTH } = await import("../src/core/storage.js");
  const values = installStorage();
  const oversized = "x".repeat(MAX_STORAGE_VALUE_LENGTH + 1);
  assert.equal(writeText("hugeText", oversized), false);
  assert.equal(writeJson("hugeJson", { value: oversized }), false);
  assert.equal(values.has("hugeText"), false);
  assert.equal(values.has("hugeJson"), false);
  assert.equal(writeText("boundary", "x".repeat(MAX_STORAGE_VALUE_LENGTH)), true);
});


test("backup file size validation accepts positive files up to the supported limit", () => {
  assert.equal(isValidBackupFileSize(1), true);
  assert.equal(isValidBackupFileSize(MAX_BACKUP_FILE_BYTES), true);
  assert.equal(isValidBackupFileSize(MAX_BACKUP_FILE_BYTES + 1), false);
  assert.equal(isValidBackupFileSize(0), false);
  assert.equal(isValidBackupFileSize(-1), false);
  assert.equal(isValidBackupFileSize(1.5), false);
  assert.equal(isValidBackupFileSize(Number.MAX_SAFE_INTEGER + 1), false);
  assert.equal(isValidBackupText("{}"), true);
  assert.equal(isValidBackupText(""), false);
  assert.equal(isValidBackupText({}), false);
  assert.equal(isValidBackupText("x".repeat(MAX_BACKUP_FILE_BYTES + 1)), false);
  assert.equal(isValidBackupText("€".repeat(Math.floor(MAX_BACKUP_FILE_BYTES / 3) + 1)), false);
});


test("library search rejects oversized raw queries before scanning saved games", () => {
  let scanned = false;
  const games = new Proxy([{ name: "Halo", platform: "xbox" }], {
    get(target, property, receiver) {
      if (property === "slice" || property === "filter") scanned = true;
      return Reflect.get(target, property, receiver);
    }
  });
  assert.deepEqual(searchGames(games, "x".repeat(161)), []);
  assert.equal(scanned, false);
});

test("library mutators stop before scanning oversized objective and achievement arrays", () => {
  let scanned = false;
  const objectives = new Proxy(Array.from({ length: MAX_OBJECTIVES_PER_GAME + 1 }, () => ({ text: "existing" })), {
    get(target, property, receiver) {
      if (property === "some" || property === "map") scanned = true;
      return Reflect.get(target, property, receiver);
    }
  });
  const achievements = new Proxy(Array.from({ length: MAX_ACHIEVEMENTS_PER_GAME + 1 }, () => ({ name: "existing" })), {
    get(target, property, receiver) {
      if (property === "some" || property === "map" || property === "filter") scanned = true;
      return Reflect.get(target, property, receiver);
    }
  });
  const games = new Proxy(Array.from({ length: MAX_GAMES + 1 }, () => ({ id: "existing" })), {
    get(target, property, receiver) {
      if (property === "map" || property === "filter") scanned = true;
      return Reflect.get(target, property, receiver);
    }
  });
  assert.equal(addObjective(objectives, "New goal").reason, "limit");
  assert.equal(addAchievement(achievements, "New achievement").reason, "limit");
  assert.equal(toggleObjective(objectives, "id", true), objectives);
  assert.equal(toggleAchievement(achievements, "id", true), achievements);
  assert.equal(removeAchievementById(achievements, "id"), achievements);
  assert.equal(removeGameById(games, "id"), games);
  assert.equal(updateGameById(games, "id", { name: "changed" }), games);
  assert.equal(scanned, false);
});


test("library duplicate and sorting helpers ignore oversized and non-string metadata", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  assert.equal(isDuplicateGame([{ name: "Halo", platform: "xbox" }], {
    name: "Halo", platform: "x".repeat(100000)
  }), false);
  assert.doesNotThrow(() => sortGames([
    { id: "bad", name: "Game", progress: hostile },
    { id: "long", name: "N".repeat(100000), progress: "In Arbeit" },
    { id: "valid", name: "Halo", progress: "Abgeschlossen" }
  ], "status"));
  assert.deepEqual(sortGames([
    { id: "bad", name: "Game", progress: hostile },
    { id: "valid", name: "Halo", progress: "Abgeschlossen" }
  ], "status").map(game => game.id), ["bad", "valid"]);
});


test("stored game normalization filters malformed records and keeps valid legacy data", () => {
  const games = normalizeStoredGames([
    null,
    [],
    { id: "missing-name", platform: "xbox" },
    { id: "bad-platform", name: "Game", platform: "cloud" },
    { id: "bad-name", name: "x".repeat(101), platform: "xbox" },
    { id: "valid-1", name: "  Halo  ", platform: "xbox", addedAt: "2026-12-30T10:00:00Z", customField: "kept" },
    { id: "valid-1", name: "Duplicate ID", platform: "pc" },
    { id: "valid-2", name: "Forza", platform: "pc", progress: "unknown", notes: "x".repeat(2001) }
  ]);
  assert.equal(games.length, 2);
  assert.deepEqual(games[0], {
    id: "valid-1", name: "Halo", platform: "xbox", addedAt: "2026-12-30T10:00:00Z",
    customField: "kept", progress: "Nicht begonnen", notes: "", objectives: [], achievements: []
  });
  assert.equal(games[1].progress, "Nicht begonnen");
  assert.equal(games[1].notes, "");
});

test("stored game normalization bounds nested objective and achievement collections", () => {
  const games = normalizeStoredGames([{
    id: "game-1", name: "Game", platform: "pc",
    objectives: [
      { id: "goal-1", text: "Valid", done: 1 },
      { id: "bad-goal", text: "x".repeat(121) },
      null
    ],
    achievements: [
      { id: "achievement-1", name: "Valid", gamerscore: 9999, unlocked: 1 },
      { id: "bad-achievement", name: "x".repeat(121) }
    ]
  }]);
  assert.equal(games[0].objectives.length, 1);
  assert.equal(games[0].objectives[0].done, false);
  assert.equal(games[0].achievements.length, 1);
  assert.equal(games[0].achievements[0].gamerscore, 0);
  assert.equal(games[0].achievements[0].unlocked, false);
});

test("stored game normalization safely rejects non-arrays and caps the library", () => {
  assert.deepEqual(normalizeStoredGames(null), []);
  assert.deepEqual(normalizeStoredGames({}), []);
  const many = Array.from({ length: MAX_GAMES + 1 }, (_, index) => ({
    id: "game-" + index, name: "Game " + index, platform: "pc"
  }));
  assert.equal(normalizeStoredGames(many).length, MAX_GAMES);
});


test("stored history normalization rejects malformed and duplicate events safely", () => {
  const events = normalizeStoredHistory([
    null,
    [],
    { id: "missing-type", title: "No type", occurredAt: "2026-12-30T10:00:00Z", source: "manual" },
    { id: "bad-date", title: "Bad date", type: "note", source: "manual", occurredAt: "x".repeat(65) },
    { id: "valid-1", title: "  Found item  ", type: "collectible-found", source: "manual", occurredAt: "2026-12-30T10:00:00Z", dedupeKey: "collectible-1" },
    { id: "valid-1", title: "Duplicate ID", type: "note", source: "manual", occurredAt: "2026-12-30T11:00:00Z" },
    { id: "valid-2", title: "Duplicate key", type: "note", source: "manual", occurredAt: "2026-12-30T12:00:00Z", dedupeKey: "collectible-1" },
    { id: "valid-3", title: "Later note", type: "note", source: "manual", occurredAt: "2026-12-31T10:00:00Z" }
  ]);
  assert.deepEqual(events.map(event => event.id), ["valid-3", "valid-1"]);
  assert.equal(events[1].title, "Found item");
  assert.equal(events[1].dedupeKey, "collectible-1");
});

test("stored history normalization safely handles invalid and oversized collections", () => {
  assert.deepEqual(normalizeStoredHistory(null), []);
  assert.deepEqual(normalizeStoredHistory({}), []);
  const events = Array.from({ length: 10002 }, (_, index) => ({
    id: "event-" + index, title: "Event " + index, type: "note",
    source: "manual", occurredAt: "2026-12-31T10:00:00Z"
  }));
  assert.equal(normalizeStoredHistory(events).length, 10000);
});


test("gaming statistics ignore duplicate play-session IDs in totals, rankings and weekly activity", () => {
  const games = [{ id: "g1", name: "Halo" }];
  const history = [
    { id: "session-1", type: "play-session", gameId: "g1", durationMinutes: 45, occurredAt: new Date().toISOString() },
    { id: "session-1", type: "play-session", gameId: "g1", durationMinutes: 90, occurredAt: new Date().toISOString() },
    { id: "session-2", type: "play-session", gameId: "g1", durationMinutes: 30, occurredAt: new Date().toISOString() }
  ];
  const stats = buildGamingStats(games, history);
  assert.equal(stats.playSessions, 2);
  assert.equal(stats.sessionMinutes, 75);
  assert.equal(stats.topPlayedGames[0].sessions, 2);
  assert.equal(stats.topPlayedGames[0].minutes, 75);
  assert.equal(stats.weeklyPlayActivity.reduce((sum, day) => sum + day.sessions, 0), 2);
  assert.equal(stats.weeklyPlayActivity.reduce((sum, day) => sum + day.minutes, 0), 75);
});

test("per-game session history sorts newest first and removes duplicate IDs", () => {
  const history = [
    { id: "same", type: "play-session", gameId: "g1", title: "Older duplicate", occurredAt: "2026-12-30T10:00:00.000Z", durationMinutes: 20 },
    { id: "new", type: "play-session", gameId: "g1", title: "Newest", occurredAt: "2026-12-31T10:00:00.000Z", durationMinutes: 30 },
    { id: "same", type: "play-session", gameId: "g1", title: "Newer duplicate", occurredAt: "2026-12-31T09:00:00.000Z", durationMinutes: 40 }
  ];
  assert.deepEqual(getGamePlaySessions(history, "g1").map(event => event.id), ["new", "same"]);
  assert.equal(getGamePlaySessions(history, "g1")[1].title, "Newer duplicate");
});


test("history filters reject malformed details, padded identifiers and invalid session durations", () => {
  const valid = { id: "session-1", title: "Session", type: "play-session", source: "manual", occurredAt: "2026-12-31T12:00:00.000Z", durationMinutes: 45 };
  const invalid = [
    { ...valid, id: " session-2" },
    { ...valid, details: "D".repeat(1001) },
    { ...valid, dedupeKey: " padded " },
    { ...valid, durationMinutes: 0 },
    { ...valid, durationMinutes: 1441 },
    { ...valid, durationMinutes: "45" },
    { ...valid, type: "note", durationMinutes: 45 }
  ];
  for (const event of invalid) {
    assert.equal(filterHistoryEvents([event]).length, 0);
  }
  assert.equal(filterHistoryEvents([valid]).length, 1);
});

test("history filters accept valid optional details and valid non-session events", () => {
  const events = [
    { id: "note-1", title: "Note", type: "note", source: "manual", occurredAt: "2026-12-31T12:00:00.000Z", details: "Safe details" },
    { id: "session-1", title: "Session", type: "play-session", source: "manual", occurredAt: "2026-12-31T12:00:00.000Z", durationMinutes: 60 }
  ];
  assert.deepEqual(filterHistoryEvents(events).map(event => event.id), ["note-1", "session-1"]);
});


test("gaming statistics calculate the active play-session streak through today or yesterday", () => {
  const today = new Date(Date.now() - 1000);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(today);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
  const stats = buildGamingStats([], [
    { type: "play-session", durationMinutes: 45, occurredAt: today.toISOString() },
    { type: "play-session", durationMinutes: 30, occurredAt: yesterday.toISOString() },
    { type: "play-session", durationMinutes: 20, occurredAt: twoDaysAgo.toISOString() }
  ]);
  assert.equal(stats.currentStreakDays, 3);
});

test("gaming statistics reset the active streak after a day without a session", () => {
  const today = new Date(Date.now() - 1000);
  const threeDaysAgo = new Date(today);
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
  const stats = buildGamingStats([], [
    { type: "play-session", durationMinutes: 45, occurredAt: today.toISOString() },
    { type: "play-session", durationMinutes: 30, occurredAt: threeDaysAgo.toISOString() }
  ]);
  assert.equal(stats.currentStreakDays, 1);
});


test("gaming statistics count streaks beyond the seven-day activity chart", () => {
  const sessions = [];
  const today = new Date(Date.now() - 1000);
  for (let offset = 0; offset < 12; offset++) {
    const day = new Date(today);
    day.setDate(day.getDate() - offset);
    sessions.push({
      id: "streak-" + offset,
      type: "play-session",
      durationMinutes: 25,
      occurredAt: day.toISOString()
    });
  }
  const stats = buildGamingStats([], sessions);
  assert.equal(stats.currentStreakDays, 12);
  assert.equal(stats.weeklyPlayActivity.reduce((sum, day) => sum + day.sessions, 0), 7);
});

test("gaming streak falls back to yesterday and stops at the first missing day", () => {
  const yesterday = new Date(Date.now() - 1000);
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date(yesterday);
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 1);
  const fourDaysAgo = new Date(yesterday);
  fourDaysAgo.setDate(fourDaysAgo.getDate() - 3);
  const stats = buildGamingStats([], [
    { id: "yesterday", type: "play-session", durationMinutes: 20, occurredAt: yesterday.toISOString() },
    { id: "two-days", type: "play-session", durationMinutes: 20, occurredAt: twoDaysAgo.toISOString() },
    { id: "gap", type: "play-session", durationMinutes: 20, occurredAt: fourDaysAgo.toISOString() }
  ]);
  assert.equal(stats.currentStreakDays, 2);
});


test("gaming statistics preserve the longest historical play streak", () => {
  const sessions = [];
  const today = new Date(Date.now() - 1000);
  for (const offset of [0, 1, 4, 5, 6, 7]) {
    const day = new Date(today);
    day.setDate(day.getDate() - offset);
    sessions.push({
      id: "longest-" + offset,
      type: "play-session",
      durationMinutes: 30,
      occurredAt: day.toISOString()
    });
  }
  const stats = buildGamingStats([], sessions);
  assert.equal(stats.currentStreakDays, 2);
  assert.equal(stats.longestStreakDays, 4);
});


test("gaming history rejects impossible ISO calendar dates without shifting them", () => {
  for (const occurredAt of [
    "2026-02-29T12:00:00.000Z",
    "2026-02-31T12:00:00.000Z",
    "2026-04-31T12:00:00.000Z",
    "2026-13-01T12:00:00.000Z"
  ]) {
    assert.equal(createHistoryEvent({ title: "Bad date", type: "note", occurredAt }).valid, false, occurredAt);
    assert.equal(filterHistoryEvents([{
      id: "bad-date", title: "Bad date", type: "note", source: "manual", occurredAt
    }]).length, 0, occurredAt);
    assert.equal(updateHistoryEventTimestamp([{
      id: "event-1", title: "Existing", type: "note", source: "manual",
      occurredAt: "2026-01-01T12:00:00.000Z"
    }], "event-1", occurredAt).updated, false, occurredAt);
  }
  assert.equal(createHistoryEvent({
    title: "Leap day", type: "note", occurredAt: "2028-02-29T12:00:00.000Z"
  }).valid, true);
});
