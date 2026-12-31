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
