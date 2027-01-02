/**
 * Builds a non-destructive cloud-sync preview from local Gamer Place data.
 * This module performs no network requests and never writes to storage.
 *
 * A caller must provide a stable local-game-id -> Supabase UUID mapping.
 * Until that mapping and the merge strategy are persisted and reviewed, this
 * preview must not be used to upload or overwrite cloud data.
 */

import { isValidHistoryTimestamp } from "./history.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HISTORY_TYPES = new Set([
  "game-added", "game-status", "objective-completed", "achievement-unlocked",
  "collectible-found", "note", "manual-sync-confirmed", "level-up", "prestige"
]);
const HISTORY_SOURCES = new Set(["manual", "screenshot", "video", "xbox"]);

function safeDate(value, fallback = null) {
  if ((typeof value !== "string" && typeof value !== "number") || value === "" ||
    (typeof value === "string" && value.length > 64) ||
    (typeof value === "number" && !Number.isFinite(value))) return fallback;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : fallback;
}

function safeHistoryDate(value, fallback = null) {
  if (typeof value === "number") return safeDate(value, fallback);
  if (!isValidHistoryTimestamp(value)) return fallback;
  return safeDate(value, fallback);
}

const textValue = value => typeof value === "string" ? value : "";
const boundedTrimmedText = (value, maxLength) => textValue(value).slice(0, maxLength + 1).trim();
const MAX_GAMES = 2000;
const MAX_HISTORY_EVENTS = 10000;
const MAX_OBJECTIVES_PER_GAME = 500;
const MAX_ACHIEVEMENTS_PER_GAME = 1000;
const MAX_PROGRESS_ITEMS = 50000;

function cleanObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

/**
 * @returns { valid, preview?, errors, warnings }
 * preview contains rows only; it is deliberately not an uploader.
 */
export function buildCloudSyncPreview(input = {}) {
  input = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const errors = [];
  const warnings = [];
  const userId = typeof input.userId === "string" ? input.userId : "";
  if (!UUID_RE.test(userId)) errors.push("Eine gültige angemeldete Benutzer-ID fehlt.");

  const hasProfile = input.profile && typeof input.profile === "object" && !Array.isArray(input.profile);
  const profile = cleanObject(input.profile);
  const games = Array.isArray(input.games) ? input.games : [];
  const history = Array.isArray(input.history) ? input.history : [];
  const rank = cleanObject(input.rank);
  const gameIdMap = cleanObject(input.gameIdMap);

  if (games.length > MAX_GAMES || history.length > MAX_HISTORY_EVENTS ||
    games.some(game =>
      (Array.isArray(game?.objectives) && game.objectives.length > MAX_OBJECTIVES_PER_GAME) ||
      (Array.isArray(game?.achievements) && game.achievements.length > MAX_ACHIEVEMENTS_PER_GAME)
    ) ||
    games.reduce((total, game) => total +
      (Array.isArray(game?.objectives) ? game.objectives.length : 0) +
      (Array.isArray(game?.achievements) ? game.achievements.length : 0), 0) > MAX_PROGRESS_ITEMS) {
    return {
      valid: false,
      errors: ["Die Cloud-Vorschau überschreitet die unterstützten Datenlimits."],
      warnings
    };
  }

  const mappedGames = [];
  const mappedProgress = [];
  const mappedHistory = [];
  const seenHistoryDedupeKeys = new Set();
  const seenGameIds = new Set();
  const reservedLocalIds = new Set(["__proto__", "prototype", "constructor"]);

  for (const game of games) {
    const localId = typeof game?.id === "string" ? game.id : "";
    const hasCloudId = localId && Object.prototype.hasOwnProperty.call(gameIdMap, localId);
    const cloudId = hasCloudId && typeof gameIdMap[localId] === "string" ? gameIdMap[localId] : "";
    if (!localId || localId.length > 120 || localId.trim() !== localId || reservedLocalIds.has(localId) || !UUID_RE.test(cloudId)) {
      errors.push(`Für das lokale Spiel „${textValue(game?.name) || "Unbenannt"}“ fehlt eine stabile Cloud-UUID.`);
      continue;
    }
    const gameName = boundedTrimmedText(game?.name, 120);
    const platform = boundedTrimmedText(game?.platform, 40);
    if (!gameName || gameName.length > 120 || !platform || platform.length > 40) {
      errors.push(`Das Spiel „${gameName || "Unbenannt"}“ hat keinen gültigen Namen oder keine gültige Plattform.`);
      continue;
    }
    const normalizedCloudId = cloudId.toLowerCase();
    if (seenGameIds.has(normalizedCloudId)) {
      errors.push(`Die Cloud-UUID für „${textValue(game?.name) || localId}“ ist doppelt vergeben.`);
      continue;
    }
    seenGameIds.add(normalizedCloudId);
    const gameData = { ...game, localId };
    delete gameData.id;
    const createdAt = safeDate(game.addedAt);
    const updatedAt = safeDate(game.updatedAt);
    mappedGames.push({
      id: cloudId,
      user_id: userId,
      game_name: gameName,
      platform,
      game_data: gameData,
      ...(createdAt ? { created_at: createdAt } : {}),
      ...(updatedAt ? { updated_at: updatedAt } : {})
    });

    const seenObjectiveKeys = new Set();
    for (const objective of Array.isArray(game.objectives) ? game.objectives : []) {
      const key = textValue(objective?.id);
      if (!key || key.length > 180 || key.trim() !== key || seenObjectiveKeys.has(key)) {
        warnings.push(`Ein Ziel in „${gameName}“ ohne eindeutige gültige ID wurde ausgelassen.`);
        continue;
      }
      seenObjectiveKeys.add(key);
      mappedProgress.push({
        user_id: userId, user_game_id: cloudId, item_type: "objective",
        item_key: key, state: objective.done === true ? "completed" : "unknown",
        progress: null, source: "manual"
      });
    }
    const seenAchievementKeys = new Set();
    for (const achievement of Array.isArray(game.achievements) ? game.achievements : []) {
      const key = textValue(achievement?.id);
      if (!key || key.length > 180 || key.trim() !== key || seenAchievementKeys.has(key)) {
        warnings.push(`Ein Erfolg in „${gameName}“ ohne eindeutige gültige ID wurde ausgelassen.`);
        continue;
      }
      seenAchievementKeys.add(key);
      mappedProgress.push({
        user_id: userId, user_game_id: cloudId, item_type: "achievement",
        item_key: key, state: achievement.unlocked === true ? "completed" : "unknown",
        progress: null, source: "manual"
      });
    }
  }

  for (const event of history) {
    const type = textValue(event?.type);
    const source = event?.source === undefined ? "manual" : textValue(event.source);
    if (!HISTORY_TYPES.has(type) || !HISTORY_SOURCES.has(source)) {
      warnings.push("Ein nicht unterstütztes Verlaufsereignis wurde ausgelassen.");
      continue;
    }
    const localGameId = typeof event?.gameId === "string" ? event.gameId : "";
    const hasHistoryCloudId = localGameId && Object.prototype.hasOwnProperty.call(gameIdMap, localGameId);
    const cloudGameId = hasHistoryCloudId && typeof gameIdMap[localGameId] === "string" ? gameIdMap[localGameId] : "";
    if (localGameId && !UUID_RE.test(cloudGameId)) {
      warnings.push(`Ein Verlaufseintrag zu „${localGameId}“ bleibt ohne Spielverknüpfung.`);
    }
    const occurredAt = safeHistoryDate(event?.occurredAt);
    const title = boundedTrimmedText(event?.title, 160);
    if (!occurredAt || !title) {
      warnings.push("Ein ungültiger Verlaufseintrag wurde ausgelassen.");
      continue;
    }
    const rawDedupeKey = textValue(event?.dedupeKey);
    const dedupeKey = rawDedupeKey && rawDedupeKey.length <= 180 && rawDedupeKey.trim() === rawDedupeKey ? rawDedupeKey : null;
    if (dedupeKey && seenHistoryDedupeKeys.has(dedupeKey)) {
      warnings.push("Ein doppelter Verlaufseintrag wurde anhand seines Deduplizierungsschlüssels ausgelassen.");
      continue;
    }
    if (dedupeKey) seenHistoryDedupeKeys.add(dedupeKey);
    mappedHistory.push({
      user_id: userId,
      user_game_id: UUID_RE.test(cloudGameId) ? cloudGameId : null,
      event_type: type,
      title: title.slice(0, 160),
      details: textValue(event.details).slice(0, 1000),
      source,
      occurred_at: occurredAt,
      dedupe_key: dedupeKey
    });
  }

  if (profile.avatarData) warnings.push("Das Profilbild (lokale Base64-Daten) ist bewusst nicht Teil der Vorschau.");
  const profileUpdatedAt = safeDate(profile.updatedAt);
  const profileRow = {
    user_id: userId,
    display_name: boundedTrimmedText(profile.name || "Player", 40).slice(0, 40) || "Player",
    bio: textValue(profile.bio).slice(0, 300),
    profile_data: {
      avatarStyle: textValue(profile.avatarStyle) || "initials",
      background: textValue(profile.background) || "graphite",
      rank: {
        xp: Number.isSafeInteger(rank.xp) && rank.xp >= 0 ? rank.xp : 0,
        totalXp: Number.isSafeInteger(rank.totalXp) && rank.totalXp >= 0 ? rank.totalXp : 0,
        prestige: Number.isSafeInteger(rank.prestige) && rank.prestige >= 0 ? rank.prestige : 0
      }
    },
    ...(profileUpdatedAt ? { updated_at: profileUpdatedAt } : {})
  };

  if (games.length !== mappedGames.length) warnings.push("Mindestens ein Spiel konnte wegen fehlender oder doppelter UUID nicht abgebildet werden.");
  if (errors.length) return { valid: false, errors, warnings };
  return {
    valid: true,
    errors,
    warnings,
    preview: {
      player_profiles: hasProfile ? [profileRow] : [],
      user_games: mappedGames,
      game_progress: mappedProgress,
      game_history: mappedHistory,
      xp_ledger: [],
      coin_ledger: []
    }
  };
}
