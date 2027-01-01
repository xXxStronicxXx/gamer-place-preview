import test from "node:test";
import assert from "node:assert/strict";
import { addScanFiles, createScanBatch, getScanBatchSummary, isSupportedScanImage, MAX_SCAN_FILE_BYTES, normalizeScanBatch, removeScanItem, setScanDetection, validateScanFile } from "../src/core/smart-sync.js";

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


test("Smart Sync detection metadata accepts only explicit strings and numeric confidence", () => {
  const batch = { id: "batch", items: [{ id: "item", status: "pending" }] };
  const hostile = { toString() { throw new Error("must not coerce"); } };
  const updated = setScanDetection(batch, "item", { gameName: hostile, summary: { text: "private" }, confidence: "0.95" });
  assert.deepEqual(updated.items[0].detected, { gameName: "", summary: "", confidence: 0 });
  const valid = setScanDetection(batch, "item", { gameName: "  Halo ", summary: " Campaign ", confidence: 1.5 });
  assert.deepEqual(valid.items[0].detected, { gameName: "Halo", summary: "Campaign", confidence: 1 });
});

test("restored Smart Sync batches deduplicate normalized fingerprints case-insensitively", () => {
  const baseItem = { name: "shot.png", type: "image/png", size: 10, status: "pending" };
  const restored = normalizeScanBatch({
    id: "batch",
    items: [
      { ...baseItem, id: "item-1", fingerprint: " Capture-A " },
      { ...baseItem, id: "item-2", fingerprint: "capture-a" },
      { ...baseItem, id: "item-3", fingerprint: "Capture-B" }
    ]
  });
  assert.deepEqual(restored.items.map(item => ({ id: item.id, fingerprint: item.fingerprint })), [
    { id: "item-1", fingerprint: "capture-a" },
    { id: "item-3", fingerprint: "capture-b" }
  ]);
});

test("restored Smart Sync metadata does not coerce malformed detection values", () => {
  const normalized = normalizeScanBatch({
    id: "batch",
    items: [{ id: "item", name: "shot.png", fingerprint: "shot", type: "image/png", size: 10, status: "review",
      detected: { gameName: 42, summary: ["not text"], confidence: "0.8" } }]
  });
  assert.deepEqual(normalized.items[0].detected, { gameName: "", summary: "", confidence: 0 });
});

test("Smart Sync rejects malformed file objects and safely normalizes batch IDs", () => {
  assert.deepEqual(validateScanFile([]), { valid: false, reason: "type" });
  assert.equal(validateScanFile({ type: 42, size: 10 }).valid, false);
  assert.equal(addScanFiles(null, [{ type: "image/png", size: 10, name: {} }]).added, 0);
  assert.equal(createScanBatch({ toString: () => "bad" }).id.startsWith("scan-"), true);
});


test("scan batch helpers safely ignore malformed entries", () => {
  const malformed = {
    id: "batch",
    items: [
      null,
      "invalid",
      { id: "valid", fingerprint: "shot", name: "shot.png", type: "image/png", size: 10, status: "pending" }
    ]
  };
  assert.doesNotThrow(() => addScanFiles(malformed, [file("image/png", 20, "next.png")]));
  const added = addScanFiles(malformed, [file("image/png", 20, "next.png")]);
  assert.equal(added.added, 1);
  assert.equal(added.batch.items.some(item => item.id === "valid"), true);
  assert.equal(added.batch.items.some(item => item.name === "next.png"), true);
  assert.deepEqual(requireScanSummary(malformed), { total: 1, pending: 1, review: 0, confirmed: 0 });
  assert.doesNotThrow(() => setScanDetection(malformed, "valid", { gameName: "Halo" }));
  assert.doesNotThrow(() => removeScanItem(malformed, "valid"));
});

function requireScanSummary(batch) {
  return getScanBatchSummary(batch);
}


test("scan batch summary counts only structurally valid items without coercion", () => {
  let coerced = false;
  const hostile = { toString() { coerced = true; throw new Error("must not coerce"); } };
  const batch = {
    id: "batch",
    items: [
      { id: "valid", fingerprint: "shot", name: "shot.png", type: "image/png", size: 10, status: "pending" },
      { id: hostile, fingerprint: "bad", name: "bad.png", type: "image/png", size: 10, status: "pending" },
      { id: "bad-status", fingerprint: "bad-status", name: "bad-status.png", type: "image/png", size: 10, status: hostile },
      { id: "bad-size", fingerprint: "bad-size", name: "bad-size.png", type: "image/png", size: Infinity, status: "review" }
    ]
  };
  assert.deepEqual(getScanBatchSummary(batch), { total: 1, pending: 1, review: 0, confirmed: 0 });
  assert.equal(coerced, false);
});


test("adding scan files drops malformed stored objects before duplicate and limit checks", () => {
  const batch = {
    id: "batch",
    items: [
      { id: "broken", fingerprint: "broken", name: "broken.png", type: "image/png", size: Infinity, status: "pending" },
      { id: "valid", fingerprint: "shot", name: "shot.png", type: "image/png", size: 10, status: "pending" }
    ]
  };
  const result = addScanFiles(batch, [file("image/png", 20, "next.png")]);
  assert.equal(result.added, 1);
  assert.deepEqual(result.batch.items.map(item => item.id), ["valid", "scan-item-2"]);
  assert.equal(getScanBatchSummary(result.batch).total, 2);
});


test("restored scan batches reject blank, padded, and oversized fingerprints", () => {
  const baseItem = { id: "item-1", name: "shot.png", fingerprint: "shot", type: "image/png", size: 10, status: "pending" };
  for (const fingerprint of ["", "   ", "f".repeat(502)]) {
    const restored = normalizeScanBatch({ id: "batch-1", items: [{ ...baseItem, fingerprint }] });
    assert.equal(restored.items.length, 0, JSON.stringify(fingerprint));
  }
  const padded = normalizeScanBatch({ id: "batch-1", items: [{ ...baseItem, fingerprint: " shot " }] });
  assert.equal(padded.items[0].fingerprint, "shot");
  const valid = normalizeScanBatch({ id: "batch-1", items: [baseItem] });
  assert.equal(valid.items[0].fingerprint, "shot");
});

test("restored scan batches normalize padded IDs and reject oversized identifiers", () => {
  const baseItem = { id: "item-1", name: "shot.png", fingerprint: "shot", type: "image/png", size: 10, status: "pending" };
  const padded = normalizeScanBatch({ id: " batch-1 ", items: [{ ...baseItem, id: " item-1 " }] });
  assert.equal(padded.id, "scan-restored");
  assert.equal(padded.items.length, 1);
  assert.equal(padded.items[0].id, "item-1");
  const oversized = normalizeScanBatch({ id: "batch-1", items: [{ ...baseItem, id: "i".repeat(81) }] });
  assert.equal(oversized.items.length, 0);
  const valid = normalizeScanBatch({ id: "batch-1", items: [baseItem] });
  assert.equal(valid.id, "batch-1");
  assert.equal(valid.items.length, 1);
});


test("Smart Sync rejects fractional and unsafe file sizes", () => {
  for (const size of [0.5, 1.25, Number.MAX_SAFE_INTEGER + 1, Infinity, NaN]) {
    assert.equal(validateScanFile(file("image/png", size)).valid, false, String(size));
  }
  const baseItem = { id: "item", name: "shot.png", fingerprint: "shot", type: "image/png", status: "pending" };
  for (const size of [0.5, 1.25, Number.MAX_SAFE_INTEGER + 1]) {
    const restored = normalizeScanBatch({ id: "batch", items: [{ ...baseItem, size }] });
    assert.equal(restored.items.length, 0, String(size));
  }
  assert.equal(normalizeScanBatch({ id: "batch", items: [{ ...baseItem, size: 10 }] }).items.length, 1);
});


test("Smart Sync stops scanning file collections after the first item beyond its limit", () => {
  let visited = 0;
  const files = {
    *[Symbol.iterator]() {
      for (let index = 0; index < 1000; index += 1) {
        visited += 1;
        yield file("image/png", 10, `capture-${index}.png`);
      }
    }
  };
  const result = addScanFiles(createScanBatch("bounded"), files);
  assert.equal(result.added, 30);
  assert.equal(result.rejected.length, 1);
  assert.equal(result.rejected[0].reason, "limit");
  assert.equal(visited, 31);
});

test("Smart Sync mutators leave oversized untrusted batches untouched", () => {
  let traversed = false;
  const items = new Proxy(Array.from({ length: 31 }, (_, index) => ({ id: `item-${index}` })), {
    get(target, property, receiver) {
      if (property === "some" || property === "filter" || property === "map") traversed = true;
      return Reflect.get(target, property, receiver);
    }
  });
  const batch = { id: "oversized", items };
  assert.equal(setScanDetection(batch, "item-0", { gameName: "Halo" }), batch);
  assert.equal(removeScanItem(batch, "item-0"), batch);
  assert.equal(traversed, false);
});


test("Smart Sync caps inspection of invalid file collections as well as accepted items", () => {
  let visited = 0;
  const files = {
    *[Symbol.iterator]() {
      for (let index = 0; index < 1000; index += 1) {
        visited += 1;
        yield file("application/octet-stream", 10, `invalid-${index}.bin`);
      }
    }
  };
  const result = addScanFiles(createScanBatch("bounded-invalid"), files);
  assert.equal(result.added, 0);
  assert.equal(result.rejected.length, 101);
  assert.equal(result.rejected[100].reason, "limit");
  assert.equal(visited, 101);
});


test("Smart Sync rejects oversized raw names, IDs, fingerprints and timestamps", () => {
  const oversizedName = { type: "image/png", size: 10, name: "n".repeat(181) };
  assert.equal(addScanFiles(createScanBatch("batch"), [oversizedName]).added, 0);
  const base = { id: "item-1", name: "shot.png", fingerprint: "capture", type: "image/png", size: 10, status: "pending" };
  assert.equal(normalizeScanBatch({ id: "batch", items: [{ ...base, id: "i".repeat(81) }] }).items.length, 0);
  assert.equal(normalizeScanBatch({ id: "batch", items: [{ ...base, name: "n".repeat(181) }] }).items.length, 0);
  assert.equal(normalizeScanBatch({ id: "batch", items: [{ ...base, fingerprint: "f".repeat(501) }] }).items.length, 0);
  assert.notEqual(normalizeScanBatch({ id: "batch", createdAt: "2".repeat(100000), items: [] }).createdAt, "2".repeat(100000));
});

test("Smart Sync detection text is sliced before trimming", () => {
  const batch = { id: "batch", items: [{ id: "item-1", name: "shot.png", fingerprint: "capture", type: "image/png", size: 10, status: "pending" }] };
  const result = setScanDetection(batch, "item-1", { gameName: " ".repeat(100000), summary: " ".repeat(100000), confidence: 0.5 });
  assert.equal(result.items[0].detected.gameName, "");
  assert.equal(result.items[0].detected.summary, "");
});


test("Smart Sync detection fields stay within normalized character limits", () => {
  const batch = { id: "batch", items: [{ id: "item-1", name: "shot.png", fingerprint: "capture", type: "image/png", size: 10, status: "pending" }] };
  const result = setScanDetection(batch, "item-1", {
    gameName: " ".repeat(1) + "G".repeat(100),
    summary: " ".repeat(1) + "S".repeat(300),
    confidence: 0.5
  });
  assert.equal(result.items[0].detected.gameName.length, 100);
  assert.equal(result.items[0].detected.summary.length, 300);
  assert.equal(normalizeScanBatch({ id: "i".repeat(101), items: [] }).id, "scan-restored");
});


test("new Smart Sync batches reject oversized raw IDs before trimming", () => {
  const batch = createScanBatch(" ".repeat(1) + "b".repeat(100000));
  assert.ok(batch.id.startsWith("scan-"));
  assert.ok(batch.id.length <= 100);
});
