/**
 * Creates a non-destructive local-ID -> Supabase UUID mapping.
 * The caller is responsible for persisting the returned map atomically.
 * No storage or network access occurs in this module.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function buildStableGameIdMap(games, existingMap = {}, createUuid = () => globalThis.crypto.randomUUID()) {
  const source = Array.isArray(games) ? games : [];
  const previous = existingMap && typeof existingMap === "object" && !Array.isArray(existingMap)
    ? existingMap
    : {};
  const next = Object.create(null);
  const used = new Set();
  const reservedKeys = new Set(["__proto__", "prototype", "constructor"]);

  if (source.length > 2000 || Object.keys(previous).length > 2000) {
    return { valid: false, errors: ["Die Cloud-ID-Zuordnung überschreitet die maximale Spielanzahl."] };
  }

  for (const [localId, cloudIdValue] of Object.entries(previous)) {
    // Stored values are untrusted JSON data. Never coerce objects into strings.
    const cloudId = typeof cloudIdValue === "string" ? cloudIdValue : "";
    if (localId.length > 120 || !localId.trim() || localId.trim() !== localId || reservedKeys.has(localId) ||
      !UUID_RE.test(cloudId) || used.has(cloudId.toLowerCase())) {
      return { valid: false, errors: ["Die gespeicherte Cloud-ID-Zuordnung ist ungültig oder enthält doppelte UUIDs."] };
    }
    next[localId] = cloudId;
    used.add(cloudId.toLowerCase());
  }

  const seenLocalIds = new Set();
  for (const game of source) {
    const localId = typeof game?.id === "string" ? game.id : "";
    if (localId.length > 120 || !localId.trim() || localId.trim() !== localId || reservedKeys.has(localId)) {
      return { valid: false, errors: ["Ein lokales Spiel besitzt keine gültige ID."] };
    }
    if (seenLocalIds.has(localId)) {
      return { valid: false, errors: ["Die Spieleliste enthält doppelte lokale IDs."] };
    }
    seenLocalIds.add(localId);
    if (Object.prototype.hasOwnProperty.call(next, localId)) continue;
    let cloudId = "";
    try {
      const generated = createUuid();
      cloudId = typeof generated === "string" ? generated : "";
    } catch { /* handled below */ }
    if (!UUID_RE.test(cloudId) || used.has(cloudId.toLowerCase())) {
      return { valid: false, errors: ["Für ein Spiel konnte keine eindeutige Cloud-UUID erzeugt werden."] };
    }
    next[localId] = cloudId;
    used.add(cloudId.toLowerCase());
  }

  return {
    valid: true,
    map: Object.fromEntries(Object.entries(next)),
    added: Object.keys(next).filter(key => !Object.prototype.hasOwnProperty.call(previous, key)).length
  };
}
