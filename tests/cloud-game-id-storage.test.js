import test from "node:test";
import assert from "node:assert/strict";
import { CLOUD_GAME_ID_MAP_KEY, prepareAndStoreCloudGameIds } from "../src/core/cloud-game-id-storage.js";

const uuid = value => `123e4567-e89b-42d3-a456-42661417400${value}`;

function memoryStorage(initial = null) {
  const values = new Map();
  if (initial !== null) values.set(CLOUD_GAME_ID_MAP_KEY, initial);
  return {
    writes: 0,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { this.writes += 1; values.set(key, value); }
  };
}

test("cloud ID preparation refuses unavailable storage without throwing", () => {
  for (const storage of [null, {}, { getItem() {} }, { setItem() {} }]) {
    const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(0));
    assert.equal(result.valid, false);
  }
});

test("cloud ID preparation refuses corrupted stored JSON without writing", () => {
  const storage = memoryStorage("{broken-json");
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(0));
  assert.equal(result.valid, false);
  assert.equal(storage.writes, 0);
});

test("cloud ID preparation preserves existing mappings and writes only newly added IDs", () => {
  const storage = memoryStorage(JSON.stringify({ "local-1": uuid(0) }));
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }, { id: "local-2" }], storage, () => uuid(1));
  assert.equal(result.valid, true);
  assert.equal(result.stored, true);
  assert.equal(result.map["local-1"], uuid(0));
  assert.equal(result.map["local-2"], uuid(1));
  assert.equal(storage.writes, 1);
  assert.deepEqual(JSON.parse(storage.getItem(CLOUD_GAME_ID_MAP_KEY)), result.map);
});

test("cloud ID preparation does not rewrite a complete stable mapping", () => {
  const storage = memoryStorage(JSON.stringify({ "local-1": uuid(0) }));
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(1));
  assert.equal(result.valid, true);
  assert.equal(result.stored, false);
  assert.equal(storage.writes, 0);
});

test("cloud ID preparation rejects invalid existing UUID values without overwriting them", () => {
  const original = JSON.stringify({ "local-1": { unexpected: true } });
  const storage = memoryStorage(original);
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(0));
  assert.equal(result.valid, false);
  assert.equal(storage.getItem(CLOUD_GAME_ID_MAP_KEY), original);
  assert.equal(storage.writes, 0);
});

test("cloud ID preparation reports storage write failures without claiming success", () => {
  const storage = {
    getItem: () => null,
    setItem() { throw new Error("quota exceeded"); }
  };
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(0));
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /nicht gespeichert/);
});

test("cloud ID preparation reports read-back mismatches", () => {
  const storage = {
    getItem: () => null,
    setItem() {}
  };
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(0));
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /nicht zuverlässig gespeichert/);
});

test("cloud ID preparation rejects oversized stored JSON before parsing", () => {
  const storage = memoryStorage(" ".repeat(500001));
  const result = prepareAndStoreCloudGameIds([{ id: "local-1" }], storage, () => uuid(0));
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /zu groß/);
  assert.equal(storage.writes, 0);
});
