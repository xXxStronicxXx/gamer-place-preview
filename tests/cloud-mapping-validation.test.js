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
