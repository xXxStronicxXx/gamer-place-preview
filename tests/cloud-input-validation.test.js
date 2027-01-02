import test from "node:test";
import assert from "node:assert/strict";
import { buildCloudSyncPreview } from "../src/core/cloud-mapping.js";
import { prepareLocalCloudPreview } from "../src/core/cloud-preview.js";

test("cloud preview rejects malformed top-level inputs without throwing", () => {
  for (const input of [null, [], "invalid", 42]) {
    const result = buildCloudSyncPreview(input);
    assert.equal(result.valid, false);
    assert.ok(Array.isArray(result.errors));
  }
});

test("local cloud preparation safely rejects malformed inputs", () => {
  for (const input of [null, [], "invalid", 42]) {
    const result = prepareLocalCloudPreview(input, null, null);
    assert.equal(result.valid, false);
    assert.ok(Array.isArray(result.errors));
  }
});

test("cloud preview remains non-destructive and requires stable game UUIDs", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{ id: "local-1", name: "Example", platform: "xbox" }],
    gameIdMap: {}
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /Cloud-UUID/);
});


test("cloud preview rejects non-string and unsafe local IDs without coercion", () => {
  const userId = "123e4567-e89b-42d3-a456-426614174000";
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  for (const id of [hostile, "local-1 ", "__proto__", "constructor"]) {
    const result = buildCloudSyncPreview({
      userId,
      games: [{ id, name: "Example", platform: "xbox" }],
      gameIdMap: { "local-1": "123e4567-e89b-42d3-a456-426614174001" }
    });
    assert.equal(result.valid, false);
  }
  assert.equal(coerced, false);
});

test("cloud preview rejects object-valued mappings and duplicate UUIDs ignoring case", () => {
  const userId = "123e4567-e89b-42d3-a456-426614174000";
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const invalid = buildCloudSyncPreview({
    userId, games: [{ id: "local-1", name: "Example", platform: "xbox" }],
    gameIdMap: { "local-1": hostile }
  });
  assert.equal(invalid.valid, false);
  const duplicate = buildCloudSyncPreview({
    userId,
    games: [
      { id: "local-1", name: "One", platform: "xbox" },
      { id: "local-2", name: "Two", platform: "xbox" }
    ],
    gameIdMap: {
      "local-1": "123e4567-e89b-42d3-a456-426614174001",
      "local-2": "123E4567-E89B-42D3-A456-426614174001"
    }
  });
  assert.equal(duplicate.valid, false);
  assert.equal(coerced, false);
});

test("cloud preview does not use inherited mapping properties", () => {
  const mapping = Object.create({ "local-1": "123e4567-e89b-42d3-a456-426614174001" });
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{ id: "local-1", name: "Example", platform: "xbox" }],
    gameIdMap: mapping
  });
  assert.equal(result.valid, false);
});


test("local cloud preparation rejects object-valued user IDs without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const result = prepareLocalCloudPreview({ userId: hostile, games: [] }, null, null);
  assert.equal(result.valid, false);
  assert.equal(coerced, false);
});

test("cloud preview ignores non-string date values without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{ id: "local-1", name: "Example", platform: "xbox", addedAt: hostile }],
    gameIdMap: { "local-1": "123e4567-e89b-42d3-a456-426614174001" }
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.user_games[0].created_at, undefined);
  assert.equal(coerced, false);
});

test("cloud preview normalizes supported string and numeric timestamps once", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{ id: "local-1", name: "Example", platform: "xbox", addedAt: "2026-12-30T10:00:00Z", updatedAt: 1798624800000 }],
    gameIdMap: { "local-1": "123e4567-e89b-42d3-a456-426614174001" }
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.user_games[0].created_at, "2026-12-30T10:00:00.000Z");
  assert.equal(typeof result.preview.user_games[0].updated_at, "string");
});


test("cloud preview ignores malformed nested text values without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{
      id: "local-1", name: "Example", platform: "xbox",
      objectives: [{ id: hostile, done: true }],
      achievements: [{ id: hostile, unlocked: true }]
    }],
    history: [{
      type: hostile, source: hostile, title: hostile, details: hostile,
      occurredAt: "2026-12-31T12:00:00.000Z", dedupeKey: hostile
    }],
    gameIdMap: { "local-1": "123e4567-e89b-42d3-a456-426614174001" },
    profile: { name: hostile, bio: hostile, avatarStyle: hostile, background: hostile }
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.user_games.length, 1);
  assert.equal(result.preview.game_progress.length, 0);
  assert.equal(result.preview.game_history.length, 0);
  assert.equal(result.preview.player_profiles[0].display_name, "Player");
  assert.equal(result.preview.player_profiles[0].bio, "");
  assert.equal(coerced, false);
});


test("cloud preview skips padded progress IDs and omits padded history deduplication keys", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{
      id: "local-1", name: "Example", platform: "xbox",
      objectives: [{ id: " objective-1 ", done: true }],
      achievements: [{ id: "achievement-1 ", unlocked: true }]
    }],
    history: [{
      id: "history-1", type: "note", source: "manual", title: "Note",
      occurredAt: "2026-12-31T12:00:00.000Z", dedupeKey: " duplicate-key "
    }],
    gameIdMap: { "local-1": "123e4567-e89b-42d3-a456-426614174001" }
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.game_progress.length, 0);
  assert.equal(result.preview.game_history.length, 1);
  assert.equal(result.preview.game_history[0].dedupe_key, null);
  assert.ok(result.warnings.some(warning => warning.includes("Ziel")));
  assert.ok(result.warnings.some(warning => warning.includes("Erfolg")));
});


test("cloud preview rejects oversized game, history, objective and achievement collections", () => {
  const base = { userId: "123e4567-e89b-42d3-a456-426614174000", games: [], history: [] };
  const cases = [
    { ...base, games: Array.from({ length: 2001 }, () => ({})) },
    { ...base, history: Array.from({ length: 10001 }, () => ({})) },
    { ...base, games: [{ objectives: Array.from({ length: 501 }, () => ({})) }] },
    { ...base, games: [{ achievements: Array.from({ length: 1001 }, () => ({})) }] }
  ];

  for (const input of cases) {
    const result = buildCloudSyncPreview(input);
    assert.equal(result.valid, false);
    assert.match(result.errors.join(" "), /Datenlimits/);
  }
});


test("cloud preview enforces a global progress-item limit across games", () => {
  const games = [
    ...Array.from({ length: 51 }, (_, index) => ({
      id: `game-objectives-${index}`, name: `Game ${index}`, platform: "xbox",
      objectives: Array.from({ length: 500 }, (_, item) => ({ id: `objective-${item}` }))
    })),
    ...Array.from({ length: 25 }, (_, index) => ({
      id: `game-achievements-${index}`, name: `Game A${index}`, platform: "xbox",
      achievements: Array.from({ length: 1000 }, (_, item) => ({ id: `achievement-${item}` }))
    }))
  ];
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games,
    gameIdMap: {}
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /Datenlimits/);
});
