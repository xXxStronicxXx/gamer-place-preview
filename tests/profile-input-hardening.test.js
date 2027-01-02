import test from "node:test";
import assert from "node:assert/strict";
import { buildProfile, normalizeStoredProfile } from "../src/core/profile.js";
import { validateGame, validateProfile } from "../src/core/validation.js";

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

test("profile and game text limits reject oversized strings before trimming", () => {
  assert.equal(validateProfile({ name: "P".repeat(41) }).valid, false);
  assert.equal(validateProfile({ name: "Player", bio: "B".repeat(301) }).valid, false);
  assert.equal(validateGame({ name: "G".repeat(101), platform: "xbox" }).valid, false);
});


test("profile rejects oversized raw timestamp strings before date parsing", () => {
  const result = buildProfile({ name: "Player" }, "2".repeat(100000));
  assert.equal(result.valid, false);
  assert.match(result.message, /Zeitstempel/);
});


test("stored profile normalization rejects malformed data before rendering", () => {
  assert.equal(normalizeStoredProfile(null), null);
  assert.equal(normalizeStoredProfile([]), null);
  assert.equal(normalizeStoredProfile({ name: { toString() { throw new Error("must not coerce"); } } }), null);
  assert.equal(normalizeStoredProfile({ name: "Player", updatedAt: "x".repeat(100000) }), null);
  const legacy = normalizeStoredProfile({ name: "  Player  ", bio: "  Ready  " });
  assert.equal(legacy.name, "Player");
  assert.equal(legacy.bio, "Ready");
  assert.equal(Number.isFinite(Date.parse(legacy.updatedAt)), true);
});
