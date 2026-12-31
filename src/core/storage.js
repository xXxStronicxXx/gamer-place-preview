/**
 * Local storage adapter for the browser demo.
 * Centralizes JSON parsing and handles unavailable/quota-limited storage.
 * This is not a cloud-sync or security boundary.
 */
export const MAX_STORAGE_VALUE_LENGTH = 5 * 1024 * 1024;

function getStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

function isValidKey(key) {
  return typeof key === "string" && key.length > 0 && key.length <= 120 && key.trim() === key;
}

export function readJson(key, fallback = null) {
  if (!isValidKey(key)) return fallback;
  try {
    const raw = getStorage()?.getItem(key);
    if (raw === null || raw === undefined || raw.length > MAX_STORAGE_VALUE_LENGTH) return fallback;
    return JSON.parse(raw);
  } catch { return fallback; }
}

export function writeJson(key, value) {
  if (!isValidKey(key)) return false;
  try {
    const storage = getStorage();
    if (!storage) return false;
    const serialized = JSON.stringify(value);
    if (typeof serialized !== "string" || serialized.length > MAX_STORAGE_VALUE_LENGTH) return false;
    storage.setItem(key, serialized);
    return true;
  } catch { return false; }
}

export function readText(key, fallback = "") {
  if (!isValidKey(key)) return fallback;
  try {
    const value = getStorage()?.getItem(key);
    return value === null || value === undefined || value.length > MAX_STORAGE_VALUE_LENGTH ? fallback : value;
  } catch { return fallback; }
}

export function writeText(key, value) {
  if (!isValidKey(key) || typeof value !== "string" || value.length > MAX_STORAGE_VALUE_LENGTH) return false;
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, value);
    return true;
  } catch { return false; }
}
