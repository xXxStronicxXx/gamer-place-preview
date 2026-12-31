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
export const MAX_HISTORY_EVENTS = 10000;

export function createHistoryEvent(input, id = `history-${Date.now()}`) {
  const title = String(input?.title || "").trim();
  const eventId = typeof id === "string" ? id.trim() : "";
  const type = String(input?.type || "");
  const source = String(input?.source || "manual");
  const occurredAt = input?.occurredAt || new Date().toISOString();
  const gameId = input?.gameId == null ? null : String(input.gameId);
  const dedupeKey = input?.dedupeKey == null ? null : String(input.dedupeKey).trim();
  if (input?.gameId != null && (typeof input.gameId !== "string" || input.gameId.length > 120)) return { valid: false, reason: "game-id" };

  if (!eventId || eventId.length > 180) return { valid: false, reason: "id" };
  if (!title || title.length > 160) return { valid: false, reason: "title" };
  if (!ALLOWED_TYPES.has(type)) return { valid: false, reason: "type" };
  if (!ALLOWED_SOURCES.has(source)) return { valid: false, reason: "source" };
  if (!Number.isFinite(Date.parse(occurredAt))) return { valid: false, reason: "date" };
  if (dedupeKey && dedupeKey.length > 180) return { valid: false, reason: "dedupe-key" };
  if (input?.durationMinutes !== undefined && (!Number.isSafeInteger(input.durationMinutes) || input.durationMinutes < 1 || input.durationMinutes > 1440)) return { valid: false, reason: "duration" };

  return {
    valid: true,
    value: {
      id: eventId, title, type, source, occurredAt: new Date(occurredAt).toISOString(),
      gameId, dedupeKey: dedupeKey || null,
      ...(input?.durationMinutes === undefined ? {} : { durationMinutes: input.durationMinutes }),
      details: String(input?.details || "").trim().slice(0, 1000)
    }
  };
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
    Date.parse(b.occurredAt) - Date.parse(a.occurredAt)
  ), reason: null };
}

export function filterHistoryEvents(events, filters = {}) {
  if (!Array.isArray(events)) return [];
  const type = String(filters.type || "");
  const gameId = String(filters.gameId || "");
  const source = String(filters.source || "");
  const query = String(filters.query || "").trim().toLocaleLowerCase();
  const localDayBoundary = (value, addDays = 0) => {
    if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    date.setDate(date.getDate() + addDays);
    return date.getTime();
  };
  const from = filters.from ? (localDayBoundary(filters.from) ?? -Infinity) : -Infinity;
  const to = filters.to ? (localDayBoundary(filters.to, 1) ?? Infinity) : Infinity;
  return events.filter(event =>
    event && typeof event === "object" &&
    typeof event.title === "string" && event.title.trim().length > 0 &&
    ALLOWED_TYPES.has(event.type) && ALLOWED_SOURCES.has(event.source) &&
    typeof event.occurredAt === "string" && Number.isFinite(Date.parse(event.occurredAt)) &&
    (!type || event.type === type) &&
    (!gameId || event.gameId === gameId) &&
    (!source || event.source === source) &&
    Date.parse(event.occurredAt) >= from && Date.parse(event.occurredAt) < to &&
    (!query || [event.title, event.details].some(value =>
      String(value || "").toLocaleLowerCase().includes(query)
    ))
  );
}


/** Update one event timestamp and keep the history newest-first. */
export function updateHistoryEventTimestamp(events, eventId, occurredAt) {
  if (!Array.isArray(events) || typeof eventId !== "string" || !eventId.trim()) {
    return { updated: false, events: Array.isArray(events) ? events : [], reason: "input" };
  }
  const timestamp = Date.parse(occurredAt);
  if (!Number.isFinite(timestamp)) return { updated: false, events, reason: "date" };
  const index = events.findIndex(event => event?.id === eventId);
  if (index < 0) return { updated: false, events, reason: "missing" };
  const updated = events.map((event, position) => position === index
    ? { ...event, occurredAt: new Date(timestamp).toISOString() }
    : event
  ).sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  return { updated: true, events: updated, reason: null };
}
