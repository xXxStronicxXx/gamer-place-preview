import test from "node:test";
import assert from "node:assert/strict";
import { createRankState, awardRankXp } from "../src/core/ranks.js";

test("rank state bounds award-key scans and rejects oversized keys before trimming", () => {
  const keys = ["old-key", ...Array.from({ length: 10000 }, (_, index) => `event-${index}`)];
  const state = createRankState({ awardedKeys: keys });
  assert.equal(state.awardedKeys.length, 2000);
  assert.equal(state.awardedKeys[0], "event-8000");
  assert.equal(state.awardedKeys.at(-1), "event-9999");

  const oversized = createRankState({ awardedKeys: ["x".repeat(1000000), " valid "] });
  assert.deepEqual(oversized.awardedKeys, ["valid"]);
});

test("rank XP award rejects oversized raw keys before trimming", () => {
  const result = awardRankXp({}, 50, " ".repeat(1000000));
  assert.equal(result.awarded, false);
  assert.equal(result.reason, "invalid");
  assert.equal(result.state.xp, 0);
});
