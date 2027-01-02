const DEFAULT_SETTINGS = Object.freeze({
  theme: "graphite",
  reducedMotion: false,
  sounds: false,
  privateProfile: true
});

const ALLOWED_THEMES = new Set(["graphite", "moss", "earth"]);
const ALLOWED_FEEDBACK_TYPES = new Set(["bug", "idea", "other"]);
const MAX_FEEDBACK_ITEMS = 1000;

function boundedString(value, maxLength) {
  return typeof value === "string" && value.length <= maxLength ? value.trim() : "";
}

export function normalizeStoredSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ...DEFAULT_SETTINGS };
  return {
    theme: ALLOWED_THEMES.has(input.theme) ? input.theme : DEFAULT_SETTINGS.theme,
    reducedMotion: input.reducedMotion === true,
    sounds: input.sounds === true,
    privateProfile: input.privateProfile !== false
  };
}

export function normalizeStoredFeedback(input) {
  if (!Array.isArray(input)) return [];
  const normalized = [];
  const seen = new Set();
  for (const item of input.slice(-MAX_FEEDBACK_ITEMS)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const id = boundedString(item.id, 180);
    const title = boundedString(item.title, 120);
    const description = boundedString(item.description, 2000);
    const createdAt = boundedString(item.createdAt, 64);
    if (!id || seen.has(id) || !title || !description ||
      !createdAt || !Number.isFinite(Date.parse(createdAt))) continue;
    seen.add(id);
    normalized.push({
      id,
      type: ALLOWED_FEEDBACK_TYPES.has(item.type) ? item.type : "other",
      title,
      description,
      appVersion: boundedString(item.appVersion, 20),
      device: boundedString(item.device, 300),
      createdAt,
      status: boundedString(item.status, 40) || "Lokal gespeichert"
    });
  }
  return normalized;
}

export { DEFAULT_SETTINGS, MAX_FEEDBACK_ITEMS };
