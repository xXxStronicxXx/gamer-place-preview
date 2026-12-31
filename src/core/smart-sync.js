const MAX_ITEMS = 30;
export const MAX_SCAN_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime"]);
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validateScanFile(file) {
  if (!file || typeof file !== "object" || !ALLOWED_TYPES.has(file.type)) return { valid: false, reason: "type" };
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_SCAN_FILE_BYTES) return { valid: false, reason: "size" };
  return { valid: true };
}

export function isSupportedScanImage(file) {
  return validateScanFile(file).valid && ALLOWED_IMAGE_TYPES.has(file.type);
}

export function createScanBatch(id = `scan-${Date.now()}`) {
  return { id, createdAt: new Date().toISOString(), status: "collecting", items: [] };
}

export function addScanFiles(batch, files) {
  const current = batch && Array.isArray(batch.items) ? batch : createScanBatch();
  const next = [...current.items];
  const rejected = [];
  const seen = new Set(next.map(item => item.fingerprint));
  for (const file of Array.from(files || [])) {
    if (next.length >= MAX_ITEMS) { rejected.push({ name: file?.name || "Datei", reason: "limit" }); continue; }
    const validation = validateScanFile(file);
    if (!validation.valid) { rejected.push({ name: file?.name || "Datei", reason: validation.reason }); continue; }
    const fingerprint = [file.name, file.size, file.type, file.lastModified || 0].join(":").toLowerCase();
    if (seen.has(fingerprint)) { rejected.push({ name: file.name, reason: "duplicate" }); continue; }
    seen.add(fingerprint);
    let sequence = next.length + 1;
    while (next.some(item => item.id === `scan-item-${sequence}`)) sequence += 1;
    next.push({ id: `scan-item-${sequence}`, fingerprint, name: String(file.name).slice(0, 180), type: file.type, size: file.size, status: "pending", detected: null });
  }
  return { batch: { ...current, items: next }, added: next.length - current.items.length, rejected };
}

export function setScanDetection(batch, itemId, detection) {
  if (!batch || !Array.isArray(batch.items) || !batch.items.some(item => item.id === itemId)) return batch;
  const allowed = detection && typeof detection === "object" && !Array.isArray(detection) ? detection : {};
  const confidence = Number(allowed.confidence);
  return { ...batch, items: batch.items.map(item => item.id === itemId ? {
    ...item, status: "review", detected: {
      gameName: String(allowed.gameName || "").trim().slice(0, 100),
      summary: String(allowed.summary || "").trim().slice(0, 300),
      confidence: Number.isFinite(confidence) ? Math.min(1, Math.max(0, confidence)) : 0
    }
  } : item) };
}

export function getScanBatchSummary(batch) {
  const items = Array.isArray(batch?.items) ? batch.items : [];
  return { total: items.length, pending: items.filter(item => item.status === "pending").length, review: items.filter(item => item.status === "review").length, confirmed: items.filter(item => item.status === "confirmed").length };
}

export function removeScanItem(batch, itemId) {
  if (!batch || !Array.isArray(batch.items)) return batch;
  return { ...batch, items: batch.items.filter(item => item.id !== itemId) };
}

export function clearScanBatch(batch) {
  if (!batch || typeof batch !== "object") return createScanBatch();
  return { ...batch, status: "collecting", items: [] };
}

export function normalizeScanBatch(input) {
  if (!input || typeof input !== "object" || !Array.isArray(input.items)) return createScanBatch();
  const seenIds = new Set();
  const seenFingerprints = new Set();
  const items = [];
  for (const item of input.items.slice(0, MAX_ITEMS)) {
    if (!item || typeof item.id !== "string" || !item.id.trim() ||
      typeof item.name !== "string" || typeof item.fingerprint !== "string" ||
      !ALLOWED_TYPES.has(item.type) || !Number.isFinite(item.size) ||
      item.size <= 0 || item.size > MAX_SCAN_FILE_BYTES ||
      !["pending", "review", "confirmed"].includes(item.status)) continue;
    const id = item.id.trim().slice(0, 80);
    const name = item.name.trim().slice(0, 180);
    const fingerprint = item.fingerprint.trim().slice(0, 500).toLowerCase();
    if (!id || !name || !fingerprint || seenIds.has(id) || seenFingerprints.has(fingerprint)) continue;
    seenIds.add(id);
    seenFingerprints.add(fingerprint);
    items.push({
      id, name, fingerprint,
      type: item.type, size: item.size, status: item.status,
      detected: ["review", "confirmed"].includes(item.status) && item.detected && typeof item.detected === "object" && !Array.isArray(item.detected) ? {
        gameName: String(item.detected.gameName || "").trim().slice(0, 100),
        summary: String(item.detected.summary || "").trim().slice(0, 300),
        confidence: Number.isFinite(Number(item.detected.confidence)) ? Math.min(1, Math.max(0, Number(item.detected.confidence))) : 0
      } : null
    });
  }
  return {
    id: typeof input.id === "string" ? input.id.slice(0, 100) : "scan-restored",
    createdAt: typeof input.createdAt === "string" && Number.isFinite(Date.parse(input.createdAt)) ? input.createdAt : new Date().toISOString(),
    status: "collecting", items
  };
}
