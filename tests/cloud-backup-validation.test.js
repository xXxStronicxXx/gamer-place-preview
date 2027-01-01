import test from "node:test";
import assert from "node:assert/strict";
import { validateBackup } from "../src/core/backup.js";

const base = { product: "Gamer Place", backupVersion: 1 };

test("backup validation rejects cloud mapping IDs with surrounding whitespace", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-cloud-game-id-map": { "local-1 ": "123e4567-e89b-42d3-a456-426614174000" } }
  });
  assert.equal(result.valid, false);
});

test("backup validation rejects cloud UUID duplicates regardless of letter case", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-cloud-game-id-map": {
      "local-1": "123e4567-e89b-42d3-a456-426614174000",
      "local-2": "123E4567-E89B-42D3-A456-426614174000"
    } }
  });
  assert.equal(result.valid, false);
});

test("backup validation still accepts a valid cloud ID mapping", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-cloud-game-id-map": { "local-1": "123e4567-e89b-42d3-a456-426614174000" } }
  });
  assert.equal(result.valid, true);
});


test("backup validation rejects malformed scan-map pin fields and arrays", () => {
  const validPin = { x: 0.5, y: 0.25, label: "Secret", gameId: "game-1", gameName: "Halo", createdAt: "2026-12-31T12:00:00.000Z" };
  const invalidPins = [
    { ...validPin, label: " ".repeat(1) },
    { ...validPin, label: "x".repeat(81) },
    { ...validPin, gameId: {} },
    { ...validPin, gameName: 42 },
    { ...validPin, createdAt: {} },
    []
  ];
  for (const pin of invalidPins) {
    const result = validateBackup({
      ...base,
      data: { "gamer-place-scan-map-pins": { "map-fingerprint": [pin] } }
    });
    assert.equal(result.valid, false);
  }
});

test("backup validation accepts valid scan-map pins with optional metadata", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-scan-map-pins": {
      "map-fingerprint": [{ x: 0, y: 1, label: "  Safe spot  ", gameId: "game-1", gameName: "Halo", createdAt: "2026-12-31T12:00:00.000Z" }]
    } }
  });
  assert.equal(result.valid, true);
});


test("backup validation rejects non-string feedback timestamps without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  for (const createdAt of [hostile, 123, null, "not-a-date"]) {
    assert.doesNotThrow(() => validateBackup({
      ...base,
      data: { "gamer-place-demo-feedback": [{ message: "Feedback", createdAt }] }
    }));
    assert.equal(validateBackup({
      ...base,
      data: { "gamer-place-demo-feedback": [{ message: "Feedback", createdAt }] }
    }).valid, false);
  }
  assert.equal(coerced, false);
});


test("backup validation rejects game IDs with surrounding whitespace", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-demo-games": [{
      id: " local-1 ", name: "Halo", platform: "xbox"
    }] }
  });
  assert.equal(result.valid, false);
});


test("backup validation rejects padded objective and achievement IDs", () => {
  const validGame = { id: "game-1", name: "Halo", platform: "xbox" };
  const invalidGames = [
    { ...validGame, objectives: [{ id: " objective-1 ", text: "Reach the tower" }] },
    { ...validGame, achievements: [{ id: " achievement-1 ", name: "First win", gamerscore: 10 }] }
  ];
  for (const game of invalidGames) {
    const result = validateBackup({ ...base, data: { "gamer-place-demo-games": [game] } });
    assert.equal(result.valid, false);
  }
  const valid = validateBackup({
    ...base,
    data: { "gamer-place-demo-games": [{
      ...validGame,
      objectives: [{ id: "objective-1", text: "Reach the tower" }],
      achievements: [{ id: "achievement-1", name: "First win", gamerscore: 10 }]
    }] }
  });
  assert.equal(valid.valid, true);
});


test("backup validation rejects padded rank award and tutorial identifiers", () => {
  const rank = { xp: 10, totalXp: 10, prestige: 0, awardedKeys: [" award-1 "] };
  const invalidRank = validateBackup({
    ...base,
    data: { "gamer-place-rank-state": rank }
  });
  assert.equal(invalidRank.valid, false);
  const invalidTutorial = validateBackup({
    ...base,
    data: { "gamer-place-tutorial-complete": " tutorial-v1 " }
  });
  assert.equal(invalidTutorial.valid, false);
  const valid = validateBackup({
    ...base,
    data: {
      "gamer-place-rank-state": { xp: 10, totalXp: 10, prestige: 0, awardedKeys: ["award-1"] },
      "gamer-place-tutorial-complete": "tutorial-v1"
    }
  });
  assert.equal(valid.valid, true);
});


test("backup validation rejects blank and padded scan-map fingerprint keys", () => {
  const pin = { x: 0.5, y: 0.5, label: "Safe location" };
  for (const fingerprint of [" ", " map-fingerprint "]) {
    const result = validateBackup({
      ...base,
      data: { "gamer-place-scan-map-pins": { [fingerprint]: [pin] } }
    });
    assert.equal(result.valid, false);
  }
  const valid = validateBackup({
    ...base,
    data: { "gamer-place-scan-map-pins": { "map-fingerprint": [pin] } }
  });
  assert.equal(valid.valid, true);
});


test("backup validation rejects scan-map fingerprints that differ only by letter case", () => {
  const pin = { x: 0.5, y: 0.5, label: "Safe location" };
  const result = validateBackup({
    ...base,
    data: { "gamer-place-scan-map-pins": {
      "MAP-FINGERPRINT": [pin],
      "map-fingerprint": [pin]
    } }
  });
  assert.equal(result.valid, false);
});


test("backup feedback rejects oversized timestamps before date parsing", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-demo-feedback": [{
      message: "A valid note",
      createdAt: "2".repeat(100000)
    }] }
  });
  assert.equal(result.valid, false);
});

test("backup rank state rejects oversized awarded keys before trimming", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-rank-state": {
      xp: 0,
      totalXp: 0,
      prestige: 0,
      awardedKeys: ["k".repeat(100000)]
    } }
  });
  assert.equal(result.valid, false);
});

test("backup rejects oversized raw game and objective labels", () => {
  const game = {
    id: "game-1",
    name: "Halo",
    platform: "xbox",
    objectives: [{ id: "objective-1", text: "O".repeat(100000) }]
  };
  const result = validateBackup({
    ...base,
    data: { "gamer-place-demo-games": [game] }
  });
  assert.equal(result.valid, false);
});

test("backup validation accepts the current feedback format exported by the app", () => {
  const result = validateBackup({
    ...base,
    data: { "gamer-place-demo-feedback": [{
      id: "feedback-2027-01",
      type: "bug",
      title: "Darstellung fehlerhaft",
      description: "Die Kartenansicht lädt nicht.",
      appVersion: "0.99.16",
      device: "iPhone",
      createdAt: "2027-01-01T10:00:00.000Z",
      status: "Lokal gespeichert"
    }] }
  });
  assert.equal(result.valid, true);
});

test("backup validation rejects malformed current-format feedback records", () => {
  const valid = {
    id: "feedback-1", type: "idea", title: "Idee",
    description: "Eine Beschreibung", createdAt: "2027-01-01T10:00:00.000Z"
  };
  for (const item of [
    { ...valid, title: " ".repeat(1) },
    { ...valid, description: "D".repeat(2001) },
    { ...valid, id: "feedback-1 " },
    { ...valid, device: "D".repeat(301) }
  ]) {
    assert.equal(validateBackup({
      ...base,
      data: { "gamer-place-demo-feedback": [item] }
    }).valid, false);
  }
});
