import test from "node:test";
import assert from "node:assert/strict";
import { isValidScanMapPin } from "../src/core/scan-map-data.js";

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
