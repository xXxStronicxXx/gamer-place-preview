/** Return the newest valid manually recorded sessions for one game. */
export function getGamePlaySessions(history = [], gameId, limit = 8) {
  if (!Array.isArray(history) || typeof gameId !== "string" || gameId.length > 120 || !gameId.trim() || gameId.trim() !== gameId) return [];
  const safeLimit = Number.isSafeInteger(limit) ? Math.max(0, Math.min(50, limit)) : 8;
  const valid = history.slice(0, 10000)
    .filter(event => event?.type === "play-session" && event.gameId === gameId
      && typeof event.id === "string" && event.id.length <= 180 && event.id.trim() && event.id.trim() === event.id
      && typeof event.title === "string" && event.title.length <= 160
      && (event.details === undefined || (typeof event.details === "string" && event.details.length <= 1000))
      && Number.isSafeInteger(event.durationMinutes) && event.durationMinutes >= 1 && event.durationMinutes <= 1440
      && typeof event.occurredAt === "string" && event.occurredAt.length <= 64 && Number.isFinite(Date.parse(event.occurredAt)))
    .slice()
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  const seen = new Set();
  return valid.filter(event => {
    if (seen.has(event.id)) return false;
    seen.add(event.id);
    return true;
  }).slice(0, safeLimit)
    .map(event => ({ id: event.id, title: event.title, details: event.details || "", occurredAt: new Date(event.occurredAt).toISOString(), durationMinutes: event.durationMinutes }));
}

/** Aggregate local library metrics without mutating saved games. */
export function buildGamingStats(games = [], history = []) {
  const list = Array.isArray(games) ? games.slice(0, 2000) : [];
  const events = Array.isArray(history) ? history.slice(0, 10000) : [];
  // A repeated play-session ID must never inflate totals, rankings or the weekly chart.
  const seenSessionIds = new Set();
  const uniqueEvents = events.filter(event => {
    if (event?.type !== "play-session" || typeof event.id !== "string" ||
      !event.id.trim() || event.id.length > 180 || event.id.trim() !== event.id ||
      !Number.isSafeInteger(event.durationMinutes) || event.durationMinutes < 1 || event.durationMinutes > 1440 ||
      typeof event.occurredAt !== "string" || event.occurredAt.length > 64 || !Number.isFinite(Date.parse(event.occurredAt)) ||
      (event.gameId != null && (typeof event.gameId !== "string" || event.gameId.length > 120 || !event.gameId.trim() || event.gameId.trim() !== event.gameId))) return true;
    if (seenSessionIds.has(event.id)) return false;
    seenSessionIds.add(event.id);
    return true;
  });
  const stats = { totalGames:list.length, inProgress:0, completed:0, notStarted:0, totalObjectives:0, completedObjectives:0, totalAchievements:0, unlockedAchievements:0, totalGamerscore:0, unlockedGamerscore:0, totalPlaytimeMinutes:0, playSessions:0, sessionMinutes:0, platforms:Object.create(null), activeDays:new Set(), recentEvents:0 };
  for (const game of list) {
    const status = game?.progress || "Nicht begonnen";
    if (status === "In Arbeit") stats.inProgress++;
    else if (status === "Abgeschlossen") stats.completed++;
    else stats.notStarted++;
    const playtime = game?.playtimeMinutes;
    if (Number.isSafeInteger(playtime) && playtime > 0 && playtime <= 10000000) stats.totalPlaytimeMinutes += playtime;
    const platform = ["xbox", "playstation", "pc", "nintendo", "other"].includes(game?.platform) ? game.platform : "other";
    stats.platforms[platform] = (stats.platforms[platform] || 0) + 1;
    const objectives = Array.isArray(game?.objectives) ? game.objectives.slice(0, 500) : [];
    stats.totalObjectives += objectives.length;
    stats.completedObjectives += objectives.filter(item => item?.done === true).length;
    const achievements = Array.isArray(game?.achievements) ? game.achievements.slice(0, 1000) : [];
    stats.totalAchievements += achievements.length;
    for (const achievement of achievements) {
      const score = achievement?.gamerscore;
      const validScore = Number.isSafeInteger(score) && score >= 0 && score <= 1000;
      if (validScore) stats.totalGamerscore += score;
      if (achievement?.unlocked === true) {
        stats.unlockedAchievements++;
        if (validScore) stats.unlockedGamerscore += score;
      }
    }
  }
  const gameById = new Map(list.filter(game => typeof game?.id === "string" && game.id.length <= 120 && game.id.trim() && game.id.trim() === game.id).map(game => [game.id, game]));
  const playtimeByGame = new Map();
  for (const event of uniqueEvents) {
    if (event?.type !== "play-session" || (event.gameId != null && (typeof event.gameId !== "string" || event.gameId.length > 120 || !event.gameId.trim() || event.gameId.trim() !== event.gameId)) || !Number.isSafeInteger(event.durationMinutes) || event.durationMinutes < 1 || event.durationMinutes > 1440 || (typeof event.occurredAt !== "string" || event.occurredAt.length > 64 || !Number.isFinite(Date.parse(event.occurredAt)))) continue;
    const game = typeof event.gameId === "string" ? gameById.get(event.gameId) : null;
    if (!game) continue;
    const current = playtimeByGame.get(game.id) || { id:game.id, name:typeof game.name === "string" && game.name.length <= 100 && game.name.trim() ? game.name : "Unbekanntes Spiel", sessions:0, minutes:0, lastPlayedAt:null };
    current.sessions++;
    current.minutes += event.durationMinutes;
    const occurredAt = typeof event.occurredAt === "string" ? Date.parse(event.occurredAt) : NaN;
    if (Number.isFinite(occurredAt) && (!current.lastPlayedAt || occurredAt > Date.parse(current.lastPlayedAt))) current.lastPlayedAt = new Date(occurredAt).toISOString();
    playtimeByGame.set(game.id, current);
  }
  const topPlayedGames = [...playtimeByGame.values()].map(game => ({ ...game, averageMinutes:Math.round(game.minutes / game.sessions) })).sort((a,b) => b.minutes-a.minutes || b.sessions-a.sessions || a.name.localeCompare(b.name,"de")).slice(0,5);
  const now = Date.now();
  const weekStartDate = new Date(now);
  weekStartDate.setHours(0, 0, 0, 0);
  weekStartDate.setDate(weekStartDate.getDate() - 6);
  const weekStart = weekStartDate.getTime();
  const localDateKey = date => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  };
  const weeklyPlayActivity = Array.from({length:7}, (_, index) => {
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return { date: localDateKey(date), label: new Intl.DateTimeFormat("de-DE", { weekday:"short" }).format(date).replace(".", ""), sessions:0, minutes:0 };
  });
  const activityByDate = new Map(weeklyPlayActivity.map(day => [day.date, day]));
  const sessionDays = new Set();
  for (const event of uniqueEvents) {
    if (event?.type === "play-session" && (event.gameId == null || (typeof event.gameId === "string" && event.gameId.length <= 120 && event.gameId.trim() && event.gameId.trim() === event.gameId)) && Number.isSafeInteger(event.durationMinutes) && event.durationMinutes >= 1 && event.durationMinutes <= 1440) {
      const sessionTime = typeof event.occurredAt === "string" && event.occurredAt.length <= 64 ? Date.parse(event.occurredAt) : NaN;
      if (Number.isFinite(sessionTime)) {
        stats.playSessions++;
        stats.sessionMinutes += event.durationMinutes;
        if (sessionTime <= now) sessionDays.add(localDateKey(new Date(sessionTime)));
      }
      if (Number.isFinite(sessionTime) && sessionTime >= weekStart && sessionTime <= now) {
        const day = activityByDate.get(localDateKey(new Date(sessionTime)));
        if (day) { day.sessions++; day.minutes += event.durationMinutes; }
      }
    }
    const time = typeof event?.occurredAt === "string" && event.occurredAt.length <= 64 ? Date.parse(event.occurredAt) : NaN;
    if (!Number.isFinite(time) || time < weekStart || time > now) continue;
    stats.activeDays.add(localDateKey(new Date(time)));
    stats.recentEvents++;
  }
  // Count consecutive local calendar days without limiting the streak to the seven-day chart.
  const streakDate = new Date(now);
  streakDate.setHours(0, 0, 0, 0);
  if (!sessionDays.has(localDateKey(streakDate))) streakDate.setDate(streakDate.getDate() - 1);
  let currentStreakDays = 0;
  while (currentStreakDays < 10000 && sessionDays.has(localDateKey(streakDate))) {
    currentStreakDays++;
    streakDate.setDate(streakDate.getDate() - 1);
  }
  const sortedSessionDays = [...sessionDays].sort();
  let longestStreakDays = 0;
  let consecutiveDays = 0;
  let previousSessionDate = null;
  for (const dateKey of sortedSessionDays) {
    const sessionDate = new Date(dateKey + "T12:00:00");
    if (previousSessionDate) {
      const expectedDate = new Date(previousSessionDate);
      expectedDate.setDate(expectedDate.getDate() + 1);
      consecutiveDays = localDateKey(expectedDate) === dateKey ? consecutiveDays + 1 : 1;
    } else {
      consecutiveDays = 1;
    }
    longestStreakDays = Math.max(longestStreakDays, consecutiveDays);
    previousSessionDate = sessionDate;
  }
  const names = { xbox:"Xbox", playstation:"PlayStation", pc:"PC", nintendo:"Nintendo", other:"Andere" };
  const platforms = Object.entries(stats.platforms).map(([id,count]) => ({id,name:names[id] || "Andere",count,percent:stats.totalGames ? Math.round(count/stats.totalGames*100) : 0})).sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,"de"));
  return {...stats,currentStreakDays,longestStreakDays,totalPlaytimeHours:Math.floor(stats.totalPlaytimeMinutes/60),sessionHours:Math.floor(stats.sessionMinutes/60),sessionRemainingMinutes:stats.sessionMinutes%60,averageSessionMinutes:stats.playSessions ? Math.round(stats.sessionMinutes/stats.playSessions) : 0,weeklyPlayActivity,topPlayedGames,remainingPlaytimeMinutes:stats.totalPlaytimeMinutes%60,activeDays:stats.activeDays.size,platforms,objectivePercent:stats.totalObjectives ? Math.round(stats.completedObjectives/stats.totalObjectives*100):0,achievementPercent:stats.totalAchievements ? Math.round(stats.unlockedAchievements/stats.totalAchievements*100):0,completionPercent:stats.totalGames ? Math.round(stats.completed/stats.totalGames*100):0};
}
