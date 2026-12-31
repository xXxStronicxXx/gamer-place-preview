import test from "node:test";
import assert from "node:assert/strict";
import { buildProfile } from "../src/core/profile.js";

test("profile timestamps are normalized to canonical ISO strings", () => {
  const result = buildProfile({ name: "Player" }, "2026-12-30T12:00:00+01:00");
  assert.equal(result.valid, true);
  assert.equal(result.value.updatedAt, "2026-12-30T11:00:00.000Z");
});

test("profile rejects malformed timestamps without coercion", () => {
  const hostile = { toString() { throw new Error("must not coerce"); } };
  for (const updatedAt of [null, 42, hostile, "not-a-date", ""]) {
    const result = buildProfile({ name: "Player" }, updatedAt);
    assert.equal(result.valid, false);
    assert.equal("value" in result, false);
  }
});


test("profile rejects oversized avatar data before base64 validation", () => {
  const result = buildProfile({
    name: "Player",
    avatarData: "data:image/png;base64," + "A".repeat(2_000_000)
  });
  assert.equal(result.valid, false);
  assert.match(result.message, /Profilbild/);
});
