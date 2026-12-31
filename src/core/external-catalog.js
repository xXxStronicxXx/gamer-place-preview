const cleanText = value => typeof value === "string" ? value.trim() : "";

const safeInteger = value => Number.isSafeInteger(value) && value > 0 ? value : null;

/**
 * Converts an IGDB game record into metadata safe for the client catalog.
 * Image fields are intentionally excluded until per-asset rights are cleared.
 */
export function normalizeExternalGame(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  const id = safeInteger(record.id);
  const name = cleanText(record.name).slice(0, 160);
  if (!id || !name) return null;

  const platforms = Array.isArray(record.platforms)
    ? [...new Set(record.platforms.filter(safeInteger))]
    : [];
  const releaseDate = safeInteger(record.first_release_date);
  const summary = cleanText(record.summary);

  return Object.freeze({
    source: "igdb",
    externalId: id,
    name,
    summary: summary.slice(0, 1200),
    firstReleaseDate: releaseDate,
    platforms: Object.freeze(platforms),
    // Deliberately do not expose cover, artworks, screenshots or image URLs.
  });
}

export function normalizeExternalGameResults(records, limit = 20) {
  if (!Array.isArray(records)) return [];
  const safeLimit = Number.isInteger(limit) ? Math.min(50, Math.max(1, limit)) : 20;
  const seen = new Set();
  const normalized = [];
  for (const record of records) {
    const game = normalizeExternalGame(record);
    if (!game || seen.has(game.externalId)) continue;
    seen.add(game.externalId);
    normalized.push(game);
    if (normalized.length >= safeLimit) break;
  }
  return normalized;
}

/**
 * Calls the prepared catalog endpoint through an injected authenticated invoke
 * function. Keeping the transport injectable makes the contract testable and
 * avoids coupling this module to a specific Supabase client instance.
 */
export async function searchExternalGameCatalog(query, invoke) {
  const normalizedQuery = typeof query === "string" ? query.trim() : "";
  if (!normalizedQuery || normalizedQuery.length > 80) {
    return { games: [], error: "invalid_query" };
  }
  if (typeof invoke !== "function") return { games: [], error: "not_configured" };

  try {
    const { data, error } = await invoke({ query: normalizedQuery });
    if (error) return { games: [], error: "catalog_unavailable" };
    if (!data || !Array.isArray(data.games)) return { games: [], error: "invalid_response" };
    return { games: normalizeExternalGameResults(data.games, 10), error: null };
  } catch {
    return { games: [], error: "catalog_unavailable" };
  }
}
