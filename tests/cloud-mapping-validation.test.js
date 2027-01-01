import test from "node:test";
import assert from "node:assert/strict";
import { buildCloudSyncPreview } from "../src/core/cloud-mapping.js";

test("cloud preview does not coerce objective or achievement completion flags", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{
      id: "local-game-1",
      name: "Halo",
      platform: "xbox",
      objectives: [
        { id: "objective-true", done: true },
        { id: "objective-string", done: "true" },
        { id: "objective-object", done: { valueOf: () => true } }
      ],
      achievements: [
        { id: "achievement-true", unlocked: true },
        { id: "achievement-string", unlocked: "true" },
        { id: "achievement-object", unlocked: { valueOf: () => true } }
      ]
    }],
    gameIdMap: { "local-game-1": "123e4567-e89b-42d3-a456-426614174001" }
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.preview.game_progress.map(item => item.state), [
    "completed", "unknown", "unknown",
    "completed", "unknown", "unknown"
  ]);
});


test("cloud preview emits each objective and achievement key at most once per game", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{
      id: "local-game-1",
      name: "Halo",
      platform: "xbox",
      objectives: [
        { id: "objective-1", done: true },
        { id: "objective-1", done: false },
        { id: "objective-2", done: false }
      ],
      achievements: [
        { id: "achievement-1", unlocked: true },
        { id: "achievement-1", unlocked: false }
      ]
    }],
    gameIdMap: { "local-game-1": "123e4567-e89b-42d3-a456-426614174001" }
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.preview.game_progress.map(item => item.item_key), [
    "objective-1", "objective-2", "achievement-1"
  ]);
  assert.equal(result.warnings.filter(warning => warning.includes("eindeutige gültige ID")).length, 2);
});


test("cloud preview emits each history deduplication key at most once", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    history: [
      { type: "note", title: "First note", occurredAt: "2026-12-30T10:00:00Z", dedupeKey: "event-key" },
      { type: "note", title: "Duplicate note", occurredAt: "2026-12-30T11:00:00Z", dedupeKey: "event-key" },
      { type: "note", title: "Independent note", occurredAt: "2026-12-30T12:00:00Z", dedupeKey: "other-key" },
      { type: "note", title: "No dedupe key", occurredAt: "2026-12-30T13:00:00Z" }
    ]
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.preview.game_history.map(item => item.title), [
    "First note", "Independent note", "No dedupe key"
  ]);
  assert.equal(result.warnings.filter(warning => warning.includes("doppelter Verlaufseintrag")).length, 1);
});


test("cloud preview does not truncate long history dedupe keys into collisions", () => {
  const prefix = "x".repeat(180);
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    history: [
      { type: "note", title: "First long key", occurredAt: "2026-12-30T10:00:00Z", dedupeKey: prefix + "A" },
      { type: "note", title: "Second long key", occurredAt: "2026-12-30T11:00:00Z", dedupeKey: prefix + "B" }
    ]
  });

  assert.equal(result.valid, true);
  assert.equal(result.preview.game_history.length, 2);
  assert.deepEqual(result.preview.game_history.map(item => item.dedupe_key), [null, null]);
});

test("cloud preview accepts the Unix epoch as a numeric timestamp", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    history: [{ type: "note", title: "Epoch note", occurredAt: 0 }]
  });

  assert.equal(result.valid, true);
  assert.equal(result.preview.game_history[0].occurred_at, "1970-01-01T00:00:00.000Z");
});


test("cloud preview bounds raw text and date strings before normalization", () => {
  const longText = "x".repeat(1_000_000);
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{ id: "local-1", name: longText, platform: "xbox" }],
    history: [{ type: "note", title: longText, occurredAt: "2026-12-30T10:00:00Z" }],
    gameIdMap: { "local-1": "123e4567-e89b-42d3-a456-426614174001" },
    profile: { name: longText, bio: longText, updatedAt: longText }
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /gültigen Namen/);
  assert.equal(result.preview, undefined);
});

test("cloud preview ignores oversized date strings without parsing them", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    history: [{ type: "note", title: "Bounded note", occurredAt: "2".repeat(100000) }]
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.game_history.length, 0);
});


test("cloud preview rejects oversized local game IDs before trimming", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    games: [{ id: " ".repeat(1) + "g".repeat(100000), name: "Halo", platform: "xbox" }],
    gameIdMap: {}
  });
  assert.equal(result.valid, false);
  assert.match(result.errors[0], /Cloud-UUID/);
});

test("cloud preview ignores oversized deduplication keys before trimming", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    history: [{
      type: "note",
      title: "A valid note",
      source: "manual",
      occurredAt: "2026-12-31T12:00:00.000Z",
      dedupeKey: " ".repeat(1) + "d".repeat(100000)
    }]
  });
  assert.equal(result.valid, true);
  assert.equal(result.preview.game_history.length, 1);
  assert.equal(result.preview.game_history[0].dedupe_key, null);
});


test("cloud preview rejects impossible ISO calendar dates instead of shifting them", () => {
  const result = buildCloudSyncPreview({
    userId: "123e4567-e89b-42d3-a456-426614174000",
    history: [
      { type: "note", title: "Impossible date", occurredAt: "2027-02-31T12:00:00.000Z" },
      { type: "note", title: "Valid leap day", occurredAt: "2028-02-29T12:00:00.000Z" }
    ]
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.preview.game_history.map(item => item.title), ["Valid leap day"]);
  assert.equal(result.preview.game_history[0].occurred_at, "2028-02-29T12:00:00.000Z");
  assert.equal(result.warnings.filter(warning => warning.includes("ungültiger Verlaufseintrag")).length, 1);
});
