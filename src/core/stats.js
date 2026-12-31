/** Aggregate local library metrics without mutating saved games. */
export function buildGamingStats(games = [], history = []) {
  const list = Array.isArray(games) ? games : [];
  const events = Array.isArray(history) ? history : [];
  const stats = { totalGames:list.length, inProgress:0, completed:0, notStarted:0, totalObjectives:0, completedObjectives:0, totalAchievements:0, unlockedAchievements:0, totalGamerscore:0, unlockedGamerscore:0, totalPlaytimeMinutes:0, playSessions:0, sessionMinutes:0, platforms:{}, activeDays:new Set(), recentEvents:0 };
  for (const game of list) {
    const status = game?.progress || "Nicht begonnen";
    if (status === "In Arbeit") stats.inProgress++;
    else if (status === "Abgeschlossen") stats.completed++;
    else stats.notStarted++;
    const playtime = game?.playtimeMinutes;
    if (Number.isSafeInteger(playtime) && playtime > 0 && playtime <= 10000000) stats.totalPlaytimeMinutes += playtime;
    const platform = String(game?.platform || "other");
    stats.platforms[platform] = (stats.platforms[platform] || 0) + 1;
    const objectives = Array.isArray(game?.objectives) ? game.objectives : [];
    stats.totalObjectives += objectives.length;
    stats.completedObjectives += objectives.filter(item => item?.done === true).length;
    const achievements = Array.isArray(game?.achievements) ? game.achievements : [];
    stats.totalAchievements += achievements.length;
    for (const achievement of achievements) {
      const score = Number(achievement?.gamerscore);
      if (Number.isFinite(score) && score > 0) stats.totalGamerscore += score;
      if (achievement?.unlocked === true) {
        stats.unlockedAchievements++;
        if (Number.isFinite(score) && score > 0) stats.unlockedGamerscore += score;
      }
    }
  }
  const weekStart = Date.now() - 7 * 86400000;
  for (const event of events) {
    if (event?.type === "play-session" && Number.isSafeInteger(event.durationMinutes) && event.durationMinutes >= 1 && event.durationMinutes <= 1440) {
      stats.playSessions++;
      stats.sessionMinutes += event.durationMinutes;
    }
    const time = Date.parse(event?.occurredAt || "");
    if (!Number.isFinite(time) || time < weekStart || time > Date.now()) continue;
    stats.activeDays.add(new Date(time).toISOString().slice(0, 10));
    stats.recentEvents++;
  }
  const names = { xbox:"Xbox", playstation:"PlayStation", pc:"PC", nintendo:"Nintendo", other:"Andere" };
  const platforms = Object.entries(stats.platforms).map(([id,count]) => ({id,name:names[id] || "Andere",count,percent:stats.totalGames ? Math.round(count/stats.totalGames*100) : 0})).sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name,"de"));
  return {...stats,totalPlaytimeHours:Math.floor(stats.totalPlaytimeMinutes/60),sessionHours:Math.floor(stats.sessionMinutes/60),sessionRemainingMinutes:stats.sessionMinutes%60,averageSessionMinutes:stats.playSessions ? Math.round(stats.sessionMinutes/stats.playSessions) : 0,remainingPlaytimeMinutes:stats.totalPlaytimeMinutes%60,activeDays:stats.activeDays.size,platforms,objectivePercent:stats.totalObjectives ? Math.round(stats.completedObjectives/stats.totalObjectives*100):0,achievementPercent:stats.totalAchievements ? Math.round(stats.unlockedAchievements/stats.totalAchievements*100):0,completionPercent:stats.totalGames ? Math.round(stats.completed/stats.totalGames*100):0};
}
