import { validateGameCover, validateProfile } from "./validation.js";
import { normalizeScanBatch } from "./smart-sync.js";
import { createHistoryEvent, MAX_HISTORY_EVENTS } from "./history.js";
import { MAX_GAMES, MAX_OBJECTIVES_PER_GAME, MAX_ACHIEVEMENTS_PER_GAME } from "./library.js";
import { isValidScanMapPin } from "./scan-map-data.js";

export const MAX_BACKUP_FILE_BYTES = 60 * 1024 * 1024;

export function isValidBackupFileSize(size) {
  return Number.isSafeInteger(size) && size > 0 && size <= MAX_BACKUP_FILE_BYTES;
}

export function isValidBackupText(text) {
  if (typeof text !== "string" || text.length === 0 || text.length > MAX_BACKUP_FILE_BYTES) return false;
  let byteLength = 0;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    if (code <= 0x7f) byteLength += 1;
    else if (code <= 0x7ff) byteLength += 2;
    else if (code >= 0xd800 && code <= 0xdbff && index + 1 < text.length &&
      text.charCodeAt(index + 1) >= 0xdc00 && text.charCodeAt(index + 1) <= 0xdfff) {
      byteLength += 4;
      index++;
    } else byteLength += 3;
    if (byteLength > MAX_BACKUP_FILE_BYTES) return false;
  }
  return true;
}

const BACKUP_KEYS = new Set(["gamer-place-demo-games","gamer-place-demo-profile","gamer-place-demo-history","gamer-place-demo-feedback","gamer-place-tutorial-complete","gamer-place-settings","gamer-place-smart-sync-batch","gamer-place-cloud-game-id-map","gamer-place-scan-map-pins","gamer-place-rank-state"]);
const BACKUP_KEYS_SET = BACKUP_KEYS;

function isValidFeedbackItem(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const legacyMessage = typeof item.message === "string" && item.message.trim().length > 0 && item.message.length <= 2000;
  const currentShape = typeof item.title === "string" && item.title.trim().length > 0 && item.title.length <= 120 &&
    typeof item.description === "string" && item.description.trim().length > 0 && item.description.length <= 2000;
  if (!legacyMessage && !currentShape) return false;
  if (item.type !== undefined && !["bug", "idea", "other"].includes(item.type)) return false;
  if (item.id !== undefined && (typeof item.id !== "string" || !item.id.trim() || item.id.length > 180 || item.id.trim() !== item.id)) return false;
  if (item.createdAt !== undefined && (typeof item.createdAt !== "string" || item.createdAt.length > 64 || !Number.isFinite(Date.parse(item.createdAt)))) return false;
  if (item.appVersion !== undefined && (typeof item.appVersion !== "string" || item.appVersion.length > 20)) return false;
  if (item.device !== undefined && (typeof item.device !== "string" || item.device.length > 300)) return false;
  if (item.status !== undefined && (typeof item.status !== "string" || item.status.length > 40)) return false;
  return true;
}

export function validateBackup(backup) {
  if (!backup || typeof backup !== "object" || backup.product !== "Gamer Place" || backup.backupVersion !== 1 || !backup.data || typeof backup.data !== "object" || Array.isArray(backup.data)) {
    return { valid: false, message: "Diese Datei ist kein unterstütztes Gamer Place-Backup." };
  }
  const data = backup.data;
  if (Object.keys(data).some(key => !BACKUP_KEYS.has(key))) return { valid: false, message: "Das Backup enthält unbekannte Datenbereiche." };
  if (data["gamer-place-demo-games"] !== undefined && (!Array.isArray(data["gamer-place-demo-games"]) || data["gamer-place-demo-games"].length > MAX_GAMES || data["gamer-place-demo-games"].some(game => !game || typeof game !== "object" || typeof game.id !== "string" || game.id.length > 120 || !game.id.trim() || game.id.trim() !== game.id || typeof game.name !== "string" || game.name.length > 100 || !game.name.trim() || !["xbox", "playstation", "pc", "nintendo", "other"].includes(game.platform)) || new Set(data["gamer-place-demo-games"].map(game => game.id)).size !== data["gamer-place-demo-games"].length)) return { valid: false, message: "Die Spieleliste im Backup ist beschädigt." };
  if (Array.isArray(data["gamer-place-demo-games"]) && data["gamer-place-demo-games"].some(game => game.coverData !== undefined && !validateGameCover(game.coverData).valid)) return { valid: false, message: "Ein Spiele-Cover im Backup ist ungültig oder zu groß." };
  if (Array.isArray(data["gamer-place-demo-games"]) && data["gamer-place-demo-games"].some(game => game.playtimeMinutes !== undefined && (!Number.isSafeInteger(game.playtimeMinutes) || game.playtimeMinutes < 0 || game.playtimeMinutes > 10000000))) return { valid: false, message: "Eine Spielzeit im Backup ist ungültig." };
  if (Array.isArray(data["gamer-place-demo-games"]) && data["gamer-place-demo-games"].some(game =>
    (game.objectives !== undefined && (!Array.isArray(game.objectives) || game.objectives.length > MAX_OBJECTIVES_PER_GAME || game.objectives.some(item => !item || typeof item !== "object" || typeof item.id !== "string" || item.id.length > 180 || !item.id.trim() || item.id.trim() !== item.id || typeof item.text !== "string" || item.text.length > 120 || !item.text.trim() || (item.done !== undefined && typeof item.done !== "boolean")) || new Set(game.objectives.map(item => item.id)).size !== game.objectives.length)) ||
    (game.achievements !== undefined && (!Array.isArray(game.achievements) || game.achievements.length > MAX_ACHIEVEMENTS_PER_GAME || game.achievements.some(item => !item || typeof item !== "object" || typeof item.id !== "string" || !item.id.trim() || item.id.trim() !== item.id || item.id.length > 180 || typeof item.name !== "string" || item.name.length > 120 || !item.name.trim() || !Number.isInteger(item.gamerscore) || item.gamerscore < 0 || item.gamerscore > 1000 || (item.unlocked !== undefined && typeof item.unlocked !== "boolean")) || new Set(game.achievements.map(item => item.id)).size !== game.achievements.length))
  )) return { valid: false, message: "Spielziele oder Erfolge im Backup sind ungültig oder zu umfangreich." };
  if (data["gamer-place-demo-history"] !== undefined && (!Array.isArray(data["gamer-place-demo-history"]) || data["gamer-place-demo-history"].length > MAX_HISTORY_EVENTS || data["gamer-place-demo-history"].some(event => !event || typeof event !== "object" || !createHistoryEvent(event, event.id).valid) || new Set(data["gamer-place-demo-history"].map(event => event.id)).size !== data["gamer-place-demo-history"].length || new Set(data["gamer-place-demo-history"].map(event => event.dedupeKey).filter(Boolean)).size !== data["gamer-place-demo-history"].filter(event => event.dedupeKey).length)) return { valid: false, message: "Die Gaming-History im Backup ist ungültig oder zu umfangreich." };
  if (data["gamer-place-demo-feedback"] !== undefined && (!Array.isArray(data["gamer-place-demo-feedback"]) || data["gamer-place-demo-feedback"].length > 1000 || data["gamer-place-demo-feedback"].some(item => !isValidFeedbackItem(item)))) return { valid: false, message: "Der Feedback-Bereich im Backup ist ungültig oder zu umfangreich." };
  if (data["gamer-place-smart-sync-batch"] !== undefined) {
    const batch = data["gamer-place-smart-sync-batch"];
    if (!batch || typeof batch !== "object" || Array.isArray(batch) ||
      !Array.isArray(batch.items) || batch.items.length > 30 ||
      normalizeScanBatch(batch).items.length !== batch.items.length) {
      return { valid: false, message: "Die Smart-Sync-Dateiliste im Backup ist ungültig oder zu umfangreich." };
    }
  }
  if (data["gamer-place-demo-profile"] !== undefined && data["gamer-place-demo-profile"] !== null && (!data["gamer-place-demo-profile"] || typeof data["gamer-place-demo-profile"] !== "object" || !validateProfile(data["gamer-place-demo-profile"]).valid)) return { valid: false, message: "Das Profil im Backup ist ungültig." };
  if (data["gamer-place-rank-state"] !== undefined) {
    const rank = data["gamer-place-rank-state"];
    if (!rank || typeof rank !== "object" || Array.isArray(rank) ||
      !Number.isSafeInteger(rank.xp) || rank.xp < 0 ||
      !Number.isSafeInteger(rank.totalXp) || rank.totalXp < rank.xp ||
      !Number.isSafeInteger(rank.prestige) || rank.prestige < 0 || rank.prestige > 10 ||
      (rank.awardedKeys !== undefined && (!Array.isArray(rank.awardedKeys) ||
        rank.awardedKeys.length > 2000 ||
        rank.awardedKeys.some(key => typeof key !== "string" || key.length > 180 || !key.trim() || key.trim() !== key) || new Set(rank.awardedKeys).size !== rank.awardedKeys.length))) {
      return { valid: false, message: "Der Rang- und XP-Stand im Backup ist ungültig." };
    }
  }
  if (data["gamer-place-scan-map-pins"] !== undefined) {
    const pinGroups = data["gamer-place-scan-map-pins"];
    if (!pinGroups || typeof pinGroups !== "object" || Array.isArray(pinGroups) || Object.keys(pinGroups).length > MAX_GAMES || new Set(Object.keys(pinGroups).map(fingerprint => fingerprint.toLowerCase())).size !== Object.keys(pinGroups).length || Object.values(pinGroups).reduce((total, pins) => total + (Array.isArray(pins) ? pins.length : 0), 0) > 10000 || Object.entries(pinGroups).some(([fingerprint, pins]) =>
      fingerprint.length > 500 || !fingerprint.trim() || fingerprint.trim() !== fingerprint || !Array.isArray(pins) || pins.length > 500 ||
      pins.some(pin => !isValidScanMapPin(pin))
    )) return { valid: false, message: "Die Karten-Pins im Backup sind ungültig." };
  }
  if (data["gamer-place-cloud-game-id-map"] !== undefined) {
    const mapping = data["gamer-place-cloud-game-id-map"];
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const reservedLocalIds = new Set(["__proto__", "prototype", "constructor"]);
    if (!mapping || typeof mapping !== "object" || Array.isArray(mapping) || Object.keys(mapping).length > MAX_GAMES || Object.entries(mapping).some(([localId, cloudId]) => !localId.trim() || localId.trim() !== localId || localId.length > 120 || reservedLocalIds.has(localId) || typeof cloudId !== "string" || !uuidPattern.test(cloudId)) || new Set(Object.values(mapping).filter(value => typeof value === "string").map(value => value.toLowerCase())).size !== Object.keys(mapping).length) {
      return { valid: false, message: "Die Cloud-ID-Zuordnung im Backup ist ungültig." };
    }
  }
  if (data["gamer-place-demo-feedback"] !== undefined && !Array.isArray(data["gamer-place-demo-feedback"])) return { valid: false, message: "Der Feedback-Bereich im Backup ist ungültig." };
  if (data["gamer-place-tutorial-complete"] !== undefined && (typeof data["gamer-place-tutorial-complete"] !== "string" || data["gamer-place-tutorial-complete"].length > 120 || !data["gamer-place-tutorial-complete"].trim() || data["gamer-place-tutorial-complete"].trim() !== data["gamer-place-tutorial-complete"])) return { valid: false, message: "Der Tutorial-Status im Backup ist ungültig." };
  if (data["gamer-place-settings"] !== undefined) {
    const settings = data["gamer-place-settings"];
    if (!settings || typeof settings !== "object" || Array.isArray(settings) || !["graphite", "moss", "earth"].includes(settings.theme) || ["reducedMotion", "sounds", "privateProfile"].some(key => settings[key] !== undefined && typeof settings[key] !== "boolean")) return { valid: false, message: "Die Einstellungen im Backup sind ungültig." };
  }
  return { valid: true };
}

