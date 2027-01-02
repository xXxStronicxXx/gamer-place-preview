import test from "node:test";
import assert from "node:assert/strict";
import { buildStableGameIdMap } from "../src/core/cloud-game-ids.js";

const uuid = value => `123e4567-e89b-42d3-a456-42661417400${value}`;

test("stable cloud ID mapping creates one UUID per local game and preserves existing IDs", () => {
  let nextId = 0;
  const first = buildStableGameIdMap([{ id: "local-1" }, { id: "local-2" }], {}, () => uuid(nextId++));
  assert.equal(first.valid, true);
  assert.equal(first.added, 2);
  assert.equal(first.map["local-1"], uuid(0));
  assert.equal(first.map["local-2"], uuid(1));
  const second = buildStableGameIdMap([{ id: "local-1" }, { id: "local-2" }, { id: "local-3" }], first.map, () => uuid(2));
  assert.equal(second.valid, true);
  assert.equal(second.added, 1);
  assert.equal(second.map["local-1"], uuid(0));
  assert.equal(second.map["local-3"], uuid(2));
});

test("stable cloud ID mapping rejects duplicate generated UUIDs", () => {
  const result = buildStableGameIdMap([{ id: "one" }, { id: "two" }], {}, () => uuid(0));
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /eindeutige Cloud-UUID/);
});

test("stable cloud ID mapping rejects malformed and duplicate stored UUIDs", () => {
  assert.equal(buildStableGameIdMap([], { one: "invalid" }).valid, false);
  assert.equal(buildStableGameIdMap([], { one: uuid(0), two: uuid(0) }).valid, false);
});

test("stable cloud ID mapping rejects unsafe, blank and oversized local IDs", () => {
  for (const id of ["__proto__", "constructor", "prototype", " ", "x".repeat(121), "local-id "]) {
    const result = buildStableGameIdMap([{ id }], {}, () => uuid(0));
    assert.equal(result.valid, false, id);
  }
  const polluted = JSON.parse(`{"__proto__":"${uuid(0)}"}`);
  assert.equal(buildStableGameIdMap([], polluted).valid, false);
});

test("stable cloud ID mapping enforces the supported library size", () => {
  const tooMany = Array.from({ length: 2001 }, (_, index) => ({ id: `game-${index}` }));
  assert.equal(buildStableGameIdMap(tooMany, {}, () => uuid(0)).valid, false);
});

test("stable cloud ID mapping rejects object-valued stored UUIDs without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const result = buildStableGameIdMap([], { one: hostile });
  assert.equal(result.valid, false);
  assert.equal(coerced, false);
});

test("stable cloud ID mapping rejects non-string generated UUIDs without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const result = buildStableGameIdMap([{ id: "one" }], {}, () => hostile);
  assert.equal(result.valid, false);
  assert.equal(coerced, false);
});


test("stable cloud ID mapping rejects duplicate local game IDs", () => {
  const result = buildStableGameIdMap([{ id: "local-1" }, { id: "local-1" }], {}, () => uuid(0));
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /doppelte lokale IDs/);
});
