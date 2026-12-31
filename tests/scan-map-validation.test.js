import test from "node:test";
import assert from "node:assert/strict";
import { isValidScanMapPin, normalizeScanMapPins, removeScanMapPin } from "../src/core/scan-map-data.js";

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
