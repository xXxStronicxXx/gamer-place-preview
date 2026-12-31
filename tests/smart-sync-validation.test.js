const MAX_ITEMS = 30;
export const MAX_SCAN_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime"]);
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateScanFile(file) {
  if (!file || typeof file !== "object" || Array.isArray(file) || typeof file.type !== "string" || !ALLOWED_TYPES.has(file.type)) return { valid: false, reason: "type" };
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > MAX_SCAN_FILE_BYTES) return { valid: false, reason: "size" };
  return { valid: true };
}

export function isSupportedScanImage(file) {
  return validateScanFile(file).valid && ALLOWED_IMAGE_TYPES.has(file.type);
}

export function createScanBatch(id = `scan-${Date.now()}`) {
  const safeId = typeof id === "string" && id.trim() ? id.trim().slice(0, 100) : `scan-${Date.now()}`;
  return { id: safeId, createdAt: new Date().toISOString(), status: "collecting", items: [] };
}

export function addScanFiles(batch, files) {
  // Treat previously stored batch contents as untrusted, just like imported backups.
  const current = batch && Array.isArray(batch.items) ? normalizeScanBatch(batch) : createScanBatch();
  const next = [...current.items];
  const rejected = [];
  const seen = new Set(next.map(item => item.fingerprint));
  const source = files && typeof files[Symbol.iterator] === "function" ? files : [];
  for (const file of source) {
    if (next.length >= MAX_ITEMS) { rejected.push({ name: "Weitere Dateien", reason: "limit" }); break; }
    const validation = validateScanFile(file);
    if (!validation.valid) { rejected.push({ name: file?.name || "Datei", reason: validation.reason }); continue; }
    if (typeof file.name !== "string" || !file.name.trim()) { rejected.push({ name: "Datei", reason: "name" }); continue; }
    const modified = Number.isSafeInteger(file.lastModified) && file.lastModified >= 0 ? file.lastModified : 0;
    const fingerprint = [file.name, file.size, file.type, modified].join(":").toLowerCase();
    if (seen.has(fingerprint)) { rejected.push({ name: file.name, reason: "duplicate" }); continue; }
    seen.add(fingerprint);
    let sequence = next.length + 1;
    while (next.some(item => item.id === `scan-item-${sequence}`)) sequence += 1;
    next.push({ id: `scan-item-${sequence}`, fingerprint, name: file.name.trim().slice(0, 180), type: file.type, size: file.size, status: "pending", detected: null });
  }
  return { batch: { ...current, items: next }, added: next.length - current.items.length, rejected };
}

export function setScanDetection(batch, itemId, detection) {
  if (!batch || !Array.isArray(batch.items) || batch.items.length > MAX_ITEMS || !batch.items.some(item => item && typeof item === "object" && item.id === itemId)) return batch;
  const allowed = detection && typeof detection === "object" && !Array.isArray(detection) ? detection : {};
  const confidence = allowed.confidence;
  return { ...batch, items: batch.items.map(item => item && item.id === itemId ? {
    ...item, status: "review", detected: {
      gameName: typeof allowed.gameName === "string" ? allowed.gameName.trim().slice(0, 100) : "",
      summary: typeof allowed.summary === "string" ? allowed.summary.trim().slice(0, 300) : "",
      confidence: typeof confidence === "number" && Number.isFinite(confidence) ? Math.min(1, Math.max(0, confidence)) : 0
    }
  } : item) };
}

export function getScanBatchSummary(batch) {
  const items = normalizeScanBatch(batch).items;
  return { total: items.length, pending: items.filter(item => item.status === "pending").length, review: items.filter(item => item.status === "review").length, confirmed: items.filter(item => item.status === "confirmed").length };
}

export function removeScanItem(batch, itemId) {
  if (!batch || !Array.isArray(batch.items) || batch.items.length > MAX_ITEMS) return batch;
  return { ...batch, items: batch.items.filter(item => !item || typeof item !== "object" || item.id !== itemId) };
}

export function clearScanBatch(batch) {
  if (!batch || typeof batch !== "object") return createScanBatch();
  return { ...batch, status: "collecting", items: [] };
}

export function normalizeScanBatch(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || !Array.isArray(input.items)) return createScanBatch();
  const seenIds = new Set();
  const seenFingerprints = new Set();
  const items = [];
  for (const item of input.items.slice(0, MAX_ITEMS)) {
    if (!item || typeof item.id !== "string" || !item.id.trim() || item.id.length > 80 ||
      typeof item.name !== "string" || typeof item.fingerprint !== "string" ||
      !item.fingerprint.trim() || item.fingerprint.trim().length > 500 ||
      !ALLOWED_TYPES.has(item.type) || !Number.isSafeInteger(item.size) ||
      item.size <= 0 || item.size > MAX_SCAN_FILE_BYTES ||
      !["pending", "review", "confirmed"].includes(item.status)) continue;
    const id = item.id.trim().slice(0, 80);
    const name = item.name.trim().slice(0, 180);
    const fingerprint = item.fingerprint.trim().toLowerCase();
    if (!id || !name || !fingerprint || seenIds.has(id) || seenFingerprints.has(fingerprint)) continue;
    seenIds.add(id);
    seenFingerprints.add(fingerprint);
    items.push({
      id, name, fingerprint,
      type: item.type, size: item.size, status: item.status,
      detected: ["review", "confirmed"].includes(item.status) && item.detected && typeof item.detected === "object" && !Array.isArray(item.detected) ? {
        gameName: typeof item.detected.gameName === "string" ? item.detected.gameName.trim().slice(0, 100) : "",
        summary: typeof item.detected.summary === "string" ? item.detected.summary.trim().slice(0, 300) : "",
        confidence: typeof item.detected.confidence === "number" && Number.isFinite(item.detected.confidence) ? Math.min(1, Math.max(0, item.detected.confidence)) : 0
      } : null
    });
  }
  return {
    id: typeof input.id === "string" && input.id.trim() && input.id.trim() === input.id ? input.id.slice(0, 100) : "scan-restored",
    createdAt: typeof input.createdAt === "string" && Number.isFinite(Date.parse(input.createdAt)) ? input.createdAt : new Date().toISOString(),
    status: "collecting", items
  };
}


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
  assert.equal(result.rejected.length, 1);
  assert.equal(result.rejected[0].reason, "limit");
  assert.equal(visited, 101);
});
