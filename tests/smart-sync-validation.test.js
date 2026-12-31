import test from "node:test";
import assert from "node:assert/strict";
import { addScanFiles, isSupportedScanImage, MAX_SCAN_FILE_BYTES, normalizeScanBatch, setScanDetection, validateScanFile } from "../src/core/smart-sync.js";

const file = (type, size, name = "capture") => ({ type, size, name, lastModified: 1 });

test("Smart Sync accepts only supported image and video types within the shared size limit", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime"]) {
    assert.equal(validateScanFile(file(type, 1)).valid, true, type);
    assert.equal(validateScanFile(file(type, MAX_SCAN_FILE_BYTES)).valid, true, type);
  }
  for (const type of ["image/gif", "image/svg+xml", "text/plain", "application/octet-stream"]) {
    assert.deepEqual(validateScanFile(file(type, 1)), { valid: false, reason: "type" });
  }
  assert.equal(validateScanFile(file("image/png", 0)).reason, "size");
  assert.equal(validateScanFile(file("image/png", MAX_SCAN_FILE_BYTES + 1)).reason, "size");
  assert.equal(validateScanFile(null).reason, "type");
});

test("scan-map image selection excludes unsupported image formats and oversized files", () => {
  assert.equal(isSupportedScanImage(file("image/png", 1024)), true);
  assert.equal(isSupportedScanImage(file("image/svg+xml", 1024)), false);
  assert.equal(isSupportedScanImage(file("image/jpeg", MAX_SCAN_FILE_BYTES + 1)), false);
  assert.equal(isSupportedScanImage(file("video/mp4", 1024)), false);
});

test("Smart Sync reports rejected file reasons consistently", () => {
  const result = addScanFiles(null, [
    file("image/png", 1024, "good.png"),
    file("image/gif", 1024, "bad.gif"),
    file("video/mp4", MAX_SCAN_FILE_BYTES + 1, "huge.mp4")
  ]);
  assert.equal(result.added, 1);
  assert.deepEqual(result.rejected.map(item => item.reason), ["type", "size"]);
});

test("scan metadata arrays are discarded instead of treated as detection objects", () => {
  const batch = { id: "batch", items: [{ id: "item", name: "shot.png", fingerprint: "shot", type: "image/png", size: 10, status: "review", detected: ["unexpected"] }] };
  assert.equal(normalizeScanBatch(batch).items[0].detected, null);
  const updated = setScanDetection({ id: "batch", items: [{ id: "item", status: "pending" }] }, "item", ["unexpected"]);
  assert.deepEqual(updated.items[0].detected, { gameName: "", summary: "", confidence: 0 });
});
