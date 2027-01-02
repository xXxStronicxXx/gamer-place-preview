import { isValidHistoryTimestamp } from "./history.js";

const textValue = (value, fallback, maxLength) => typeof value === "string" ? value.slice(0, maxLength).trim() : fallback;
const boundedInteger = (value, fallback, min, max) => Number.isSafeInteger(value) && value >= min && value <= max ? value : fallback;

/** Builds a bounded, privacy-conscious local assistant context. */
export function buildAssistantContext(input = {}) {
  input = input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const profile = input.profile && typeof input.profile === "object" && !Array.isArray(input.profile) ? input.profile : {};
  const rank = input.rank && typeof input.rank === "object" && !Array.isArray(input.rank) ? input.rank : {};
  const games = Array.isArray(input.games) ? input.games.slice(0, 500)
    .filter(game => game && typeof game === "object" && !Array.isArray(game))
    .map(game => ({
      name: textValue(game.name, "Unbenanntes Spiel", 100),
      platform: textValue(game.platform, "unbekannt", 30),
      progress: textValue(game.progress, "Nicht begonnen", 40)
    })) : [];
  const history = Array.isArray(input.history) ? input.history.slice(0, 500)
    .filter(event => event && typeof event === "object" && !Array.isArray(event) &&
      isValidHistoryTimestamp(event.occurredAt))
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
    .slice(0, 5)
    .map(event => ({
      title: textValue(event.title, "Aktivität", 100),
      occurredAt: textValue(event.occurredAt, "", 40)
    })) : [];
  return {
    profile: { name: textValue(profile.name, "Spieler", 40) || "Spieler" },
    games,
    rank: {
      level: boundedInteger(rank.level, 1, 1, 70),
      title: textValue(rank.title, "Rekrut", 40) || "Rekrut",
      prestige: boundedInteger(rank.prestige, 0, 0, 10),
      totalXp: boundedInteger(rank.totalXp, 0, 0, Number.MAX_SAFE_INTEGER),
      progress: boundedInteger(rank.progress, 0, 0, 100),
      xpToNextLevel: boundedInteger(rank.xpToNextLevel, 1000, 0, 1000000)
    },
    history
  };
}

export function getLocalAssistantReply(message, context) {
  const safeContext = buildAssistantContext(context);
  const query = typeof message === "string" ? message.slice(0, 1000).trim().toLocaleLowerCase("de-DE") : "";
  if (!query) return "Schreib mir kurz, wobei ich helfen soll.";
  if (/^(hi|hallo|hey|moin)\b/.test(query)) return "Hey " + safeContext.profile.name + "! Was möchtest du in Gamer Place machen?";
  if (/level|rang|prestige|xp/.test(query)) {
    const next = safeContext.rank.level >= 70 ? (safeContext.rank.prestige < 10 ? "Du kannst Prestige aktivieren." : "Du hast das maximale Prestige erreicht.") : "Noch " + safeContext.rank.xpToNextLevel + " XP bis zum nächsten Level.";
    return "Dein aktueller Rang: " + safeContext.rank.title + ", Level " + safeContext.rank.level + ", Prestige " + safeContext.rank.prestige + ". Insgesamt " + safeContext.rank.totalXp.toLocaleString("de-DE") + " XP. " + next;
  }
  if (/spiel|game|bibliothek|library/.test(query)) {
    if (!safeContext.games.length) return "Deine Spielebibliothek ist noch leer. Füge zuerst ein Spiel hinzu; danach kann ich dir den Überblick anzeigen.";
    const list = safeContext.games.slice(0, 8).map(game => "• " + game.name + " — " + game.progress + " (" + game.platform + ")").join("\n");
    return "Du hast " + safeContext.games.length + " Spiel(e) in deiner lokalen Bibliothek:\n" + list;
  }
  if (/aktivität|history|chronik/.test(query)) {
    if (!safeContext.history.length) return "In deiner Gaming-History sind noch keine Aktivitäten gespeichert.";
    return "Deine letzten Aktivitäten:\n" + safeContext.history.map(event => "• " + event.title).join("\n");
  }
  if (/hilfe|kannst du|was kannst/.test(query)) return "Ich kann in dieser Vorschau deinen lokalen Rang, deine Spielebibliothek und die letzten Aktivitäten zusammenfassen. Eine echte KI-Verbindung und Aktionen wie Änderungen an Spielständen sind noch nicht aktiv.";
  return "Ich bin aktuell im lokalen Vorschau-Modus. Ich kann Rang, XP, deine Spielebibliothek und die letzten Aktivitäten aus Gamer Place anzeigen. Für freie KI-Antworten fehlt noch die geschützte Backend-Verbindung.";
}
