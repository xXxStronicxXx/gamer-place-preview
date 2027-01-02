import test from "node:test";
import assert from "node:assert/strict";
import { getScanMapImageLayout, getScanMapImagePoint, isValidScanMapPin, normalizeScanMapPinGroups, normalizeScanMapPins, removeScanMapPin } from "../src/core/scan-map-data.js";
import { readScanMapPins } from "../src/core/scan-map.js";

test("scan-map pin validation accepts bounded coordinates and optional metadata", () => {
  assert.equal(isValidScanMapPin({ x: 0, y: 1, label: "Secret" }), true);
  assert.equal(isValidScanMapPin({ x: 0.5, y: 0.25, label: "Secret", gameId: "game-1", gameName: "Halo", createdAt: "2026-12-31T12:00:00.000Z" }), true);
});

test("scan-map pin validation rejects malformed coordinates and metadata", () => {
  const valid = { x: 0.5, y: 0.5, label: "Secret" };
  const invalid = [
    null, [], "pin", { ...valid, x: -0.1 }, { ...valid, y: 1.1 },
    { ...valid, x: "0.5" }, { ...valid, label: " " },
    { ...valid, label: "x".repeat(81) }, { ...valid, gameId: 7 },
    { ...valid, gameName: {} }, { ...valid, createdAt: "not-a-date" },
    { ...valid, createdAt: 123 }
  ];
  for (const pin of invalid) assert.equal(isValidScanMapPin(pin), false);
});

test("scan-map pin validation rejects padded game IDs", () => {
  assert.equal(isValidScanMapPin({ x: 0.5, y: 0.5, label: "Secret", gameId: " game-1 " }), false);
  assert.equal(isValidScanMapPin({ x: 0.5, y: 0.5, label: "Secret", gameId: "game-1" }), true);
});

test("scan-map removal uses the visible valid-pin index after malformed entries", () => {
  const first = { x: 0.1, y: 0.1, label: "First" };
  const second = { x: 0.2, y: 0.2, label: "Second" };
  const third = { x: 0.3, y: 0.3, label: "Third" };
  const stored = [null, first, { x: 2, y: 0, label: "Invalid" }, second, third];
  assert.deepEqual(normalizeScanMapPins(stored), [first, second, third]);
  assert.deepEqual(removeScanMapPin(stored, 1), [first, third]);
});

test("scan-map removal safely handles invalid and out-of-range visible indexes", () => {
  const pins = [{ x: 0.1, y: 0.1, label: "First" }];
  assert.deepEqual(removeScanMapPin(pins, -1), pins);
  assert.deepEqual(removeScanMapPin(pins, 1), pins);
  assert.deepEqual(removeScanMapPin(pins, 0.5), pins);
});

test("scan-map normalization bounds raw pin scanning", () => {
  const valid = { x: 0.5, y: 0.5, label: "Visible" };
  const pins = [...Array(10000).fill(null), valid];
  assert.deepEqual(normalizeScanMapPins(pins), []);
  const withinBound = [...Array(9999).fill(null), valid];
  assert.deepEqual(normalizeScanMapPins(withinBound), [valid]);
});

test("scan-map storage reads use the bounded storage adapter", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    let stored = JSON.stringify({ "image:1": [{ x: 0.5, y: 0.5, label: "Camp" }] });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: { getItem: key => key === "gamer-place-scan-map-pins" ? stored : null }
    });
    assert.equal(readScanMapPins()["image:1"][0].label, "Camp");
    stored = "x".repeat(5 * 1024 * 1024 + 1);
    assert.deepEqual({ ...readScanMapPins() }, {});
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});

test("scan-map group normalization bounds fingerprints, pin totals, and case collisions", () => {
  const valid = { x: 0.5, y: 0.5, label: "Camp" };
  const groups = {
    "image:one": [valid],
    "IMAGE:ONE": [{ ...valid, label: "Duplicate key" }],
    " image:two": [valid],
    "image:three": [null, valid]
  };
  assert.deepEqual({ ...normalizeScanMapPinGroups(groups) }, {
    "image:one": [valid],
    "image:three": [valid]
  });
  const oversized = Object.fromEntries(Array.from({ length: 2001 }, (_, index) => ["image:" + index, [valid]]));
  assert.equal(Object.keys(normalizeScanMapPinGroups(oversized)).length, 2000);
  const tooManyPins = Object.fromEntries(Array.from({ length: 21 }, (_, index) => ["image:" + index, Array(500).fill(valid)]));
  assert.equal(Object.keys(normalizeScanMapPinGroups(tooManyPins)).length, 20);
});


test("scan-map group normalization applies one global raw-pin inspection budget", () => {
  const groups = {
    "image:large": Array(10000).fill(null),
    "image:later": [{ x: 0.5, y: 0.5, label: "Must not be inspected" }]
  };
  const normalized = normalizeScanMapPinGroups(groups);
  assert.deepEqual({ ...normalized }, { "image:large": [] });
});


test("scan-map pin validation rejects oversized raw labels and timestamps", () => {
  const base = { x: 0.5, y: 0.5, label: "Secret" };
  assert.equal(isValidScanMapPin({ ...base, label: " ".repeat(100000) }), false);
  assert.equal(isValidScanMapPin({ ...base, createdAt: "2".repeat(100000) }), false);
  assert.equal(isValidScanMapPin({ ...base, createdAt: "2026-12-31T12:00:00.000Z" }), true);
});


test("scan-map normalization rejects oversized fingerprint keys before trimming", () => {
  const groups = { ["f".repeat(100000)]: [{ x: 0.5, y: 0.5, label: "Secret" }] };
  assert.deepEqual({ ...normalizeScanMapPinGroups(groups) }, {});
});

 
test("scan-map image layout accounts for object-fit contain letterboxing", () => {
  const image = { complete: true, naturalWidth: 1000, naturalHeight: 500, getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 400 }) };
  assert.deepEqual(getScanMapImageLayout(image), { left: 0, top: 100, width: 400, height: 200 });
  assert.equal(getScanMapImageLayout({ ...image, complete: false }), null);
  assert.equal(getScanMapImageLayout({ ...image, naturalWidth: 0 }), null);
});

test("scan-map pointer coordinates reject letterbox space and normalize the image area", () => {
  const image = { complete: true, naturalWidth: 1000, naturalHeight: 500, getBoundingClientRect: () => ({ left: 10, top: 20, width: 400, height: 400 }) };
  assert.equal(getScanMapImagePoint(image, 210, 70), null);
  assert.equal(getScanMapImagePoint(image, 210, 321), null);
  assert.deepEqual(getScanMapImagePoint(image, 10, 120), { x: 0, y: 0 });
  assert.deepEqual(getScanMapImagePoint(image, 210, 220), { x: 0.5, y: 0.5 });
  assert.deepEqual(getScanMapImagePoint(image, 410, 320), { x: 1, y: 1 });
  assert.equal(getScanMapImagePoint(image, 411, 320), null);
});
