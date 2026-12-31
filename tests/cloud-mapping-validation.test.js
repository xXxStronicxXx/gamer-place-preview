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
