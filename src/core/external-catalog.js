const cleanText = (value, limit) => typeof value === "string" ? value.slice(0, limit + 1).trim().slice(0, limit) : "";
const normalizeNameKey = value => cleanText(value, 160)
  .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

const safeInteger = value => Number.isSafeInteger(value) && value > 0 ? value : null;

/**
 * Converts an IGDB game record into metadata safe for the client catalog.
 * Image fields are intentionally excluded until per-asset rights are cleared.
 */
export function normalizeExternalGame(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) return null;
  const id = safeInteger(record.id);
  const name = cleanText(record.name, 160);
  if (!id || !name) return null;

  const platforms = Array.isArray(record.platforms)
    ? [...new Set(record.platforms.slice(0, 100).filter(safeInteger))]
    : [];
  const releaseDate = safeInteger(record.first_release_date);
  const summary = cleanText(record.summary, 1200);

  return Object.freeze({
    source: "igdb",
    externalId: id,
    name,
    summary,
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
  for (const record of records.slice(0, 500)) {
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
  if (typeof query !== "string" || query.length > 80) {
    return { games: [], error: "invalid_query" };
  }
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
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

/**
 * Combines curated local suggestions with safe IGDB metadata without changing
 * local platform mappings or allowing remote results to replace local entries.
 */
export function mergeExternalCatalogSuggestions(localMatches, externalGames, limit = 8) {
  const safeLimit = Number.isInteger(limit) ? Math.min(20, Math.max(1, limit)) : 8;
  const local = Array.isArray(localMatches) ? localMatches.slice(0, 500).filter(game => game && typeof game.name === "string") : [];
  const seen = new Set(local.map(game => normalizeNameKey(game.name)));
  const merged = local.slice(0, safeLimit);
  for (const game of normalizeExternalGameResults(externalGames, safeLimit)) {
    const key = normalizeNameKey(game.name);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(Object.freeze({ name: game.name, platforms: Object.freeze([]), source: "igdb" }));
    if (merged.length >= safeLimit) break;
  }
  return merged;
}


/** Store normalized online catalog results in a small insertion-ordered cache. */
export function storeExternalCatalogCache(cache, key, games, maxEntries = 50) {
  if (!(cache instanceof Map) || typeof key !== "string" || !key || key.length > 100 || !Array.isArray(games)) return false;
  const limit = Number.isSafeInteger(maxEntries) ? Math.min(100, Math.max(1, maxEntries)) : 50;
  if (cache.has(key)) cache.delete(key);
  while (cache.size >= limit) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
  const records = games.slice(0, 50).map(game => ({
    id: game?.externalId ?? game?.id,
    name: game?.name,
    summary: game?.summary,
    first_release_date: game?.firstReleaseDate ?? game?.first_release_date,
    platforms: game?.platforms
  }));
  cache.set(key, normalizeExternalGameResults(records, 10));
  return true;
}
