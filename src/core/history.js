/**
 * Personal gaming-history helpers.
 * Events are local demo records for now; server validation and sync provenance
 * must be added before production use.
 */

const ALLOWED_TYPES = new Set([
  "game-added", "game-status", "objective-completed", "achievement-unlocked",
  "collectible-found", "note", "play-session", "manual-sync-confirmed", "level-up", "prestige"
]);
const ALLOWED_SOURCES = new Set(["manual", "screenshot", "video", "xbox"]);
const textValue = value => typeof value === "string" ? value : "";
const isValidCalendarDate = value => {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(value);
  if (!match) return true;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month - 1];
};
export const isValidHistoryTimestamp = value => typeof value === "string" && value.length <= 64 &&
  isValidCalendarDate(value) && Number.isFinite(Date.parse(value));
const validTimestamp = isValidHistoryTimestamp;
const safeTimestamp = value => validTimestamp(value) ? Date.parse(value) : -Infinity;
export const MAX_HISTORY_EVENTS = 10000;

export function createHistoryEvent(input, id = `history-${Date.now()}`) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { valid: false, reason: "input" };
  const rawTitle = typeof input.title === "string" ? input.title : "";
  const eventId = typeof id === "string" ? id : "";
  const type = typeof input.type === "string" ? input.type : "";
  const source = input.source === undefined ? "manual" : input.source;
  const occurredAt = input.occurredAt === undefined ? new Date().toISOString() : input.occurredAt;
  const gameId = input.gameId === undefined || input.gameId === null ? null : input.gameId;
  const dedupeKey = input.dedupeKey === undefined || input.dedupeKey === null ? null : input.dedupeKey;
  const hasDuration = input.durationMinutes !== undefined;

  if (!eventId || eventId.length > 180 || !eventId.trim() || eventId.trim() !== eventId) return { valid: false, reason: "id" };
  if (rawTitle.length > 160) return { valid: false, reason: "title" };
  const title = rawTitle.trim();
  if (!title) return { valid: false, reason: "title" };
  if (!ALLOWED_TYPES.has(type)) return { valid: false, reason: "type" };
  if (typeof source !== "string" || !ALLOWED_SOURCES.has(source)) return { valid: false, reason: "source" };
  if (!validTimestamp(occurredAt)) return { valid: false, reason: "date" };
  if (gameId !== null && (typeof gameId !== "string" || gameId.length > 120 || !gameId.trim() || gameId.trim() !== gameId)) return { valid: false, reason: "game-id" };
  if (dedupeKey !== null && (typeof dedupeKey !== "string" || dedupeKey.length > 180 || dedupeKey.trim() !== dedupeKey || !dedupeKey.trim())) return { valid: false, reason: "dedupe-key" };
  if (hasDuration && (!Number.isSafeInteger(input.durationMinutes) || input.durationMinutes < 1 || input.durationMinutes > 1440)) return { valid: false, reason: "duration" };
  if ((type === "play-session") !== hasDuration) return { valid: false, reason: "duration" };
  if (input.details !== undefined && (typeof input.details !== "string" || input.details.length > 1000)) return { valid: false, reason: "details" };

  return {
    valid: true,
    value: {
      id: eventId, title, type, source, occurredAt: new Date(occurredAt).toISOString(),
      gameId, dedupeKey: typeof dedupeKey === "string" && dedupeKey.trim() ? dedupeKey.trim() : null,
      ...(hasDuration ? { durationMinutes: input.durationMinutes } : {}),
      details: (input.details || "").trim()
    }
  };
}


/**
 * Validate stored history records before the UI consumes them.
 * Invalid records are ignored in memory; the original local backup is untouched.
 */
export function normalizeStoredHistory(input) {
  if (!Array.isArray(input)) return [];
  const normalized = [];
  const seenIds = new Set();
  const seenDedupeKeys = new Set();
  for (const event of input.slice(0, MAX_HISTORY_EVENTS)) {
    if (!event || typeof event !== "object" || Array.isArray(event)) continue;
    const id = typeof event.id === "string" && event.id.length <= 180 ? event.id : "";
    const dedupeKey = typeof event.dedupeKey === "string" && event.dedupeKey.length <= 180 ? event.dedupeKey : "";
    if (!id || seenIds.has(id) || (dedupeKey && seenDedupeKeys.has(dedupeKey))) continue;
    const result = createHistoryEvent(event, id);
    if (!result.valid) continue;
    seenIds.add(id);
    if (result.value.dedupeKey) seenDedupeKeys.add(result.value.dedupeKey);
    normalized.push(result.value);
  }
  return normalized.sort((a, b) => safeTimestamp(b.occurredAt) - safeTimestamp(a.occurredAt));
}

export function addHistoryEvent(events, input, id) {
  const current = Array.isArray(events) ? events : [];
  if (current.length >= MAX_HISTORY_EVENTS) return { added: false, events: current, reason: "limit" };
  const result = createHistoryEvent(input, id);
  if (!result.valid) return { added: false, events: current, reason: result.reason };
  const event = result.value;
  const duplicate = current.some(item =>
    item?.id === event.id ||
    (event.dedupeKey && item?.dedupeKey === event.dedupeKey)
  );
  if (duplicate) return { added: false, events: current, reason: "duplicate" };
  return { added: true, events: [...current, event].sort((a, b) =>
    safeTimestamp(b?.occurredAt) - safeTimestamp(a?.occurredAt)
  ), reason: null };
}

export function filterHistoryEvents(events, filters = {}) {
  if (!Array.isArray(events)) return [];
  filters = filters && typeof filters === "object" && !Array.isArray(filters) ? filters : {};
  const type = textValue(filters.type);
  const gameId = textValue(filters.gameId);
  const source = textValue(filters.source);
  const rawQuery = textValue(filters.query);
  if (rawQuery.length > 160) return [];
  const query = rawQuery.trim().toLocaleLowerCase();
  const localDayBoundary = (value, addDays = 0) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    date.setDate(date.getDate() + addDays);
    return date.getTime();
  };
  const from = filters.from ? (localDayBoundary(filters.from) ?? -Infinity) : -Infinity;
  const to = filters.to ? (localDayBoundary(filters.to, 1) ?? Infinity) : Infinity;
  return events.slice(0, MAX_HISTORY_EVENTS).filter(event =>
    event && typeof event === "object" &&
    typeof event.title === "string" && event.title.length <= 160 && event.title.trim().length > 0 &&
    (event.details === undefined || typeof event.details !== "string" || event.details.length <= 1000) &&
    (event.gameId === undefined || event.gameId === null || (typeof event.gameId === "string" && event.gameId.length > 0 && event.gameId.length <= 120 && event.gameId.trim() === event.gameId)) &&
    (event.id === undefined || (typeof event.id === "string" && event.id.length > 0 && event.id.length <= 180 && event.id.trim() === event.id)) &&
    (event.dedupeKey === undefined || event.dedupeKey === null || (typeof event.dedupeKey === "string" && event.dedupeKey.length > 0 && event.dedupeKey.length <= 180 && event.dedupeKey.trim() === event.dedupeKey)) &&
    (event.type === "play-session"
      ? Number.isSafeInteger(event.durationMinutes) && event.durationMinutes >= 1 && event.durationMinutes <= 1440
      : event.durationMinutes === undefined) &&
    ALLOWED_TYPES.has(event.type) && ALLOWED_SOURCES.has(event.source) &&
    validTimestamp(event.occurredAt) &&
    (!type || event.type === type) &&
    (!gameId || event.gameId === gameId) &&
    (!source || event.source === source) &&
    Date.parse(event.occurredAt) >= from && Date.parse(event.occurredAt) < to &&
    (!query || [event.title, event.details].some(value =>
      textValue(value).toLocaleLowerCase().includes(query)
    ))
  );
}


/** Update one event timestamp and keep the history newest-first. */
export function updateHistoryEventTimestamp(events, eventId, occurredAt) {
  if (!Array.isArray(events) || typeof eventId !== "string" || !eventId.trim() || eventId.trim() !== eventId || eventId.length > 180) {
    return { updated: false, events: Array.isArray(events) ? events : [], reason: "input" };
  }
  if (events.length > MAX_HISTORY_EVENTS) return { updated: false, events, reason: "limit" };
  const timestamp = validTimestamp(occurredAt) ? Date.parse(occurredAt) : NaN;
  if (!Number.isFinite(timestamp)) return { updated: false, events, reason: "date" };
  const index = events.findIndex(event => event?.id === eventId);
  if (index < 0) return { updated: false, events, reason: "missing" };
  const updated = events.map((event, position) => position === index
    ? { ...event, occurredAt: new Date(timestamp).toISOString() }
    : event
  ).sort((a, b) => safeTimestamp(b?.occurredAt) - safeTimestamp(a?.occurredAt));
  return { updated: true, events: updated, reason: null };
}
