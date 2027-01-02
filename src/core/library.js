/**
 * Pure helpers for a player's local game library.
 * These helpers do not persist data; storage remains the caller's responsibility.
 */
export const MAX_GAMES = 2000;
export const MAX_OBJECTIVES_PER_GAME = 500;
export const MAX_ACHIEVEMENTS_PER_GAME = 1000;

const textValue = value => typeof value === "string" ? value : "";
const boundedText = (value, limit) => typeof value === "string" && value.length <= limit ? value : "";

const STORED_PLATFORMS = new Set(["xbox", "playstation", "pc", "nintendo", "other"]);

/**
 * Normalize locally stored game records before they reach rendering code.
 * Invalid records are skipped without rewriting or deleting the stored backup.
 */
export function normalizeStoredGames(input) {
  if (!Array.isArray(input)) return [];
  const normalized = [];
  const usedIds = new Set();
  for (const game of input.slice(0, MAX_GAMES)) {
    if (!game || typeof game !== "object" || Array.isArray(game)) continue;
    const id = boundedText(game.id, 180).trim();
    const name = boundedText(game.name, 100).trim();
    const platform = boundedText(game.platform, 40);
    if (!id || usedIds.has(id) || !name || !STORED_PLATFORMS.has(platform)) continue;
    usedIds.add(id);
    const progress = ["In Arbeit", "Nicht begonnen", "Abgeschlossen"].includes(game.progress)
      ? game.progress
      : "Nicht begonnen";
    const notes = boundedText(game.notes, 2000);
    const addedAt = typeof game.addedAt === "string" && game.addedAt.length <= 64 && Number.isFinite(Date.parse(game.addedAt))
      ? game.addedAt
      : "";
    const objectives = Array.isArray(game.objectives)
      ? game.objectives.slice(0, MAX_OBJECTIVES_PER_GAME).filter(item =>
          item && typeof item === "object" && !Array.isArray(item) &&
          typeof item.id === "string" && item.id.length <= 180 &&
          typeof item.text === "string" && item.text.length <= 120)
        .map(item => ({ ...item, done: item.done === true }))
      : [];
    const achievements = Array.isArray(game.achievements)
      ? game.achievements.slice(0, MAX_ACHIEVEMENTS_PER_GAME).filter(item =>
          item && typeof item === "object" && !Array.isArray(item) &&
          typeof item.id === "string" && item.id.length <= 180 &&
          typeof item.name === "string" && item.name.length <= 120)
        .map(item => ({
          ...item,
          gamerscore: Number.isSafeInteger(item.gamerscore) && item.gamerscore >= 0 && item.gamerscore <= 1000 ? item.gamerscore : 0,
          unlocked: item.unlocked === true
        }))
      : [];
    normalized.push({ ...game, id, name, platform, progress, notes, addedAt, objectives, achievements });
  }
  return normalized;
}

export function isDuplicateGame(games, candidate) {
  const name = boundedText(candidate?.name, 100).trim().toLocaleLowerCase();
  const platform = boundedText(candidate?.platform, 40);
  if (!name || !platform) return false;
  return Array.isArray(games) && games.slice(0, MAX_GAMES).some(game =>
    boundedText(game?.name, 100).trim().toLocaleLowerCase() === name &&
    boundedText(game?.platform, 40) === platform
  );
}

export function addGame(games, game) {
  const current = Array.isArray(games) ? games : [];
  if (isDuplicateGame(current, game)) {
    return { added: false, games: current, reason: "duplicate" };
  }
  if (current.length >= MAX_GAMES) {
    return { added: false, games: current, reason: "limit" };
  }
  return { added: true, games: [...current, game], reason: null };
}

export function removeGameById(games, id) {
  if (!Array.isArray(games)) return [];
  if (games.length > MAX_GAMES) return games;
  return games.filter(game => game?.id !== id);
}

export function updateGameById(games, id, changes) {
  if (!Array.isArray(games)) return [];
  if (games.length > MAX_GAMES) return games;
  return games.map(game => game?.id === id ? { ...game, ...changes, id: game.id } : game);
}


/**
 * Filters a personal game library by name, platform, progress, and notes.
 * An empty query returns a shallow copy of the complete library.
 */
export function searchGames(games, query = "") {
  if (!Array.isArray(games)) return [];
  if (typeof query === "string" && query.length > 160) return [];
  const boundedGames = games.slice(0, MAX_GAMES);
  const normalized = textValue(query).trim().toLocaleLowerCase();
  if (!normalized) return [...boundedGames];
  return boundedGames.filter(game => {
    const searchableValues = [
      boundedText(game?.name, 100), boundedText(game?.platform, 40), boundedText(game?.progress, 40), boundedText(game?.notes, 2000),
      ...(Array.isArray(game?.objectives) ? game.objectives.slice(0, MAX_OBJECTIVES_PER_GAME).map(objective => boundedText(objective?.text, 120)) : []),
      ...(Array.isArray(game?.achievements) ? game.achievements.slice(0, MAX_ACHIEVEMENTS_PER_GAME).map(achievement => boundedText(achievement?.name, 120)) : [])
    ];
    return searchableValues.some(value => textValue(value).toLocaleLowerCase().includes(normalized));
  });
}

/** Add a user-defined objective to a game without mutating existing data. */
function uniqueEntryId(items, prefix, requestedId) {
  const used = new Set(items.map(item => item?.id).filter(value => typeof value === "string"));
  const normalizedId = typeof requestedId === "string" && requestedId.length <= 180 ? requestedId.trim() : "";
  const base = normalizedId && normalizedId.length <= 180 ? normalizedId : `${prefix}-${Date.now()}`;
  if (!used.has(base)) return base;
  let suffix = 2;
  while (true) {
    const suffixText = `-${suffix}`;
    const candidate = `${base.slice(0, 180 - suffixText.length)}${suffixText}`;
    if (!used.has(candidate)) return candidate;
    suffix += 1;
  }
}

export function addObjective(objectives, text, id = `objective-${Date.now()}`) {
  const current = Array.isArray(objectives) ? objectives : [];
  const title = typeof text === "string" && text.length <= 120 ? text.trim() : "";
  if (!title || title.length > 120) return { added: false, objectives: current, reason: "invalid" };
  if (current.length >= MAX_OBJECTIVES_PER_GAME) return { added: false, objectives: current, reason: "limit" };
  if (current.some(item => textValue(item?.text).toLocaleLowerCase() === title.toLocaleLowerCase())) {
    return { added: false, objectives: current, reason: "duplicate" };
  }
  return { added: true, objectives: [...current, { id: uniqueEntryId(current, "objective", id), text: title, done: false, createdAt: new Date().toISOString() }], reason: null };
}

export function toggleObjective(objectives, id, done) {
  if (!Array.isArray(objectives)) return [];
  if (objectives.length > MAX_OBJECTIVES_PER_GAME) return objectives;
  if (typeof done !== "boolean") return [...objectives];
  return objectives.map(item => item?.id === id ? { ...item, done } : item);
}

export function getObjectiveProgress(objectives) {
  const items = Array.isArray(objectives) ? objectives.slice(0, MAX_OBJECTIVES_PER_GAME) : [];
  const completed = items.filter(item => item?.done === true).length;
  return { total: items.length, completed, percent: items.length ? Math.round(completed / items.length * 100) : 0 };
}

/** Add a manually tracked achievement to a game. */
export function addAchievement(achievements, name, gamerscore = 0, id = `achievement-${Date.now()}`) {
  const current = Array.isArray(achievements) ? achievements : [];
  const title = typeof name === "string" && name.length <= 120 ? name.trim() : "";
  const score = gamerscore;
  if (!title || title.length > 120 || !Number.isInteger(score) || score < 0 || score > 1000) {
    return { added: false, achievements: current, reason: "invalid" };
  }
  if (current.length >= MAX_ACHIEVEMENTS_PER_GAME) return { added: false, achievements: current, reason: "limit" };
  if (current.some(item => textValue(item?.name).toLocaleLowerCase() === title.toLocaleLowerCase())) {
    return { added: false, achievements: current, reason: "duplicate" };
  }
  return { added: true, achievements: [...current, { id: uniqueEntryId(current, "achievement", id), name: title, gamerscore: score, unlocked: false, createdAt: new Date().toISOString() }], reason: null };
}

export function toggleAchievement(achievements, id, unlocked) {
  if (!Array.isArray(achievements)) return [];
  if (achievements.length > MAX_ACHIEVEMENTS_PER_GAME) return achievements;
  if (typeof unlocked !== "boolean") return [...achievements];
  return achievements.map(item => item?.id === id
    ? { ...item, unlocked: Boolean(unlocked), unlockedAt: unlocked ? new Date().toISOString() : null }
    : item);
}

export function getAchievementProgress(achievements) {
  const items = Array.isArray(achievements) ? achievements.slice(0, MAX_ACHIEVEMENTS_PER_GAME) : [];
  const unlocked = items.filter(item => item?.unlocked === true);
  return {
    total: items.length,
    unlocked: unlocked.length,
    gamerscore: items.reduce((sum, item) => {
      const score = item?.gamerscore;
      return sum + (Number.isSafeInteger(score) && score >= 0 && score <= 1000 ? score : 0);
    }, 0),
    unlockedGamerscore: unlocked.reduce((sum, item) => {
      const score = item?.gamerscore;
      return sum + (Number.isSafeInteger(score) && score >= 0 && score <= 1000 ? score : 0);
    }, 0),
    percent: items.length ? Math.round(unlocked.length / items.length * 100) : 0
  };
}


/** Remove one manually tracked achievement without mutating the source list. */
export function removeAchievementById(achievements, id) {
  if (!Array.isArray(achievements)) return [];
  if (achievements.length > MAX_ACHIEVEMENTS_PER_GAME) return achievements;
  return achievements.filter(item => item?.id !== id);
}

/** Return a sorted copy of a game library without mutating stored order. */
export function sortGames(games, sortBy = "recent") {
  if (!Array.isArray(games)) return [];
  const boundedGames = games.slice(0, MAX_GAMES);
  const statusOrder = { "In Arbeit": 0, "Nicht begonnen": 1, "Abgeschlossen": 2 };
  const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });
  return [...boundedGames].sort((a, b) => {
    if (sortBy === "name") return collator.compare(boundedText(a?.name, 100), boundedText(b?.name, 100));
    if (sortBy === "status") {
      const statusDifference = (statusOrder[boundedText(a?.progress, 40) || "Nicht begonnen"] ?? 3) -
        (statusOrder[boundedText(b?.progress, 40) || "Nicht begonnen"] ?? 3);
      if (statusDifference) return statusDifference;
      return collator.compare(boundedText(a?.name, 100), boundedText(b?.name, 100));
    }
    const aTime = typeof a?.addedAt === "string" && a.addedAt.length <= 64 ? Date.parse(a.addedAt) || 0 : 0;
    const bTime = typeof b?.addedAt === "string" && b.addedAt.length <= 64 ? Date.parse(b.addedAt) || 0 : 0;
    return bTime - aTime || collator.compare(boundedText(a?.name, 100), boundedText(b?.name, 100));
  });
}
