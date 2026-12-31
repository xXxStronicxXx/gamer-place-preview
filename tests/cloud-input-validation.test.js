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
