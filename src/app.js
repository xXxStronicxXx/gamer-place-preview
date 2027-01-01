import { readJson, readText, writeJson, writeText } from "./core/storage.js";
import { validateGame, validateGameCover } from "./core/validation.js";
import { validateBackup, isValidBackupFileSize, isValidBackupText, MAX_BACKUP_FILE_BYTES } from "./core/backup.js";
import { addGame, removeGameById, searchGames, sortGames, updateGameById, addObjective, toggleObjective, getObjectiveProgress, addAchievement, toggleAchievement, getAchievementProgress, removeAchievementById, normalizeStoredGames } from "./core/library.js";
import { buildProfile, normalizeStoredProfile } from "./core/profile.js";
import { addHistoryEvent, filterHistoryEvents, updateHistoryEventTimestamp, normalizeStoredHistory } from "./core/history.js";
import { getRankProgress, awardRankXp, prestigeRank, normalizeStoredRankState } from "./core/ranks.js";
import { normalizeStoredSettings, normalizeStoredFeedback } from "./core/local-state.js";
import { findCatalogGame, searchCatalog } from "./core/catalog.js";
import { buildAssistantContext, getLocalAssistantReply } from "./core/assistant.js";
import { createScanBatch, addScanFiles, removeScanItem, clearScanBatch, normalizeScanBatch, getScanBatchSummary } from "./core/smart-sync.js";
import { initAuthUI, getAuthenticatedUser, askGamingAssistant, searchAuthenticatedGameCatalog } from "./core/auth.js";
import { mergeExternalCatalogSuggestions, storeExternalCatalogCache } from "./core/external-catalog.js";
import { prepareLocalCloudPreview } from "./core/cloud-preview.js";
import { buildGamingStats, getGamePlaySessions } from "./core/stats.js";

const app = {
  version: "0.99.27",
  storageKey: "gamer-place-foundation",
  tutorialKey: "gamer-place-tutorial-complete",
  profileKey: "gamer-place-demo-profile",
  tutorialStep: 0,
  messageTimer: null,
  runtimeErrors: [],
  profileAvatarData: "",
  modalReturnFocus: new Map()
};

function showAppModal(id, focusSelector) {
  const modal = document.getElementById(id);
  if (!modal) return;
  app.modalReturnFocus.set(id, document.activeElement);
  modal.hidden = false;
  const target = focusSelector ? modal.querySelector(focusSelector) : modal.querySelector("[role=\"dialog\"]");
  target?.focus();
}

function hideAppModal(id) {
  const modal = document.getElementById(id);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  const returnTarget = app.modalReturnFocus.get(id);
  app.modalReturnFocus.delete(id);
  if (returnTarget?.isConnected && !returnTarget.disabled && returnTarget.getClientRects().length > 0) returnTarget.focus();
}

const tutorialSteps = [
  { title: "Willkommen in deinem Gaming-Hub.", copy: "Gamer Place bündelt deine Spiele, Fortschritte, Guides und Community an einem Ort. Die Einführung kannst du jederzeit erneut öffnen." },
  { title: "Richte dein Spielerprofil ein.", copy: "Wähle später deinen Spielernamen, ein eigenes Profilbild und einen Hintergrund. Dein Level, Emblem und Prestige werden separat durch dein Spielerprofil-System dargestellt." },
  { title: "Füge deine eigenen Games hinzu.", copy: "Deine Bibliothek bleibt persönlich. Für jedes Spiel kannst du Fortschritt, Story, Erfolge, Fundorte und eigene Ziele verwalten." },
  { title: "Halte deinen Fortschritt aktuell.", copy: "Smart Sync soll Screenshots und Clips gesammelt auswerten, doppelte Einträge erkennen und Änderungen zur Bestätigung vorlegen." },
  { title: "Entdecke, spiele und steige auf.", copy: "Mit bestätigten Aktivitäten sammelst du XP und Coins. Challenges, Guides und Community helfen dir auf deinem Weg." }
];

function openTutorial() {
  app.tutorialStep = 0;
  renderTutorialStep();
  showAppModal("tutorial-modal", "#close-tutorial");
}

function closeTutorial() {
  hideAppModal("tutorial-modal");
  writeText(app.tutorialKey, "seen");
}

function renderTutorialStep() {
  const step = tutorialSteps[app.tutorialStep];
  document.querySelector("#tutorial-step-label").textContent = `SCHRITT ${app.tutorialStep + 1} VON ${tutorialSteps.length}`;
  document.querySelector("#tutorial-title").textContent = step.title;
  document.querySelector("#tutorial-copy").textContent = step.copy;
  document.querySelector("#tutorial-progress-bar").style.width = `${((app.tutorialStep + 1) / tutorialSteps.length) * 100}%`;
  const next = document.querySelector("#tutorial-next");
  next.innerHTML = app.tutorialStep === tutorialSteps.length - 1 ? "Los geht's <span>↗</span>" : "Weiter <span>→</span>";
}

function initFeaturedDiscoveries() {
  document.querySelectorAll("[data-featured-game]").forEach(card => {
    card.addEventListener("click", () => {
      const field = document.querySelector("#new-game-name");
      if (field) {
        field.value = card.dataset.featuredGame || "";
        window.setTimeout(() => field.focus(), 120);
      }
    });
  });
}

function initNavigation() {
  const links = [...document.querySelectorAll(".nav-link, .mobile-nav a")];

  function syncActiveNavigation() {
    const currentHash = window.location.hash || "#home";
    const labels = {
      "#home": "HOME", "#games": "SPIELE & GAME HUBS", "#gaming-stats": "GAMING-STATISTIKEN", "#achievements": "ERFOLGE",
      "#history": "GAMING-HISTORY", "#scanner": "SMART SYNC", "#rewards": "REWARDS",
      "#community": "COMMUNITY", "#calendar": "KALENDER & NEWS", "#support": "SUPPORT",
      "#settings": "EINSTELLUNGEN"
    };
    // Several desktop labels can currently point to the same preview section.
    // Highlight only the first matching destination so one location never appears
    // as multiple simultaneously active navigation items.
    const activeLink = links.find(link => link.getAttribute("href") === currentHash);
    links.forEach(link => {
      const active = link === activeLink;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const label = document.querySelector("#current-view-label");
    if (label) label.textContent = labels[currentHash] || "GAMER PLACE";
  }

  links.forEach(link => link.addEventListener("click", () => {
    // The browser updates the hash after this handler; keep the active state in sync.
    window.requestAnimationFrame(syncActiveNavigation);
  }));
  window.addEventListener("hashchange", syncActiveNavigation);
  window.addEventListener("popstate", syncActiveNavigation);
  syncActiveNavigation();
}

function readProfile() {
  return normalizeStoredProfile(readJson(app.profileKey, null));
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "GP";
}

function renderProfile(profile) {
  const name = profile?.name || "Dein Profil";
  const avatarMarks = { initials: profile?.name ? initials(profile.name) : "GP", pilot: "✦", ghost: "◈", crown: "♛", bolt: "ϟ", orbit: "◎" };
  const mark = avatarMarks[profile?.avatarStyle || "initials"] || avatarMarks.initials;
  document.querySelectorAll(".profile-chip strong").forEach(node => node.textContent = name);
  const mobileName = document.querySelector("#mobile-player-name");
  if (mobileName) mobileName.textContent = name;
  document.querySelectorAll(".profile-chip .avatar, #rail-avatar, #profile-preview-avatar, #mobile-open-profile").forEach(node => {
    node.textContent = mark;
    node.style.backgroundImage = profile?.avatarData ? `url("${profile.avatarData}")` : "";
    node.classList.toggle("has-custom-image", Boolean(profile?.avatarData));
  });
  const railName = document.querySelector("#rail-player-name");
  if (railName) railName.textContent = name;
  document.querySelector("#profile-preview-name").textContent = name;
  const preview = document.querySelector(".profile-preview");
  if (preview) preview.dataset.profileBackground = profile?.background || "graphite";
  const upload = document.querySelector("#player-avatar-upload");
  if (upload) upload.value = "";
}

function openProfile() {
  const profile = readProfile();
  document.querySelector("#player-name").value = profile?.name || "";
  document.querySelector("#player-bio").value = profile?.bio || "";
  document.querySelector("#player-avatar-style").value = profile?.avatarStyle || "initials";
  document.querySelector("#player-background").value = profile?.background || "graphite";
  app.profileAvatarData = profile?.avatarData || "";
  renderProfile(profile);
  showAppModal("profile-modal", "#player-name");
}

function closeProfile() {
  hideAppModal("profile-modal");
}

function initProfile() {
  const profile = readProfile();
  renderProfile(profile);
  document.querySelector("#open-profile").addEventListener("click", openProfile);
  document.querySelector("#mobile-open-profile")?.addEventListener("click", openProfile);
  document.querySelector("#rail-open-profile")?.addEventListener("click", openProfile);
  document.querySelector(".mobile-nav a[href='#profile']")?.addEventListener("click", event => {
    event.preventDefault();
    openProfile();
  });
  document.querySelector("#close-profile").addEventListener("click", closeProfile);
  document.querySelector("#cancel-profile").addEventListener("click", closeProfile);
  document.querySelector("#player-background").addEventListener("change", event => { document.querySelector(".profile-preview").dataset.profileBackground = event.target.value; });
  document.querySelector("#player-avatar-upload").addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 500 * 1024) { event.target.value = ""; showAppMessage("Bitte ein JPG-, PNG- oder WebP-Bild bis 500 KB wählen.", "error"); return; }
    const reader = new FileReader();
    reader.onload = () => { app.profileAvatarData = String(reader.result || ""); const previewAvatar = document.querySelector("#profile-preview-avatar"); previewAvatar.style.backgroundImage = app.profileAvatarData ? `url("${app.profileAvatarData}")` : ""; previewAvatar.classList.toggle("has-custom-image", Boolean(app.profileAvatarData)); };
    reader.onerror = () => showAppMessage("Das Bild konnte nicht gelesen werden.", "error");
    reader.readAsDataURL(file);
  });
  document.querySelector("#remove-profile-image").addEventListener("click", () => { app.profileAvatarData = ""; const avatar = document.querySelector("#profile-preview-avatar"); avatar.style.backgroundImage = ""; avatar.classList.remove("has-custom-image"); document.querySelector("#player-avatar-upload").value = ""; });
  document.querySelector("#player-avatar-style").addEventListener("change", () => {
    const current = readProfile() || {};
    renderProfile({ ...current, name: document.querySelector("#player-name").value.trim() || "Dein Profil", avatarStyle: document.querySelector("#player-avatar-style").value, avatarData: app.profileAvatarData, background: document.querySelector("#player-background").value });
  });
  document.querySelector("#player-name").addEventListener("input", event => {
    const name = event.target.value.trim() || "Dein Profil";
    document.querySelector("#profile-preview-name").textContent = name;
    const style = document.querySelector("#player-avatar-style").value;
    const marks = { initials: name === "Dein Profil" ? "GP" : initials(name), pilot: "✦", ghost: "◈", crown: "♛", bolt: "ϟ", orbit: "◎" };
    document.querySelector("#profile-preview-avatar").textContent = marks[style] || marks.initials;
  });
  document.querySelector("#profile-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = document.querySelector("#player-name").value.trim();
    const bio = document.querySelector("#player-bio").value.trim();
    const avatarStyle = document.querySelector("#player-avatar-style").value;
    const validation = buildProfile({ name, bio, avatarStyle, avatarData: app.profileAvatarData, background: document.querySelector("#player-background").value });
    if (!validation.valid) {
      showAppMessage(validation.message, "error");
      return;
    }
    const saved = validation.value;
    if (!writeJson(app.profileKey, saved)) {
      showAppMessage("Profil konnte nicht gespeichert werden. Bitte prüfe den Gerätespeicher.", "error");
      return;
    }
    renderProfile(saved);
    closeProfile();
  });
  document.querySelector("#profile-modal").addEventListener("click", event => {
    if (event.target.id === "profile-modal") closeProfile();
  });
}

const rankKey = "gamer-place-rank-state";

function readRankState() {
  const saved = readJson(rankKey, {});
  return normalizeStoredRankState(saved);
}

function renderRank() {
  const rank = getRankProgress(readRankState());
  const insignia = rank.prestige ? `P${rank.prestige}` : rank.level >= 60 ? "✦" : rank.level >= 40 ? "★" : rank.level >= 20 ? "Ⅲ" : rank.level >= 10 ? "Ⅱ" : "Ⅰ";
  const tier = rank.prestige ? "prestige" : rank.level >= 60 ? "commander" : rank.level >= 40 ? "veteran" : rank.level >= 20 ? "elite" : rank.level >= 10 ? "experienced" : "recruit";
  const setText = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };
  const badge = document.querySelector("#rank-badge");
  if (badge) { badge.textContent = insignia; badge.dataset.tier = tier; badge.setAttribute("aria-label", `Level ${rank.level}, ${rank.title}`); }
  setText("#rank-prestige-emblem", rank.prestige ? `PRESTIGE ${rank.prestige} / 10` : "STANDARD");
  setText("#rank-level", `Level ${rank.level}`);
  setText("#rank-title", rank.title);
  setText("#rank-xp", `${rank.currentLevelXp.toLocaleString("de-DE")} XP`);
  setText("#rank-next", rank.level === 70 ? "Prestige verfügbar" : `${rank.xpToNextLevel.toLocaleString("de-DE")} XP bis Level ${rank.level + 1}`);
  setText("#rank-total-xp", `${rank.totalXp.toLocaleString("de-DE")} XP insgesamt gesammelt`);
  const bar = document.querySelector("#rank-progress-bar");
  if (bar) bar.style.width = `${rank.progress}%`;
  setText("#rail-xp-percent", `${rank.progress}%`);
  setText("#rail-xp-current", `${rank.currentLevelXp.toLocaleString("de-DE")} XP`);
  setText("#rail-xp-next", rank.level === 70 ? "Prestige" : `${(rank.level * 1000).toLocaleString("de-DE")} XP`);
  const railBar = document.querySelector("#rail-xp-bar");
  if (railBar) railBar.style.width = `${rank.progress}%`;
  const prestige = document.querySelector("#rank-prestige");
  if (prestige) prestige.hidden = !rank.canPrestige;
  setText("#rank-screen-level", `LEVEL ${rank.level} / 70`);
  setText("#rank-screen-emblem", insignia);
  setText("#rank-screen-title-name", rank.title.toUpperCase());
  setText("#rail-player-rank", `LEVEL ${rank.level} · ${rank.title}`);
  document.querySelectorAll(".profile-chip small").forEach(node => { node.textContent = `Level ${rank.level} · ${rank.title}`; });
  if (prestige) prestige.textContent = `PRESTIGE ${rank.prestige + 1} AKTIVIEREN`;
  setText("#rank-screen-prestige", `PRESTIGE ${rank.prestige} / 10`);
  setText("#rank-screen-total-xp", `${rank.totalXp.toLocaleString("de-DE")} XP GESAMT`);
  const screenBar = document.querySelector("#rank-screen-progress");
  if (screenBar) screenBar.style.width = `${rank.progress}%`;
  const prestigeList = document.querySelector("#prestige-ladder");
  if (prestigeList) prestigeList.innerHTML = Array.from({ length: 10 }, (_, i) => { const n = i + 1; const state = n <= rank.prestige ? "ERREICHT" : n === rank.prestige + 1 && rank.canPrestige ? "BEREIT" : "GESPERRT"; return `<div class="prestige-item"><b>${String(n).padStart(2, "0")}</b><strong>PRESTIGE ${n}</strong><small>${state}</small></div>`; }).join("");
  const levelList = document.querySelector("#rank-level-ladder");
  if (levelList) levelList.innerHTML = Array.from({ length: 70 }, (_, i) => { const n = i + 1; const state = n < rank.level ? "✓" : n === rank.level ? "AKTUELL" : "—"; const title = n >= 60 ? "KOMMANDANT" : n >= 50 ? "OBERST" : n >= 40 ? "MAJOR" : n >= 30 ? "HAUPTMANN" : n >= 20 ? "LEUTNANT" : n >= 10 ? "VETERAN" : "REKRUT"; return `<div class="rank-level-item${n === rank.level ? " current" : ""}"${n === rank.level ? ` aria-current="step"` : ""} title="Level ${n} · ${title}"><b>${String(n).padStart(2, "0")}</b><span>${title}</span><small>${state}</small></div>`; }).join("");
}

function playRankUpSound() {
  if (!readSettings().sounds) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(0.05, context.currentTime + 0.035);
    master.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.05);
    master.connect(context.destination);
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = index === 3 ? "triangle" : "sine";
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0.0001, context.currentTime + index * 0.105);
      envelope.gain.exponentialRampToValueAtTime(index === 3 ? 0.48 : 0.24, context.currentTime + index * 0.105 + 0.025);
      envelope.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.105 + 0.48);
      oscillator.connect(envelope); envelope.connect(master);
      oscillator.start(context.currentTime + index * 0.105);
      oscillator.stop(context.currentTime + index * 0.105 + 0.5);
    });
    window.setTimeout(() => context.close(), 1500);
  } catch { /* Audio remains optional. */ }
}
function awardExperience(amount, key) {
  const result = awardRankXp(readRankState(), amount, key);
  if (!result.awarded) return false;
  if (!writeJson(rankKey, result.state)) { showAppMessage("XP konnten nicht gespeichert werden. Bitte prüfe den Gerätespeicher.", "error"); return false; }
  const previousLevel = getRankProgress({ ...result.state, xp: Math.max(0, result.state.xp - amount) }).level;
  renderRank();
  if (result.rank && result.rank.level > previousLevel) playRankUpSound();
  showAppMessage(`+${amount} XP gesammelt!`, "success");
  return true;
}

function initRank() {
  renderRank();
  document.querySelector("#rank-prestige").addEventListener("click", () => {
    const result = prestigeRank(readRankState());
    if (!result.changed) return;
    if (!window.confirm(`Prestige ${result.state.prestige} aktivieren? Dein Level startet wieder bei 1. Deine gesamte XP bleibt erhalten.`)) return;
    if (!writeJson(rankKey, result.state)) { showAppMessage("Prestige konnte nicht gespeichert werden.", "error"); return; }
    renderRank();
    showAppMessage(`Prestige ${result.state.prestige} erreicht!`, "success");
  });
}
function readGames() {
  const games = readJson("gamer-place-demo-games", []);
  return normalizeStoredGames(games);
}

const historyKey = "gamer-place-demo-history";

function readHistory() {
  const events = readJson(historyKey, []);
  return normalizeStoredHistory(events);
}

function recordHistory(input) {
  const result = addHistoryEvent(readHistory(), input);
  if (!result.added) return false;
  return writeJson(historyKey, result.events);
}

function renderHistory() {
  const type = document.querySelector("#history-type").value;
  const source = document.querySelector("#history-source").value;
  const gameFilter = document.querySelector("#history-game");
  const selectedGameId = gameFilter.value;
  const games = readGames().slice().sort((left, right) => String(left.name || "").localeCompare(String(right.name || ""), "de"));
  gameFilter.replaceChildren(new Option("Alle Spiele", ""), ...games.map(game => new Option(game.name, game.id)));
  gameFilter.value = games.some(game => game.id === selectedGameId) ? selectedGameId : "";
  const gameId = gameFilter.value;
  const query = document.querySelector("#history-search").value;
  const from = document.querySelector("#history-from").value;
  const to = document.querySelector("#history-to").value;
  const events = filterHistoryEvents(readHistory(), { type, source, gameId, query, from, to });
  const list = document.querySelector("#history-list");
  list.replaceChildren();
  document.querySelector("#history-count").textContent = `${events.length} / ${readHistory().length}`;
  renderDashboardPreview();
  if (!events.length) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = readHistory().length ? "Keine passenden Aktivitäten gefunden." : "Noch keine Aktivitäten. Sobald du Spiele, Ziele oder Erfolge pflegst, erscheint hier deine persönliche Chronik.";
    list.append(empty);
    return;
  }
  events.forEach(event => {
    const item = document.createElement("article");
    item.className = "history-item";
    const marker = document.createElement("span");
    marker.className = "history-marker";
    marker.setAttribute("aria-hidden", "true");
    marker.textContent = event.type === "play-session" ? "◷" : event.type === "achievement-unlocked" ? "✧" : event.type === "objective-completed" ? "✓" : "▣";
    const body = document.createElement("div");
    body.className = "history-item-body";
    const title = document.createElement("strong");
    title.textContent = event.title;
    const detail = document.createElement("p");
    detail.textContent = event.details || "Manuell in Gamer Place erfasst";
    const meta = document.createElement("small");
    const game = readGames().find(entry => entry.id === event.gameId);
    meta.textContent = [new Date(event.occurredAt).toLocaleString("de-DE"), game?.name, "Quelle: " + event.source].filter(Boolean).join(" · ");
    body.append(title, detail, meta);
    item.append(marker, body);
    list.append(item);
  });
}

function initHistory() {
  ["#history-type", "#history-source", "#history-game", "#history-search", "#history-from", "#history-to"].forEach(selector => {
    const control = document.querySelector(selector);
    control.addEventListener(selector === "#history-search" ? "input" : "change", renderHistory);
  });
  document.querySelector("#history-reset").addEventListener("click", () => {
    ["#history-type", "#history-source", "#history-game", "#history-search", "#history-from", "#history-to"].forEach(selector => {
      document.querySelector(selector).value = "";
    });
    renderHistory();
  });
  renderHistory();
}



function renderActivitySummary() {
  const events = readHistory();
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - (6 - index));
    const next = new Date(date);
    next.setDate(date.getDate() + 1);
    const count = events.filter(event => {
      const time = new Date(event.occurredAt);
      return time >= date && time < next;
    }).length;
    return { date, count };
  });
  const max = Math.max(1, ...days.map(day => day.count));
  const bars = document.querySelectorAll("#activity-bars i");
  const labels = document.querySelectorAll("#activity-days span");
  days.forEach((day, index) => {
    const height = day.count ? Math.max(12, Math.round(day.count / max * 100)) : 3;
    if (bars[index]) {
      bars[index].style.height = `${height}%`;
      bars[index].title = `${day.count} Aktivität(en)`;
      bars[index].setAttribute("aria-label", `${day.date.toLocaleDateString("de-DE")}: ${day.count} Aktivitäten`);
      bars[index].classList.toggle("has-activity", day.count > 0);
    }
    if (labels[index]) labels[index].textContent = day.date.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "").toUpperCase();
  });
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const summary = document.querySelector("#activity-summary");
  if (summary) summary.textContent = total ? `${total} protokollierte Aktion(en) in den letzten 7 Tagen.` : "Noch keine protokollierten Aktionen in den letzten 7 Tagen.";
}

function renderDashboardPreview() {
  const allGames = readGames();
  renderGamingStats(buildGamingStats(allGames, readHistory()));
  const gameMetric = document.querySelector("#dashboard-game-total");
  if (gameMetric) gameMetric.textContent = String(allGames.length);
  const mobileTotal = document.querySelector("#mobile-total-games");
  if (mobileTotal) mobileTotal.textContent = String(allGames.length);
  const achievementTotals = allGames.reduce((sum, game) => {
    const progress = getAchievementProgress(Array.isArray(game.achievements) ? game.achievements : []);
    sum.unlocked += progress.unlocked; sum.total += progress.total;
    sum.score += progress.unlockedGamerscore; sum.possible += progress.gamerscore;
    return sum;
  }, { unlocked: 0, total: 0, score: 0, possible: 0 });
  const achievementPercent = achievementTotals.total ? Math.round(achievementTotals.unlocked / achievementTotals.total * 100) : 0;
  const gamerscorePercent = achievementTotals.possible ? Math.round(achievementTotals.score / achievementTotals.possible * 100) : 0;
  mobilePut("#mobile-achievement-count", achievementTotals.unlocked + " / " + achievementTotals.total + " unlocked");
  mobilePut("#mobile-achievement-percent", achievementPercent + "%");
  mobilePut("#mobile-gamerscore-count", achievementTotals.score.toLocaleString("de-DE") + " / " + achievementTotals.possible.toLocaleString("de-DE"));
  mobilePut("#mobile-gamerscore-percent", gamerscorePercent + "%");
  const achievementBar = document.querySelector("#mobile-achievement-bar");
  const gamerscoreBar = document.querySelector("#mobile-gamerscore-bar");
  if (achievementBar) achievementBar.style.width = achievementPercent + "%";
  if (gamerscoreBar) gamerscoreBar.style.width = gamerscorePercent + "%";
  const games = allGames.slice().sort((a, b) => { const priority = game => game.progress === "In Arbeit" ? 0 : game.progress === "Nicht begonnen" ? 1 : game.progress === "Abgeschlossen" ? 2 : 1; return priority(a) - priority(b) || String(b.addedAt || "").localeCompare(String(a.addedAt || "")); }).slice(0, 3);
  const recent = document.querySelector("#recent-game-list");
  if (recent) {
    recent.replaceChildren();
    if (!games.length) {
      const empty = document.createElement("article");
      empty.className = "game-tile game-placeholder-one";
      empty.innerHTML = '<div class="game-art-label">DEINE BIBLIOTHEK</div><div><span class="game-status">NOCH NICHT VERKNÜPFT</span><h3>Dein erstes Game</h3><p>Füge ein Spiel hinzu, um hier deinen Fortschritt zu sehen.</p></div>';
      recent.append(empty);
      const sync = document.createElement("article");
      sync.className = "game-tile game-placeholder-two";
      sync.innerHTML = '<div class="game-art-label">SMART SYNC</div><div><span class="game-status">BEREIT FÜR DEINEN START</span><h3>Fortschritt synchronisieren</h3><p>Scans und Spielstände später gesammelt abgleichen.</p></div>';
      recent.append(sync);
    } else {
      games.forEach((game, index) => {
        const tile = document.createElement("article");
        const gameKey = String(game.name || "").toLowerCase();
        const artClass = /forza|need for speed|the crew|gran turismo|f1 2[45]|formula 1/.test(gameKey) ? "game-art-racing" : /ea sports fc|fifa|nba 2k|madden|mlb the show|nhl 2k|wwe 2k/.test(gameKey) ? "game-art-sports" : /minecraft|lego|animal crossing|terraria|roblox|stardew|sims 4|cities: skylines|euro truck|american truck|flight simulator/.test(gameKey) ? "game-art-sandbox" : /pokemon|pokémon|mario|zelda|kirby|sonic/.test(gameKey) ? "game-art-anime" : /resident evil|outlast|dead space|silent hill|phasmophobia|dying light|the forest/.test(gameKey) ? "game-art-horror" : /red dead|rdr2|far cry|mafia|western/.test(gameKey) ? "game-art-western" : /starfield|halo|mass effect|destiny|no man.s sky/.test(gameKey) ? "game-art-scifi" : /assassin|elden ring|witcher|god of war|cyberpunk|hogwarts|baldur|diablo|hades/.test(gameKey) ? "game-art-fantasy" : /call of duty|warzone|battlefield|rainbow six|ghost recon|counter-strike|valorant|pubg|apex|overwatch/.test(gameKey) ? "game-art-urban" : /gta|grand theft auto|watch dogs/.test(gameKey) ? "game-art-urban" : /among us|fall guys|rocket league|cuphead|hollow knight|ori|sea of stars|palworld/.test(gameKey) ? "game-art-indie" : index ? "game-placeholder-two" : "game-placeholder-one";
        tile.className = `game-tile ${artClass}`;
        const cover = document.createElement("div");
        cover.className = "game-cover " + artClass;
        const coverTitle = document.createElement("span");
        coverTitle.className = "game-cover-title";
        coverTitle.textContent = game.name;
        cover.append(coverTitle);
        const body = document.createElement("div");
        body.className = "game-info";
        const title = document.createElement("h3");
        title.textContent = game.name;
        const meta = document.createElement("div");
        meta.className = "game-tile-meta";
        const platformNames = { xbox: "Xbox", playstation: "PlayStation", pc: "PC", nintendo: "Nintendo", other: "Andere" };
        const platform = document.createElement("span");
        platform.textContent = platformNames[game.platform] || "Plattform offen";
        const status = document.createElement("span");
        status.textContent = game.progress || "Nicht begonnen";
        status.className = "game-tile-status" + (game.progress === "In Arbeit" ? " is-active" : "");
        meta.append(platform, status);
        const objectiveProgress = getObjectiveProgress(Array.isArray(game.objectives) ? game.objectives : []);
        const achievementProgress = getAchievementProgress(Array.isArray(game.achievements) ? game.achievements : []);
        const percent = achievementProgress.total
          ? Math.round(achievementProgress.unlocked / achievementProgress.total * 100)
          : objectiveProgress.total ? Math.round(objectiveProgress.completed / objectiveProgress.total * 100) : 0;
        const progress = document.createElement("div");
        progress.className = "game-progress";
        progress.setAttribute("role", "progressbar");
        progress.setAttribute("aria-valuemin", "0");
        progress.setAttribute("aria-valuemax", "100");
        progress.setAttribute("aria-valuenow", String(percent));
        const fill = document.createElement("span");
        fill.style.width = percent + "%";
        progress.append(fill);
        const progressLabel = document.createElement("small");
        progressLabel.className = "game-progress-label";
        progressLabel.textContent = percent + "%";
        body.append(title, meta, progress, progressLabel);
        tile.append(cover, body);
        tile.addEventListener("click", () => openGameHub(game.id));
        tile.setAttribute("role", "button");
        tile.setAttribute("tabindex", "0");
        tile.setAttribute("aria-label", `${game.name} Game Hub öffnen`);
        tile.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openGameHub(game.id); } });
        recent.append(tile);
      });
    }
  }
  const achievementStats = allGames.reduce((totals, game) => {
    const entries = Array.isArray(game.achievements) ? game.achievements : [];
    totals.total += entries.length;
    totals.unlocked += entries.filter(item => item?.unlocked).length;
    return totals;
  }, { unlocked: 0, total: 0 });
  const achievementTotal = document.querySelector("#achievement-total");
  if (achievementTotal) achievementTotal.textContent = `${achievementStats.unlocked} / ${achievementStats.total}`;
  renderActivitySummary();
  renderAchievementsOverview();
  const rail = document.querySelector("#rail-activity-list");
  if (rail) {
    rail.replaceChildren();
    const events = readHistory().slice(0, 3);
    if (!events.length) {
      const empty = document.createElement("div");
      empty.className = "rail-notice";
      empty.innerHTML = "<b>Willkommen bei Gamer Place</b><small>Füge dein erstes Spiel hinzu.</small>";
      rail.append(empty);
    } else {
      events.forEach(event => {
        const item = document.createElement("div");
        item.className = "rail-notice";
        const title = document.createElement("b");
        title.textContent = event.title;
        const detail = document.createElement("small");
        detail.textContent = new Date(event.occurredAt).toLocaleString("de-DE");
        item.append(title, detail);
        rail.append(item);
      });
    }
  }
}

function renderGamingStats(stats) {
  const put = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };
  put("#stats-total-games", String(stats.totalGames));
  put("#stats-in-progress", String(stats.inProgress));
  put("#stats-completed", String(stats.completed));
  put("#stats-objectives", stats.completedObjectives + " / " + stats.totalObjectives);
  put("#stats-achievements", stats.unlockedAchievements + " / " + stats.totalAchievements);
  put("#stats-gamerscore", stats.unlockedGamerscore.toLocaleString("de-DE") + " G");
  put("#stats-playtime", stats.totalPlaytimeHours.toLocaleString("de-DE") + " Std. " + stats.remainingPlaytimeMinutes + " Min.");
  put("#stats-sessions", String(stats.playSessions));
  put("#stats-session-time", stats.sessionHours + " Std. " + stats.sessionRemainingMinutes + " Min.");
  put("#stats-session-average", stats.averageSessionMinutes + " Min. im Schnitt");
  put("#stats-active-days", stats.activeDays + " / 7");
  put("#stats-current-streak", stats.currentStreakDays + (stats.currentStreakDays === 1 ? " Tag" : " Tage"));
  put("#stats-longest-streak", "Längste Serie: " + stats.longestStreakDays + (stats.longestStreakDays === 1 ? " Tag" : " Tage"));
  put("#stats-recent-events", stats.recentEvents + " Aktionen in 7 Tagen");
  const topGames = document.querySelector("#stats-top-games");
  if (topGames) {
    topGames.replaceChildren();
    if (!stats.topPlayedGames.length) {
      const empty = document.createElement("p"); empty.className = "stats-empty"; empty.textContent = "Erfasse Spiel-Sitzungen direkt im jeweiligen Game Hub, um deine meistgespielten Titel zu sehen."; topGames.append(empty);
    } else {
      stats.topPlayedGames.forEach((game, index) => {
        const row = document.createElement("div"); row.className = "stats-top-game-row";
        const rank = document.createElement("span"); rank.className = "stats-top-game-rank"; rank.textContent = String(index + 1).padStart(2,"0");
        const details = document.createElement("div"); details.className = "stats-top-game-details";
        const name = document.createElement("strong"); name.textContent = game.name;
        const meta = document.createElement("small"); meta.textContent = `${game.sessions} ${game.sessions === 1 ? "Session" : "Sessions"} · Ø ${game.averageMinutes.toLocaleString("de-DE")} Min. pro Session`;
        const lastPlayed = document.createElement("small");
        lastPlayed.className = "stats-top-game-last-played";
        lastPlayed.textContent = game.lastPlayedAt ? `Zuletzt: ${new Intl.DateTimeFormat("de-DE", { dateStyle:"medium", timeStyle:"short" }).format(new Date(game.lastPlayedAt))}` : "Zuletzt: kein Zeitstempel erfasst";
        details.append(name,meta,lastPlayed);
        const time = document.createElement("b"); time.textContent = `${Math.floor(game.minutes/60)} h ${game.minutes%60} min`;
        row.append(rank,details,time); topGames.append(row);
      });
    }
  }
  const activity = document.querySelector("#stats-weekly-activity");
  if (activity) {
    activity.replaceChildren();
    activity.setAttribute("role", "group");
    activity.setAttribute("aria-label", "Spielaktivität der letzten sieben Tage");
    const maxMinutes = Math.max(60, ...stats.weeklyPlayActivity.map(day => day.minutes));
    stats.weeklyPlayActivity.forEach(day => {
      const column = document.createElement("div"); column.className = "stats-activity-day";
      const fullDate = new Intl.DateTimeFormat("de-DE", { dateStyle: "full", timeZone: "UTC" }).format(new Date(day.date + "T12:00:00Z"));
      column.setAttribute("role", "img");
      column.setAttribute("aria-label", fullDate + ": " + day.minutes + " Minuten, " + day.sessions + " " + (day.sessions === 1 ? "Session" : "Sessions"));
      const value = document.createElement("strong"); value.textContent = day.minutes ? day.minutes + " Min." : "–";
      const track = document.createElement("div"); track.className = "stats-activity-track";
      const fill = document.createElement("i"); fill.style.height = Math.round(day.minutes / maxMinutes * 100) + "%";
      track.append(fill);
      const label = document.createElement("span"); label.textContent = day.label;
      const count = document.createElement("small"); count.textContent = day.sessions + " " + (day.sessions === 1 ? "Session" : "Sessions");
      column.append(value, track, label, count); activity.append(column);
    });
  }
  put("#stats-completion-percent", stats.completionPercent + "%");
  const completion = document.querySelector("#stats-completion-bar");
  if (completion) completion.style.width = stats.completionPercent + "%";
  const objectives = document.querySelector("#stats-objective-bar");
  if (objectives) objectives.style.width = stats.objectivePercent + "%";
  const achievements = document.querySelector("#stats-achievement-bar");
  if (achievements) achievements.style.width = stats.achievementPercent + "%";
  const platforms = document.querySelector("#stats-platforms");
  if (!platforms) return;
  platforms.replaceChildren();
  if (!stats.platforms.length) {
    const empty = document.createElement("p"); empty.className = "stats-empty";
    empty.textContent = "Füge Spiele hinzu, damit deine Plattformverteilung hier erscheint.";
    platforms.append(empty); return;
  }
  stats.platforms.forEach(platform => {
    const row = document.createElement("div"); row.className = "stats-platform-row";
    const label = document.createElement("span"); label.textContent = platform.name;
    const count = document.createElement("strong"); count.textContent = String(platform.count);
    const track = document.createElement("div"); track.className = "stats-platform-track";
    const fill = document.createElement("i"); fill.style.width = platform.percent + "%";
    track.append(fill); row.append(label,count,track); platforms.append(row);
  });
}

function renderAchievementsOverview() {
  const games = readGames();
  const totals = games.reduce((sum, game) => {
    const list = Array.isArray(game.achievements) ? game.achievements : [];
    sum.total += list.length;
    sum.unlocked += list.filter(item => item && item.unlocked === true).length;
    sum.score += list.filter(item => item && item.unlocked === true).reduce((n, item) => n + (Number(item.gamerscore) || 0), 0);
    if (list.length) sum.games += 1;
    return sum;
  }, { total: 0, unlocked: 0, score: 0, games: 0 });
  const put = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };
  put('#overview-gamerscore', totals.score.toLocaleString('de-DE') + ' G');
  put('#overview-achievements', totals.unlocked + ' / ' + totals.total);
  put('#overview-achievement-games', String(totals.games));
  const list = document.querySelector('#achievement-game-list');
  if (!list) return;
  list.replaceChildren();
  const withAchievements = games.filter(game => Array.isArray(game.achievements) && game.achievements.length);
  if (!withAchievements.length) {
    const empty = document.createElement('div'); empty.className = 'library-empty';
    const title = document.createElement('strong'); title.textContent = 'Noch keine Erfolge erfasst.';
    const copy = document.createElement('p'); copy.textContent = 'Öffne einen Game Hub und füge dort deine Erfolge hinzu. Deine Werte werden hier automatisch angezeigt.';
    empty.append(title, copy); list.append(empty); return;
  }
  withAchievements.forEach(game => {
    const progress = getAchievementProgress(game.achievements);
    const row = document.createElement('article'); row.className = 'achievement-game-row';
    const identity = document.createElement('div'); identity.className = 'achievement-game-identity';
    const mark = document.createElement('span'); mark.className = 'achievement-game-mark'; mark.textContent = game.name.slice(0, 1).toUpperCase();
    const name = document.createElement('div');
    const heading = document.createElement('strong'); heading.textContent = game.name;
    const meta = document.createElement('small'); meta.textContent = progress.unlocked + ' / ' + progress.total + ' Erfolge · ' + progress.unlockedGamerscore.toLocaleString('de-DE') + ' G';
    name.append(heading, meta); identity.append(mark, name);
    const percent = document.createElement('strong'); percent.className = 'achievement-percent'; percent.textContent = progress.percent + '%';
    const track = document.createElement('div'); track.className = 'achievement-progress-track';
    const fill = document.createElement('span'); fill.style.width = progress.percent + '%'; track.append(fill);
    const open = document.createElement('button'); open.type = 'button'; open.className = 'achievement-open'; open.textContent = 'Game Hub öffnen ↗';
    open.addEventListener('click', () => openGameHub(game.id));
    row.append(identity, percent, track, open); list.append(row);
  });
}

function renderGameCoverPreview(data = "") {
  const preview = document.querySelector("#game-cover-preview");
  if (!preview) return;
  const valid = validateGameCover(data);
  const cover = valid.valid ? valid.value : "";
  preview.style.backgroundImage = cover ? `linear-gradient(0deg,#050809aa,transparent 65%),url("${cover}")` : "";
  preview.classList.toggle("has-image", Boolean(cover));
  const label = preview.querySelector("span");
  if (label) label.hidden = Boolean(cover);
}

function syncFeaturedGameCovers(games = []) {
  const normalize = value => String(value || "").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  document.querySelectorAll("[data-featured-game]").forEach(card => {
    const featuredName = card.dataset.featuredGame || "";
    const featuredCatalog = findCatalogGame(featuredName);
    const match = games.find(game => {
      const gameCatalog = findCatalogGame(game.name);
      return (featuredCatalog && gameCatalog && featuredCatalog.name === gameCatalog.name) ||
        normalize(game.name) === normalize(featuredName);
    });
    const art = card.querySelector(".showcase-art");
    if (!art) return;
    const cover = validateGameCover(match?.coverData);
    const existingBadge = art.querySelector(".showcase-user-cover-badge");
    if (cover.valid && cover.value) {
      art.style.backgroundImage = `linear-gradient(0deg,#050809d9 0%,#05080918 72%),url("${cover.value}")`;
      art.style.backgroundSize = "cover";
      art.style.backgroundPosition = "center";
      art.classList.add("has-user-cover");
      if (!existingBadge) {
        const badge = document.createElement("span");
        badge.className = "showcase-user-cover-badge";
        badge.textContent = "DEIN COVER";
        art.append(badge);
      }
    } else {
      art.style.backgroundImage = "";
      art.style.backgroundSize = "";
      art.style.backgroundPosition = "";
      art.classList.remove("has-user-cover");
      existingBadge?.remove();
    }
  });
}

function renderGames(query = document.querySelector("#library-search")?.value || "") {
  const allGames = readGames();
  syncFeaturedGameCovers(allGames);
  const statusCounts = {
    all: allGames.length,
    active: allGames.filter(game => (game.progress || "Nicht begonnen") === "In Arbeit").length,
    completed: allGames.filter(game => (game.progress || "Nicht begonnen") === "Abgeschlossen").length,
    notStarted: allGames.filter(game => (game.progress || "Nicht begonnen") === "Nicht begonnen").length
  };
  const setCount = (selector, value) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = String(value);
  };
  setCount("#library-total-count", statusCounts.all);
  setCount("#library-active-count", statusCounts.active);
  setCount("#library-completed-count", statusCounts.completed);
  setCount("#library-not-started-count", statusCounts.notStarted);
  document.querySelectorAll("[data-library-status]").forEach(button => {
    const active = button.dataset.libraryStatus === (document.querySelector("#library-status-filter")?.value || "");
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const platformFilter = document.querySelector("#library-platform-filter")?.value || "";
  const statusFilter = document.querySelector("#library-status-filter")?.value || "";
  const sortBy = document.querySelector("#library-sort")?.value || "recent";
  const resetFilters = document.querySelector("#library-reset-filters");
  if (resetFilters) resetFilters.hidden = !(String(query || "").trim() || platformFilter || statusFilter);
  const games = sortGames(searchGames(allGames, query).filter(game =>
    (!platformFilter || game.platform === platformFilter) &&
    (!statusFilter || (game.progress || "Nicht begonnen") === statusFilter)
  ), sortBy);
  const list = document.querySelector("#library-list");
  document.querySelector("#game-count").textContent = games.length === allGames.length
    ? allGames.length + (allGames.length === 1 ? " SPIEL" : " SPIELE")
    : games.length + " von " + allGames.length + " SPIELEN";
  const railTotal = document.querySelector("#rail-game-total");
  if (railTotal) railTotal.textContent = String(allGames.length);
  renderDashboardPreview();
  if (!allGames.length) {
    list.innerHTML = '<div class="library-empty"><span>▣</span><strong>Deine Bibliothek wartet auf dich.</strong><p>Füge dein erstes Spiel hinzu. Deine Einträge bleiben in dieser Demo lokal auf diesem Gerät.</p></div>';
    return;
  }
  if (!games.length) {
    list.innerHTML = '<div class="library-empty"><span>⌕</span><strong>Kein passendes Spiel gefunden.</strong><p>Ändere deinen Suchbegriff, um deine Bibliothek erneut zu durchsuchen.</p></div>';
    return;
  }
  list.replaceChildren();
  games.forEach(game => {
    const card = document.createElement("article");
    const gameKey = String(game.name || "").toLowerCase();
    const artClass = /forza|need for speed|the crew|gran turismo/.test(gameKey) ? "cover-racing" : /minecraft|lego|animal crossing/.test(gameKey) ? "cover-sandbox" : /pokemon|pokémon|mario|zelda/.test(gameKey) ? "cover-anime" : /resident evil|outlast|dead space|silent hill/.test(gameKey) ? "cover-horror" : /red dead|rdr2|far cry/.test(gameKey) ? "cover-western" : /starfield|halo|mass effect/.test(gameKey) ? "cover-scifi" : /elden ring|witcher|assassin|god of war|cyberpunk/.test(gameKey) ? "cover-adventure" : /call of duty|warzone|battlefield|rainbow six|ghost recon/.test(gameKey) ? "cover-ops" : /gta|grand theft auto|mafia|watch dogs/.test(gameKey) ? "cover-city" : "cover-default";
    card.className = "library-game " + artClass;
    const cover = document.createElement("div"); cover.className = "library-cover-art";
    const coverBrand = document.createElement("span"); coverBrand.className = "cover-brand"; coverBrand.textContent = game.platform.toUpperCase();
    const coverTitle = document.createElement("strong"); coverTitle.textContent = game.name;
    const coverTag = document.createElement("small"); coverTag.textContent = "GAMER PLACE · GAME HUB";
    const currentStatus = game.progress || "Nicht begonnen";
    const coverStatus = document.createElement("span");
    coverStatus.className = "cover-status " + (currentStatus === "Abgeschlossen" ? "is-complete" : currentStatus === "In Arbeit" ? "is-active" : "is-pending");
    coverStatus.textContent = currentStatus;
    cover.append(coverBrand, coverTitle, coverTag, coverStatus);
    const safeCover = validateGameCover(game.coverData);
    if (safeCover.valid && safeCover.value) { cover.style.backgroundImage = `linear-gradient(0deg,#050809aa,transparent 65%),url("${safeCover.value}")`; cover.style.backgroundSize = "cover"; cover.style.backgroundPosition = "center"; }
    const platform = document.createElement("span");
    platform.className = "game-platform";
    platform.textContent = game.platform.toUpperCase();
    const title = document.createElement("h3");
    title.textContent = game.name;
    const status = document.createElement("p");
    status.className = "game-card-status";
    status.textContent = game.progress || "Nicht begonnen";
    status.dataset.status = game.progress || "Nicht begonnen";
    const objectives = getObjectiveProgress(Array.isArray(game.objectives) ? game.objectives : []);
    const achievements = getAchievementProgress(Array.isArray(game.achievements) ? game.achievements : []);
    const stats = document.createElement("div");
    stats.className = "game-card-stats";
    if (objectives.total) {
      const objectiveStat = document.createElement("span");
      objectiveStat.textContent = `Ziele ${objectives.completed}/${objectives.total}`;
      stats.append(objectiveStat);
    }
    if (achievements.total) {
      const achievementStat = document.createElement("span");
      achievementStat.textContent = `Erfolge ${achievements.unlocked}/${achievements.total}`;
      stats.append(achievementStat);
      const scoreStat = document.createElement("span");
      scoreStat.textContent = `GS ${achievements.unlockedGamerscore}/${achievements.gamerscore}`;
      stats.append(scoreStat);
    }
    const playtimeMinutes = Number.isFinite(game.playtimeMinutes) && game.playtimeMinutes > 0 ? game.playtimeMinutes : 0;
    if (playtimeMinutes) {
      const playtimeStat = document.createElement("span");
      playtimeStat.className = "game-card-playtime";
      playtimeStat.textContent = "Spielzeit " + formatPlaytime(playtimeMinutes);
      stats.append(playtimeStat);
    }
    const progressTracks = [];
    if (objectives.total) {
      const track = document.createElement("div");
      track.className = "game-card-progress";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", `Spielziele für ${game.name}`);
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "100");
      track.setAttribute("aria-valuenow", String(objectives.percent));
      const fill = document.createElement("span");
      fill.style.width = `${objectives.percent}%`;
      track.append(fill);
      progressTracks.push(track);
    }
    if (achievements.total) {
      const track = document.createElement("div");
      track.className = "game-card-progress achievement-progress";
      track.setAttribute("role", "progressbar");
      track.setAttribute("aria-label", `Erfolgsfortschritt für ${game.name}`);
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", "100");
      track.setAttribute("aria-valuenow", String(achievements.percent));
      const fill = document.createElement("span");
      fill.style.width = `${achievements.percent}%`;
      track.append(fill);
      progressTracks.push(track);
    }
    card.append(cover, platform, title, status, stats, ...progressTracks);
    const open = document.createElement("button");
    open.type = "button";
    open.className = "game-hub-button";
    open.textContent = "Game Hub öffnen ↗";
    open.addEventListener("click", () => openGameHub(game.id));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Aus Bibliothek entfernen";
    remove.setAttribute("aria-label", `${game.name} entfernen`);
    remove.addEventListener("click", () => {
      if (!window.confirm(`„${game.name}“ wirklich aus deiner Bibliothek entfernen? Spielziele, Erfolge und Notizen dieses lokalen Eintrags werden dabei ebenfalls entfernt.`)) return;
      const remaining = removeGameById(readGames(), game.id);
      if (!writeJson("gamer-place-demo-games", remaining)) {
        showAppMessage("Spiel konnte nicht entfernt werden. Bitte prüfe den Gerätespeicher.", "error");
        return;
      }
      recordHistory({ type: "game-removed", title: `Spiel entfernt: ${game.name}`, details: `Plattform: ${game.platform}`, gameId: game.id, dedupeKey: `game-removed:${game.id}:${Date.now()}` });
      renderGames();
      renderHistory();
      showAppMessage("Spiel wurde aus deiner lokalen Bibliothek entfernt.", "success");
    });
    card.append(open, remove);
    list.append(card);
  });
}

let activeGameId = null;

function formatPlaytime(minutes = 0) {
  const total = Number.isFinite(Number(minutes)) && Number(minutes) > 0 ? Math.floor(Number(minutes)) : 0;
  return `${Math.floor(total / 60).toLocaleString("de-DE")} Std. ${total % 60} Min.`;
}

function removeGamePlaySession(eventId) {
  if (!activeGameId || typeof eventId !== "string" || !eventId) return;
  const previousHistory = readHistory();
  const session = previousHistory.find(event => event.id === eventId && event.type === "play-session" && event.gameId === activeGameId);
  if (!session || !Number.isInteger(session.durationMinutes) || session.durationMinutes < 1) return;
  if (!window.confirm(`Spielzeit-Sitzung über ${session.durationMinutes} Minuten wirklich entfernen?`)) return;
  const current = readGames().find(item => item.id === activeGameId);
  if (!current) return;
  const nextMinutes = Math.max(0, (Number(current.playtimeMinutes) || 0) - session.durationMinutes);
  const nextGames = updateGameById(readGames(), activeGameId, { playtimeMinutes: nextMinutes, updatedAt: new Date().toISOString() });
  const nextHistory = previousHistory.filter(event => event.id !== eventId);
  if (!writeJson(historyKey, nextHistory)) {
    showAppMessage("Spielzeit-Sitzung konnte nicht entfernt werden.", "error");
    return;
  }
  if (!writeJson("gamer-place-demo-games", nextGames)) {
    writeJson(historyKey, previousHistory);
    showAppMessage("Spielzeit konnte nicht aktualisiert werden. Die Sitzung bleibt erhalten.", "error");
    return;
  }
  document.querySelector("#game-playtime-total").textContent = formatPlaytime(nextMinutes);
  const hubPlaytime = document.querySelector("#game-hub-playtime");
  if (hubPlaytime) hubPlaytime.textContent = formatPlaytime(nextMinutes);
  renderGamePlaySessions(activeGameId);
  renderGames();
  renderHistory();
  showAppMessage("Spielzeit-Sitzung wurde entfernt.", "success");
}

function toLocalDateTimeInput(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const pad = number => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function updateGamePlaySession(eventId, nextDuration, nextOccurredAt) {
  if (!activeGameId || typeof eventId !== "string" || !eventId) return false;
  if (!Number.isInteger(nextDuration) || nextDuration < 1 || nextDuration > 1440) {
    showAppMessage("Bitte eine Sitzungsdauer zwischen 1 und 1.440 Minuten eingeben.", "error");
    return false;
  }
  if (typeof nextOccurredAt !== "string" || !Number.isFinite(Date.parse(nextOccurredAt))) {
    showAppMessage("Bitte ein gültiges Datum und eine Uhrzeit eingeben.", "error");
    return false;
  }
  const previousHistory = readHistory();
  const session = previousHistory.find(event => event.id === eventId && event.type === "play-session" && event.gameId === activeGameId);
  if (!session || !Number.isInteger(session.durationMinutes) || session.durationMinutes < 1) return false;
  const currentGames = readGames();
  const current = currentGames.find(item => item.id === activeGameId);
  if (!current) return false;
  const nextMinutes = (Number(current.playtimeMinutes) || 0) + nextDuration - session.durationMinutes;
  if (nextMinutes < 0 || nextMinutes > 10000000) {
    showAppMessage("Die korrigierte Spielzeit ist außerhalb des erlaubten Bereichs.", "error");
    return false;
  }
  const timestampUpdate = updateHistoryEventTimestamp(previousHistory, eventId, nextOccurredAt);
  if (!timestampUpdate.updated) {
    showAppMessage("Datum und Uhrzeit der Sitzung konnten nicht übernommen werden.", "error");
    return false;
  }
  const nextHistory = timestampUpdate.events.map(event => event.id === eventId
    ? { ...event, durationMinutes: nextDuration, details: `${nextDuration} Minuten · Gesamt ${formatPlaytime(nextMinutes)}` }
    : event);
  const nextGames = updateGameById(currentGames, activeGameId, { playtimeMinutes: nextMinutes, updatedAt: new Date().toISOString() });
  if (!writeJson(historyKey, nextHistory)) {
    showAppMessage("Sitzungsänderung konnte nicht gespeichert werden.", "error");
    return false;
  }
  if (!writeJson("gamer-place-demo-games", nextGames)) {
    writeJson(historyKey, previousHistory);
    showAppMessage("Gesamtspielzeit konnte nicht aktualisiert werden. Die Sitzung bleibt unverändert.", "error");
    return false;
  }
  const total = document.querySelector("#game-playtime-total");
  if (total) total.textContent = formatPlaytime(nextMinutes);
  const hubPlaytime = document.querySelector("#game-hub-playtime");
  if (hubPlaytime) hubPlaytime.textContent = formatPlaytime(nextMinutes);
  renderGamePlaySessions(activeGameId);
  renderGames();
  renderHistory();
  showAppMessage("Spielzeit-Sitzung wurde korrigiert.", "success");
  return true;
}
function renderGamePlaySessions(gameId) {
  const list = document.querySelector("#game-play-session-list");
  if (!list) return;
  const sessions = getGamePlaySessions(readHistory(), gameId, 50);
  const count = document.querySelector("#game-play-session-count");
  if (count) count.textContent = `${sessions.length} / 50`;
  list.replaceChildren();
  if (!sessions.length) {
    const empty = document.createElement("p");
    empty.className = "stats-empty";
    empty.textContent = "Für dieses Spiel wurden noch keine Sitzungen erfasst.";
    list.append(empty);
    return;
  }
  sessions.forEach(session => {
    const row = document.createElement("div");
    row.className = "game-play-session-row";
    const details = document.createElement("div");
    const date = document.createElement("strong");
    date.textContent = new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.occurredAt));
    const title = document.createElement("small");
    title.textContent = session.title || "Spielzeit-Sitzung";
    details.append(date, title);
    const actions = document.createElement("div");
    actions.className = "game-play-session-actions";
    const duration = document.createElement("b");
    duration.textContent = `${session.durationMinutes} Min.`;
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "achievement-remove-button game-play-session-edit";
    edit.textContent = "Bearbeiten";
    edit.setAttribute("aria-label", `Spielzeit-Sitzung vom ${date.textContent} bearbeiten`);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "achievement-remove-button";
    remove.textContent = "Entfernen";
    remove.setAttribute("aria-label", `Spielzeit-Sitzung vom ${date.textContent} entfernen`);
    remove.addEventListener("click", () => removeGamePlaySession(session.id));
    const editor = document.createElement("div");
    editor.className = "game-play-session-editor";
    editor.hidden = true;
    const input = document.createElement("input");
    input.type = "number"; input.min = "1"; input.max = "1440"; input.step = "1";
    input.inputMode = "numeric"; input.value = String(session.durationMinutes);
    input.setAttribute("aria-label", `Neue Dauer für Sitzung vom ${date.textContent} in Minuten`);
    const dateInput = document.createElement("input");
    dateInput.type = "datetime-local";
    dateInput.value = toLocalDateTimeInput(session.occurredAt);
    dateInput.setAttribute("aria-label", `Neues Datum und neue Uhrzeit für Sitzung vom ${date.textContent}`);
    const save = document.createElement("button");
    save.type = "button"; save.className = "secondary-button"; save.textContent = "Speichern";
    save.addEventListener("click", () => {
      const value = Number(input.value);
      if (!Number.isInteger(value) || value < 1 || value > 1440) {
        showAppMessage("Bitte 1 bis 1.440 Minuten eingeben.", "error");
        input.focus();
        return;
      }
      updateGamePlaySession(session.id, value, dateInput.value);
    });
    const cancel = document.createElement("button");
    cancel.type = "button"; cancel.className = "secondary-button"; cancel.textContent = "Abbrechen";
    cancel.addEventListener("click", () => { editor.hidden = true; edit.focus(); });
    edit.addEventListener("click", () => {
      editor.hidden = false; input.value = String(session.durationMinutes); input.focus(); input.select();
    });
    actions.append(duration, edit, remove);
    editor.append(input, dateInput, save, cancel);
    row.append(details, actions, editor);
    list.append(row);
  });
}

function renderGameHubHero(game) {
  const art = document.querySelector("#game-hub-hero-art");
  const name = document.querySelector("#game-hub-hero-name");
  const platform = document.querySelector("#game-hub-hero-platform");
  const status = document.querySelector("#game-hub-hero-status");
  if (!art || !name || !platform || !status) return;
  const cover = validateGameCover(game.coverData);
  art.style.backgroundImage = cover.valid && cover.value
    ? `linear-gradient(90deg,#080d0cf2 0%,#080d0caa 48%,#080d0c18 100%),linear-gradient(0deg,#080d0c99,transparent 70%),url("${cover.value}")`
    : "";
  art.classList.toggle("has-cover", Boolean(cover.valid && cover.value));
  name.textContent = game.name;
  platform.textContent = String(game.platform || "Andere").toUpperCase();
  status.textContent = game.progress || "Nicht begonnen";
  status.dataset.status = game.progress || "Nicht begonnen";
}

function openGameHub(id) {
  const game = readGames().find(item => item.id === id);
  if (!game) return;
  activeGameId = id;
  renderGameHubHero(game);
  document.querySelector("#game-modal-title").textContent = game.name;
  document.querySelector("#game-modal-platform").textContent = game.platform.toUpperCase();
  document.querySelector("#game-hub-status").textContent = game.progress || "Nicht begonnen";
  document.querySelector("#game-hub-playtime").textContent = formatPlaytime(game.playtimeMinutes || 0);
  app.gameCoverData = validateGameCover(game.coverData).value;
  renderGameCoverPreview(app.gameCoverData);
  document.querySelector("#game-progress").value = game.progress || "Nicht begonnen";
  document.querySelector("#game-playtime-total").textContent = formatPlaytime(game.playtimeMinutes || 0);
  renderGamePlaySessions(id);
  document.querySelector("#game-notes").value = game.notes || "";
  renderObjectives(game);
  renderAchievements(game);
  document.querySelector("#new-objective").value = "";
  document.querySelector("#objective-filter").value = "all";
  document.querySelector("#achievement-filter").value = "all";
  document.querySelector("#new-achievement").value = "";
  document.querySelector("#new-achievement-score").value = "0";
  showAppModal("game-modal", "#game-progress");
}

function renderObjectives(game) {
  const objectives = Array.isArray(game.objectives) ? game.objectives : [];
  const progress = getObjectiveProgress(objectives);
  document.querySelector("#objective-progress-label").textContent = `${progress.completed} / ${progress.total} erledigt`;
  const hubObjectives = document.querySelector("#game-hub-objectives");
  if (hubObjectives) hubObjectives.textContent = `${progress.completed} / ${progress.total}`;
  const objectivePercent = document.querySelector("#game-hub-objective-percent");
  const objectiveBar = document.querySelector("#game-hub-objective-bar");
  if (objectivePercent) objectivePercent.textContent = progress.total ? `${progress.percent}% erledigt` : "Noch keine Ziele";
  if (objectiveBar) { objectiveBar.setAttribute("aria-valuenow", String(progress.percent)); objectiveBar.setAttribute("aria-valuetext", progress.total ? `${progress.completed} von ${progress.total} Spielzielen erledigt` : "Noch keine Spielziele erfasst"); const fill = objectiveBar.querySelector(".game-hub-metric-fill"); if (fill) fill.style.width = `${progress.percent}%`; }
  document.querySelector("#objective-progress-bar").style.width = `${progress.percent}%`;
  const list = document.querySelector("#objective-list");
  list.replaceChildren();
  const objectiveFilter = document.querySelector("#objective-filter")?.value || "all";
  const visibleObjectives = objectives.filter(objective => objectiveFilter === "all" || (objectiveFilter === "open" ? objective.done !== true : objective.done === true));
  visibleObjectives.forEach(objective => {
    const item = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = objective.done === true;
    checkbox.addEventListener("change", () => {
      const currentGame = readGames().find(entry => entry.id === activeGameId);
      const next = toggleObjective(currentGame?.objectives || [], objective.id, checkbox.checked);
      const games = updateGameById(readGames(), activeGameId, { objectives: next, updatedAt: new Date().toISOString() });
      if (!writeJson("gamer-place-demo-games", games)) { checkbox.checked = !checkbox.checked; showAppMessage("Zielstatus konnte nicht gespeichert werden.", "error"); return; }
      if (checkbox.checked && !objective.done) { recordHistory({ type: "objective-completed", title: `Spielziel erledigt: ${objective.text}`, gameId: activeGameId, dedupeKey: `objective:${activeGameId}:${objective.id}` }); awardExperience(25, `objective:${activeGameId}:${objective.id}`); }
      renderObjectives(games.find(entry => entry.id === activeGameId));
      renderGames();
      renderHistory();
    });
    const title = document.createElement("span");
    title.textContent = objective.text;
    if (objective.done) title.className = "is-complete";
    label.append(checkbox, title);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "achievement-remove-button";
    remove.textContent = "Entfernen";
    remove.setAttribute("aria-label", `${objective.text} aus den Spielzielen entfernen`);
    remove.addEventListener("click", () => {
      if (!window.confirm(`„${objective.text}“ wirklich entfernen?`)) return;
      const currentGame = readGames().find(entry => entry.id === activeGameId);
      const next = (currentGame?.objectives || []).filter(entry => entry.id !== objective.id);
      const games = updateGameById(readGames(), activeGameId, { objectives: next, updatedAt: new Date().toISOString() });
      if (!writeJson("gamer-place-demo-games", games)) { showAppMessage("Spielziel konnte nicht entfernt werden.", "error"); return; }
      renderObjectives(games.find(entry => entry.id === activeGameId));
      renderGames();
    });
    item.append(label, remove);
    list.append(item);
  });
  const objectiveEmpty = document.querySelector("#objective-empty");
  objectiveEmpty.hidden = visibleObjectives.length > 0;
  if (!objectives.length) objectiveEmpty.textContent = "Noch keine Ziele angelegt.";
  else if (!visibleObjectives.length) objectiveEmpty.textContent = "Für diesen Filter gibt es keine Spielziele.";
  renderGameHubCompletion(game);
}

function renderAchievements(game) {
  const achievements = Array.isArray(game.achievements) ? game.achievements : [];
  const progress = getAchievementProgress(achievements);
  document.querySelector("#achievement-progress-label").textContent = `${progress.unlocked} / ${progress.total} freigeschaltet`;
  const hubAchievements = document.querySelector("#game-hub-achievements");
  if (hubAchievements) hubAchievements.textContent = `${progress.unlocked} / ${progress.total}`;
  const achievementPercent = document.querySelector("#game-hub-achievement-percent");
  const achievementBar = document.querySelector("#game-hub-achievement-bar");
  if (achievementPercent) achievementPercent.textContent = progress.total ? `${progress.percent}% freigeschaltet` : "Noch keine Erfolge";
  if (achievementBar) { achievementBar.setAttribute("aria-valuenow", String(progress.percent)); achievementBar.setAttribute("aria-valuetext", progress.total ? `${progress.unlocked} von ${progress.total} Erfolgen freigeschaltet` : "Noch keine Erfolge erfasst"); const fill = achievementBar.querySelector(".game-hub-metric-fill"); if (fill) fill.style.width = `${progress.percent}%`; }
  document.querySelector("#achievement-progress-bar").style.width = `${progress.percent}%`;
  document.querySelector("#achievement-score-label").textContent = `${progress.unlockedGamerscore} / ${progress.gamerscore} Gamerscore`;
  const list = document.querySelector("#achievement-list");
  list.replaceChildren();
  const achievementFilter = document.querySelector("#achievement-filter")?.value || "all";
  const visibleAchievements = achievements.filter(achievement => achievementFilter === "all" || (achievementFilter === "locked" ? achievement.unlocked !== true : achievement.unlocked === true));
  visibleAchievements.forEach(achievement => {
    const item = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = achievement.unlocked === true;
    checkbox.addEventListener("change", () => {
      const currentGame = readGames().find(entry => entry.id === activeGameId);
      const next = toggleAchievement(currentGame?.achievements || [], achievement.id, checkbox.checked);
      const games = updateGameById(readGames(), activeGameId, { achievements: next, updatedAt: new Date().toISOString() });
      if (!writeJson("gamer-place-demo-games", games)) { checkbox.checked = !checkbox.checked; showAppMessage("Erfolgsstatus konnte nicht gespeichert werden.", "error"); return; }
      if (checkbox.checked && !achievement.unlocked) { recordHistory({ type: "achievement-unlocked", title: `Erfolg freigeschaltet: ${achievement.name}`, details: `${achievement.gamerscore} Gamerscore · manuell bestätigt`, gameId: activeGameId, dedupeKey: `achievement:${activeGameId}:${achievement.id}` }); awardExperience(100, `achievement:${activeGameId}:${achievement.id}`); }
      renderAchievements(games.find(entry => entry.id === activeGameId));
      renderGames();
    });
    const title = document.createElement("span");
    title.textContent = `${achievement.name} · ${achievement.gamerscore} G`;
    if (achievement.unlocked) title.className = "is-complete";
    label.append(checkbox, title);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "achievement-remove-button";
    remove.textContent = "Entfernen";
    remove.setAttribute("aria-label", `${achievement.name} aus der Erfolgs-Liste entfernen`);
    remove.addEventListener("click", () => {
      if (!window.confirm(`„${achievement.name}“ wirklich entfernen?`)) return;
      const currentGame = readGames().find(entry => entry.id === activeGameId);
      const next = removeAchievementById(currentGame?.achievements || [], achievement.id);
      const games = updateGameById(readGames(), activeGameId, { achievements: next, updatedAt: new Date().toISOString() });
      if (!writeJson("gamer-place-demo-games", games)) { showAppMessage("Erfolg konnte nicht entfernt werden.", "error"); return; }
      renderAchievements(games.find(entry => entry.id === activeGameId));
      renderGames();
    });
    item.append(label, remove);
    list.append(item);
  });
  const achievementEmpty = document.querySelector("#achievement-empty");
  achievementEmpty.hidden = visibleAchievements.length > 0;
  if (!achievements.length) achievementEmpty.textContent = "Noch keine Erfolge eingetragen.";
  else if (!visibleAchievements.length) achievementEmpty.textContent = "Für diesen Filter gibt es keine Erfolge.";
  renderGameHubCompletion(game);
}

function renderGameHubCompletion(game) {
  const objectives = Array.isArray(game.objectives) ? game.objectives : [];
  const achievements = Array.isArray(game.achievements) ? game.achievements : [];
  const total = objectives.length + achievements.length;
  const completed = objectives.filter(item => item && item.done === true).length
    + achievements.filter(item => item && item.unlocked === true).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const value = document.querySelector("#game-hub-completion");
  const progress = document.querySelector("#game-hub-completion-bar");
  if (value) value.textContent = total ? `${percent}%` : "Noch offen";
  if (progress) {
    progress.setAttribute("aria-valuenow", String(percent));
    progress.setAttribute("aria-valuetext", total ? `${percent} Prozent abgeschlossen` : "Noch keine Ziele oder Erfolge erfasst");
    const fill = progress.querySelector(".game-hub-completion-fill");
    if (fill) fill.style.width = `${percent}%`;
  }
}

function closeGameHub() {
  hideAppModal("game-modal");
  activeGameId = null;
  app.gameCoverData = "";
  renderGameCoverPreview("");
}

function addGamePlaytime(minutes) {
  if (!activeGameId) return;
  const input = document.querySelector("#game-playtime-input");
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) { showAppMessage("Bitte eine Spielzeit zwischen 1 und 1.440 Minuten eingeben.", "error"); return; }
  const current = readGames().find(item => item.id === activeGameId);
  const previous = Number.isInteger(current?.playtimeMinutes) && current.playtimeMinutes > 0 ? current.playtimeMinutes : 0;
  const next = previous + minutes;
  if (next > 10000000) { showAppMessage("Die erfasste Gesamtspielzeit ist zu hoch.", "error"); return; }
  const games = updateGameById(readGames(), activeGameId, { playtimeMinutes: next, updatedAt: new Date().toISOString() });
  if (!writeJson("gamer-place-demo-games", games)) { showAppMessage("Spielzeit konnte nicht gespeichert werden.", "error"); return; }
  input.value = "";
  document.querySelector("#game-playtime-total").textContent = formatPlaytime(next);
  const hubPlaytime = document.querySelector("#game-hub-playtime");
  if (hubPlaytime) hubPlaytime.textContent = formatPlaytime(next);
  recordHistory({ type: "play-session", title: `Spielzeit erfasst: ${current?.name || "Spiel"}`, details: `${minutes} Minuten hinzugefügt · Gesamt ${formatPlaytime(next)}`, gameId: activeGameId, durationMinutes: minutes });
  renderGames();
  renderHistory();
  renderGamePlaySessions(activeGameId);
  showAppMessage("Spielzeit wurde gespeichert.", "success");
}

function initGameHub() {
  const jumpButtons = [...document.querySelectorAll("[data-game-hub-target]")];
  const jumpTargets = jumpButtons
    .map(button => document.getElementById(button.dataset.gameHubTarget))
    .filter(Boolean);
  const gameHubModal = document.querySelector("#game-modal .game-modal");
  const intersectionState = new Map();
  const setActiveSection = targetId => {
    jumpButtons.forEach(button => {
      const active = button.dataset.gameHubTarget === targetId;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "location");
      else button.removeAttribute("aria-current");
    });
  };
  if ("IntersectionObserver" in window && gameHubModal && jumpTargets.length) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => intersectionState.set(entry.target.id, entry));
      const visible = [...intersectionState.values()]
        .filter(entry => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio
          || left.boundingClientRect.top - right.boundingClientRect.top)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { root: gameHubModal, rootMargin: "-72px 0px -58% 0px", threshold: [0, 0.15, 0.4, 0.7] });
    jumpTargets.forEach(target => sectionObserver.observe(target));
  }
  jumpButtons.forEach(button => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.gameHubTarget);
      if (!target) return;
      setActiveSection(target.id);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      button.blur();
    });
  });
  document.querySelector("#game-playtime-add").addEventListener("click", () => {
    addGamePlaytime(Number(document.querySelector("#game-playtime-input").value));
  });
  document.querySelectorAll("[data-playtime-minutes]").forEach(button => {
    button.addEventListener("click", () => addGamePlaytime(Number(button.dataset.playtimeMinutes)));
  });
  document.querySelector("#game-cover-upload").addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= 0 || file.size > 350 * 1024) {
      event.target.value = "";
      showAppMessage("Bitte ein JPG-, PNG- oder WebP-Cover bis 350 KB wählen.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateGameCover(String(reader.result || ""));
      if (!result.valid) { showAppMessage(result.message, "error"); event.target.value = ""; return; }
      app.gameCoverData = result.value;
      renderGameCoverPreview(app.gameCoverData);
    };
    reader.onerror = () => showAppMessage("Das Cover konnte nicht gelesen werden.", "error");
    reader.readAsDataURL(file);
  });
  document.querySelector("#game-cover-remove").addEventListener("click", () => {
    app.gameCoverData = "";
    document.querySelector("#game-cover-upload").value = "";
    renderGameCoverPreview("");
  });
  document.querySelector("#close-game-modal").addEventListener("click", closeGameHub);
  document.querySelector("#cancel-game-modal").addEventListener("click", closeGameHub);
  document.querySelector("#game-modal").addEventListener("click", event => {
    if (event.target.id === "game-modal") closeGameHub();
  });
  const addObjectiveFromInput = () => {
    if (!activeGameId) return;
    const input = document.querySelector("#new-objective");
    const game = readGames().find(item => item.id === activeGameId);
    const result = addObjective(game?.objectives || [], input.value);
    if (!result.added) { showAppMessage(result.reason === "duplicate" ? "Dieses Ziel gibt es bereits." : result.reason === "limit" ? "Für dieses Spiel sind maximal 500 Ziele möglich." : "Bitte gib ein Ziel mit maximal 120 Zeichen ein.", "error"); return; }
    const games = updateGameById(readGames(), activeGameId, { objectives: result.objectives, updatedAt: new Date().toISOString() });
    if (!writeJson("gamer-place-demo-games", games)) { showAppMessage("Ziel konnte nicht gespeichert werden.", "error"); return; }
    input.value = "";
    renderObjectives(games.find(item => item.id === activeGameId));
    renderGames();
  };
  document.querySelector("#objective-filter").addEventListener("change", () => { const game = readGames().find(item => item.id === activeGameId); if (game) renderObjectives(game); });
  document.querySelector("#objective-add-button").addEventListener("click", addObjectiveFromInput);
  document.querySelector("#new-objective").addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); addObjectiveFromInput(); }
  });
  const addAchievementFromInput = () => {
    if (!activeGameId) return;
    const input = document.querySelector("#new-achievement");
    const scoreInput = document.querySelector("#new-achievement-score");
    const game = readGames().find(item => item.id === activeGameId);
    const result = addAchievement(game?.achievements || [], input.value, Number(scoreInput.value));
    if (!result.added) { showAppMessage(result.reason === "duplicate" ? "Diesen Erfolg gibt es bereits." : result.reason === "limit" ? "Für dieses Spiel sind maximal 1.000 Erfolge möglich." : "Bitte gib einen Namen und einen Gamerscore zwischen 0 und 1000 ein.", "error"); return; }
    const games = updateGameById(readGames(), activeGameId, { achievements: result.achievements, updatedAt: new Date().toISOString() });
    if (!writeJson("gamer-place-demo-games", games)) { showAppMessage("Erfolg konnte nicht gespeichert werden.", "error"); return; }
    input.value = "";
    scoreInput.value = "0";
    renderAchievements(games.find(item => item.id === activeGameId));
    renderGames();
  };
  document.querySelector("#achievement-filter").addEventListener("change", () => { const game = readGames().find(item => item.id === activeGameId); if (game) renderAchievements(game); });
  document.querySelector("#achievement-add-button").addEventListener("click", addAchievementFromInput);
  document.querySelector("#new-achievement").addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); addAchievementFromInput(); }
  });
  document.querySelector("#game-details-form").addEventListener("submit", event => {
    event.preventDefault();
    if (!activeGameId) return;
    const previousGame = readGames().find(entry => entry.id === activeGameId);
    const newProgress = document.querySelector("#game-progress").value;
    const coverValidation = validateGameCover(app.gameCoverData);
    if (!coverValidation.valid) { showAppMessage(coverValidation.message, "error"); return; }
    const games = updateGameById(readGames(), activeGameId, {
      coverData: coverValidation.value,
      progress: newProgress,
      notes: document.querySelector("#game-notes").value.trim(),
      updatedAt: new Date().toISOString()
    });
    if (!writeJson("gamer-place-demo-games", games)) {
      showAppMessage("Änderungen konnten nicht gespeichert werden. Bitte prüfe den Gerätespeicher.", "error");
      return;
    }
    if (previousGame?.progress !== newProgress) recordHistory({ type: "game-status", title: `Spielstatus geändert: ${previousGame?.name || "Spiel"}`, details: `Neuer Status: ${newProgress}`, gameId: activeGameId });
    closeGameHub();
    renderGames();
    renderHistory();
  });
}

function initGames() {
  let remoteSearchTimer = null;
  let remoteSearchSequence = 0;
  const remoteSearchCache = new Map();
  renderGames();
  document.querySelector("#library-search").addEventListener("input", event => renderGames(event.target.value));
  document.querySelector("#library-platform-filter").addEventListener("change", () => renderGames());
  document.querySelector("#library-status-filter").addEventListener("change", () => renderGames());
  document.querySelectorAll("[data-library-status]").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelector("#library-status-filter").value = button.dataset.libraryStatus || "";
      renderGames();
    });
  });
  document.querySelector("#library-sort").addEventListener("change", () => renderGames());
  document.querySelector("#library-reset-filters").addEventListener("click", () => {
    document.querySelector("#library-search").value = "";
    document.querySelector("#library-platform-filter").value = "";
    document.querySelector("#library-status-filter").value = "";
    renderGames("");
    document.querySelector("#library-search").focus();
  });
  document.querySelector("#add-game-form").addEventListener("submit", event => {
    event.preventDefault();
    const nameInput = document.querySelector("#new-game-name");
    const name = nameInput.value.trim();
    const platform = document.querySelector("#new-game-platform").value;
    const validation = validateGame({ name, platform });
    if (!validation.valid) {
      showAppMessage(validation.message, "error");
      return;
    }
    const currentGames = readGames();
    const candidate = { id: `game-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, ...validation.value, addedAt: new Date().toISOString() };
    const result = addGame(currentGames, candidate);
    if (!result.added) {
      nameInput.setCustomValidity("");
      showAppMessage(result.reason === "limit" ? "Deine Bibliothek hat das Maximum von 2.000 Spielen erreicht." : "Dieses Spiel ist auf dieser Plattform bereits in deiner Bibliothek.", "error");
      return;
    }
    nameInput.setCustomValidity("");
    if (!writeJson("gamer-place-demo-games", result.games)) {
      showAppMessage("Spiel konnte nicht gespeichert werden. Bitte prüfe den Gerätespeicher.", "error");
      return;
    }
    nameInput.value = "";
    recordHistory({ type: "game-added", title: `Spiel hinzugefügt: ${candidate.name}`, details: `Plattform: ${candidate.platform}`, gameId: candidate.id, dedupeKey: `game-added:${candidate.id}` });
    renderGames();
    renderHistory();
    showAppMessage("Spiel wurde deiner lokalen Bibliothek hinzugefügt.", "success");
  });
  document.querySelector("#new-game-name").addEventListener("input", event => {
    const query = event.target.value.trim();
    event.target.setCustomValidity("");
    const matches = searchCatalog(query, 8);
    const datalist = document.querySelector("#game-catalog-options");
    const platform = document.querySelector("#new-game-platform");
    const hint = document.querySelector("#game-catalog-hint");
    const exact = findCatalogGame(query);
    const renderOptions = (remoteGames = []) => {
      if (!datalist) return;
      datalist.replaceChildren();
      mergeExternalCatalogSuggestions(matches, remoteGames, 8).forEach(game => {
        const option = document.createElement("option");
        option.value = game.name;
        option.label = game.source === "igdb"
          ? "Online-Katalog · IGDB"
          : game.platforms.map(item => ({ xbox: "Xbox", playstation: "PlayStation", pc: "PC", nintendo: "Nintendo" }[item] || item)).join(" · ");
        datalist.append(option);
      });
    };
    renderOptions();
    if (exact && exact.platforms.includes(platform.value) === false) platform.value = exact.platforms[0];
    if (!query) {
      if (hint) {
        hint.textContent = "Spiele aus dem Katalog auswählen oder eigene Titel eintragen.";
        hint.dataset.state = "idle";
      }
      window.clearTimeout(remoteSearchTimer);
      remoteSearchSequence += 1;
      return;
    }
    if (hint) {
      if (exact) {
        const labels = { xbox: "Xbox", playstation: "PlayStation", pc: "PC", nintendo: "Nintendo" };
        hint.textContent = `Katalogtreffer: ${exact.name} · ${exact.platforms.map(item => labels[item] || item).join(" / ")}`;
        hint.dataset.state = "match";
      } else if (matches.length) {
        hint.textContent = `${matches.length} passende lokale Katalogtreffer – Online-Suche wird ergänzt.`;
        hint.dataset.state = "results";
      } else {
        hint.textContent = "Lokaler Katalog ohne Treffer – Online-Suche wird geprüft.";
        hint.dataset.state = "loading";
      }
    }
    window.clearTimeout(remoteSearchTimer);
    const requestId = ++remoteSearchSequence;
    if (query.length < 3 || matches.length >= 8) return;
    const cacheKey = query.toLocaleLowerCase();
    remoteSearchTimer = window.setTimeout(async () => {
      if (remoteSearchCache.has(cacheKey)) {
        const cached = remoteSearchCache.get(cacheKey);
        renderOptions(cached);
        if (hint && requestId === remoteSearchSequence && cached.length) {
          hint.textContent = `${cached.length} zusätzliche Online-Treffer gefunden.`;
          hint.dataset.state = "results";
        }
        return;
      }
      try {
        const user = await getAuthenticatedUser();
        if (requestId !== remoteSearchSequence) return;
        if (!user?.id) {
          if (hint && !matches.length) {
            hint.textContent = "Für die erweiterte Online-Suche bitte anmelden. Eigene Spiele kannst du weiterhin manuell eintragen.";
            hint.dataset.state = "manual";
          }
          return;
        }
        const result = await searchAuthenticatedGameCatalog(query);
        if (requestId !== remoteSearchSequence) return;
        if (result.error) {
          if (hint && !matches.length) {
            hint.textContent = "Der Online-Katalog ist momentan nicht verfügbar. Du kannst das Spiel manuell eintragen.";
            hint.dataset.state = "manual";
          }
          return;
        }
        const remoteGames = Array.isArray(result.games) ? result.games : [];
        storeExternalCatalogCache(remoteSearchCache, cacheKey, remoteGames, 50);
        renderOptions(remoteGames);
        if (hint) {
          if (remoteGames.length) {
            hint.textContent = `${remoteGames.length} zusätzliche Online-Treffer gefunden – wähle einen Vorschlag oder trage den Titel manuell ein.`;
            hint.dataset.state = "results";
          } else if (!matches.length) {
            hint.textContent = "Kein Treffer im Online-Katalog. Du kannst den Titel manuell eintragen.";
            hint.dataset.state = "manual";
          }
        }
      } catch {
        if (requestId === remoteSearchSequence && hint && !matches.length) {
          hint.textContent = "Online-Suche derzeit nicht verfügbar. Manuelle Einträge bleiben möglich.";
          hint.dataset.state = "manual";
        }
      }
    }, 450);
  });
}

function showAppMessage(message, type = "info") {
  const region = document.querySelector("#app-message");
  region.textContent = message;
  region.dataset.type = type;
  region.hidden = false;
  window.clearTimeout(app.messageTimer);
  app.messageTimer = window.setTimeout(() => { region.hidden = true; }, 4800);
}

function exportLocalBackup() {
  const keys = ["gamer-place-demo-games", "gamer-place-demo-profile", "gamer-place-demo-history", "gamer-place-demo-feedback", "gamer-place-tutorial-complete", "gamer-place-settings", "gamer-place-smart-sync-batch", "gamer-place-cloud-game-id-map", "gamer-place-scan-map-pins", "gamer-place-rank-state"];
  const data = {};
  keys.forEach(key => {
    const raw = readText(key, null);
    if (raw !== null) {
      try { data[key] = JSON.parse(raw); }
      catch { data[key] = raw; }
    }
  });
  const backup = {
    product: "Gamer Place",
    backupVersion: 1,
    appVersion: app.version,
    createdAt: new Date().toISOString(),
    note: "Lokale Demo-Sicherung. Enthält nur die aufgeführten Gamer Place-Daten dieses Browsers.",
    data
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `gamer-place-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showAppMessage("Lokales Backup erstellt. Bewahre die JSON-Datei sicher auf.", "success");
}

const backupKeys = ["gamer-place-demo-games", "gamer-place-demo-profile", "gamer-place-demo-history", "gamer-place-demo-feedback", "gamer-place-tutorial-complete", "gamer-place-settings", "gamer-place-smart-sync-batch", "gamer-place-cloud-game-id-map", "gamer-place-scan-map-pins", "gamer-place-rank-state"];
async function importLocalBackup(file) {
  if (!file) return;
  if (!isValidBackupFileSize(file.size)) { showAppMessage(`Die Backup-Datei muss größer als 0 und darf höchstens ${Math.round(MAX_BACKUP_FILE_BYTES / (1024 * 1024))} MB sein.`, "error"); return; }
  let backup;
  try {
    const backupText = await file.text();
    if (!isValidBackupText(backupText)) { showAppMessage("Die Backup-Datei enthält keine gültige oder zu große Textdatei.", "error"); return; }
    backup = JSON.parse(backupText);
  }
  catch { showAppMessage("Die Datei konnte nicht als gültiges JSON gelesen werden.", "error"); return; }
  const validation = validateBackup(backup);
  if (!validation.valid) { showAppMessage(validation.message, "error"); return; }
  if (!window.confirm("Backup wirklich wiederherstellen? Deine aktuellen lokalen Gamer-Place-Daten werden ersetzt. Vorher wird ein Sicherheits-Backup heruntergeladen.")) return;
  exportLocalBackup();
  const previous = new Map();
  try {
    backupKeys.forEach(key => previous.set(key, localStorage.getItem(key)));
    backupKeys.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(backup.data, key)) {
        const value = backup.data[key];
        localStorage.setItem(key, key === "gamer-place-tutorial-complete" ? value : JSON.stringify(value));
      } else localStorage.removeItem(key);
    });
  } catch {
    for (const [key, value] of previous) {
      try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* Best-effort rollback if storage is blocked. */ }
    }
    showAppMessage("Wiederherstellung fehlgeschlagen. Die vorherigen Daten wurden soweit möglich zurückgesetzt.", "error");
    return;
  }
  activeScanBatch = normalizeScanBatch(readJson(scanBatchKey, null));
  renderSyncBatch();
  renderProfile(readProfile());
  renderRank();
  renderGames();
  renderHistory();
  renderSupportTickets();
  applySettings(readSettings());
  showAppMessage("Backup wurde wiederhergestellt.", "success");
}

function readFeedback() {
  const reports = readJson("gamer-place-demo-feedback", []);
  return normalizeStoredFeedback(reports);
}

function renderSupportTickets() {
  const list = document.querySelector("#support-ticket-list");
  if (!list) return;
  const reports = readFeedback().slice().sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0, 5);
  list.replaceChildren();
  if (!reports.length) {
    const empty = document.createElement("p");
    empty.className = "support-ticket-empty";
    empty.textContent = "Noch keine Meldungen gespeichert.";
    list.append(empty);
    return;
  }
  reports.forEach(report => {
    const item = document.createElement("article");
    item.className = "support-ticket";
    const heading = document.createElement("div");
    heading.className = "support-ticket-heading";
    const title = document.createElement("strong");
    title.textContent = report.title || "Ohne Titel";
    const status = document.createElement("span");
    status.textContent = report.status || "Lokal gespeichert";
    heading.append(title, status);
    const meta = document.createElement("small");
    const date = report.createdAt ? new Date(report.createdAt).toLocaleString("de-DE") : "Datum unbekannt";
    meta.textContent = [report.type || "Sonstiges", date, report.id ? "ID " + report.id.replace(/^feedback-/, "GP-") : ""].filter(Boolean).join(" · ");
    item.append(heading, meta);
    list.append(item);
  });
}

function closeFeedback() {
  hideAppModal("feedback-modal");
}

function initFeedback() {
  document.querySelector("#open-feedback").addEventListener("click", () => {
    document.querySelector("#feedback-device").textContent = `Version ${app.version} · ${navigator.userAgent}`;
    showAppModal("feedback-modal", "#feedback-title-input");
  });
  document.querySelector("#close-feedback").addEventListener("click", closeFeedback);
  document.querySelector("#cancel-feedback").addEventListener("click", closeFeedback);
  renderSupportTickets();
  document.querySelector("#feedback-modal").addEventListener("click", event => {
    if (event.target.id === "feedback-modal") closeFeedback();
  });
  document.querySelector("#feedback-form").addEventListener("submit", event => {
    event.preventDefault();
    const title = document.querySelector("#feedback-title-input").value.trim();
    const description = document.querySelector("#feedback-description").value.trim();
    if (!title || !description) {
      showAppMessage("Bitte gib einen Titel und eine Beschreibung ein.", "error");
      return;
    }
    const reports = readFeedback();
    reports.push({
      id: `feedback-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: document.querySelector("#feedback-type").value,
      title,
      description,
      appVersion: app.version,
      device: navigator.userAgent,
      createdAt: new Date().toISOString(),
      status: "Lokal gespeichert"
    });
    try {
      if (!writeJson("gamer-place-demo-feedback", reports)) throw new Error("Lokaler Speicher nicht verfügbar");
      document.querySelector("#feedback-form").reset();
      closeFeedback();
      renderSupportTickets();
      showAppMessage("Deine Meldung wurde auf diesem Gerät gespeichert. Noch nicht an einen Server gesendet.", "success");
    } catch {
      showAppMessage("Die Meldung konnte nicht gespeichert werden. Möglicherweise ist der lokale Speicher voll.", "error");
    }
  });
}

function captureRuntimeDiagnostics() {
  const addError = (kind, message, source = "", line = 0, column = 0) => {
    app.runtimeErrors.push({
      kind,
      message: String(message || "Unbekannter Fehler").slice(0, 500),
      source: String(source || "").split("?")[0].slice(-180),
      line: Number(line) || 0,
      column: Number(column) || 0,
      at: new Date().toISOString()
    });
    if (app.runtimeErrors.length > 40) app.runtimeErrors.shift();
  };
  window.addEventListener("error", event => {
    addError("JavaScript", event.message, event.filename, event.lineno, event.colno);
  });
  window.addEventListener("unhandledrejection", event => {
    const reason = event.reason;
    addError("Promise", reason instanceof Error ? reason.message : String(reason || "Unbekannter Promise-Fehler"));
  });
}

function runDiagnosticsChecks() {
  const checks = [];
  const check = (name, passed, detail) => checks.push({ name, status: passed ? "OK" : "PRÜFEN", detail });
  const requiredElements = ["#library-list", "#add-game-form", "#profile-form", "#game-details-form", "#feedback-form", "#diagnostics-summary", "#tutorial-modal"];
  const missing = requiredElements.filter(selector => !document.querySelector(selector));
  check("Kern-Oberfläche", missing.length === 0, missing.length ? `Fehlende Elemente: ${missing.join(", ")}` : "Alle wichtigen Oberflächenelemente vorhanden");
  const probeKey = "__gamer_place_diagnostic_probe__";
  const storageWritable = writeText(probeKey, "ok") && readText(probeKey, "") === "ok";
  check("Lokaler Speicher", storageWritable, storageWritable ? "Lesen und Schreiben möglich" : "Speicherzugriff fehlgeschlagen oder blockiert");
  const gamesRaw = readJson("gamer-place-demo-games", []);
  const gamesValid = Array.isArray(gamesRaw);
  check("Bibliotheksdaten", gamesValid, gamesValid ? "Datenformat lesbar" : "Gespeicherte Spieldaten sind beschädigt oder ungültig");
  const profileRaw = readJson(app.profileKey, null);
  const profileValid = profileRaw === null || Boolean(profileRaw && typeof profileRaw === "object" && typeof profileRaw.name === "string");
  check("Profildaten", profileValid, profileValid ? "Datenformat lesbar" : "Gespeicherte Profildaten sind beschädigt oder ungültig");
  check("JavaScript-Laufzeit", app.runtimeErrors.length === 0, app.runtimeErrors.length ? `${app.runtimeErrors.length} Fehler seit dem Laden erfasst` : "Keine erfassten Laufzeitfehler seit dem Laden");
  check("Netzwerk", navigator.onLine, navigator.onLine ? "Browser meldet eine Online-Verbindung" : "Browser meldet Offline-Status");
  return checks;
}

function collectDiagnostics() {
  const storage = [];
  let storageAvailable = true;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key) continue;
      const value = localStorage.getItem(key) || "";
      storage.push({ key, characters: value.length });
    }
  } catch {
    storageAvailable = false;
  }
  const games = readGames();
  const reports = readFeedback();
  const serviceWorkerSupported = "serviceWorker" in navigator;
  return {
    product: "Gamer Place",
    reportVersion: 1,
    appVersion: app.version,
    createdAt: new Date().toISOString(),
    environment: {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform || "Nicht verfügbar",
      online: navigator.onLine,
      screen: { width: screen.width, height: screen.height, pixelRatio: window.devicePixelRatio || 1 },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    },
    capabilities: {
      localStorage: storageAvailable,
      serviceWorkerSupported,
      serviceWorker: app.offlineSupport || { supported: serviceWorkerSupported, registered: false, status: "Prüfung läuft oder nicht verfügbar" }
    },
    healthChecks: runDiagnosticsChecks(),
    localDemo: {
      gameCount: games.length,
      feedbackReportCount: reports.length,
      storageKeys: storage
    },
    implementedModules: {
      profileDemo: Boolean(readJson(app.profileKey, null)),
      personalGameLibrary: true,
      personalGameHub: true,
      feedbackForm: true,
      realAuthentication: false,
      cloudSync: false,
      xboxSync: false,
      screenshotVideoScanner: false,
      rewardsBackend: false,
      communityBackend: false,
      liveGameMaps: false
    },
    runtimeErrors: [...app.runtimeErrors]
  };
}

function renderDiagnostics() {
  const report = collectDiagnostics();
  const checks = report.healthChecks || [];
  const summary = [
    ["App-Version", report.appVersion],
    ["Verbindung", report.environment.online ? "Online" : "Offline"],
    ["Bildschirm", `${report.environment.screen.width} × ${report.environment.screen.height}`],
    ["Bibliothek", `${report.localDemo.gameCount} Spiele`],
    ["Feedback", `${report.localDemo.feedbackReportCount} lokale Meldungen`],
    ["Erfasste Fehler", String(report.runtimeErrors.length)],
    ["Systemprüfungen", `${checks.filter(item => item.status === "OK").length}/${checks.length} OK`]
  ];
  const grid = document.querySelector("#diagnostics-summary");
  grid.replaceChildren();
  summary.forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "diagnostic-stat";
    const title = document.createElement("span");
    title.textContent = label;
    const data = document.createElement("strong");
    data.textContent = value;
    item.append(title, data);
    grid.append(item);
  });
  const details = document.createElement("div");
  details.className = "diagnostic-check-list";
  checks.forEach(result => {
    const line = document.createElement("div");
    line.className = "diagnostic-check";
    const name = document.createElement("strong");
    name.textContent = result.name;
    const status = document.createElement("span");
    status.textContent = result.status;
    status.dataset.status = result.status;
    const detail = document.createElement("small");
    detail.textContent = result.detail;
    line.append(name, status, detail);
    details.append(line);
  });
  grid.append(details);
}

function closeDiagnostics() {
  hideAppModal("diagnostics-modal");
}

function initDiagnostics() {
  document.querySelector("#open-diagnostics").addEventListener("click", () => {
    renderDiagnostics();
    showAppModal("diagnostics-modal", "#close-diagnostics");
  });
  document.querySelector("#close-diagnostics").addEventListener("click", closeDiagnostics);
  document.querySelector("#refresh-diagnostics").addEventListener("click", renderDiagnostics);
  document.querySelector("#diagnostics-modal").addEventListener("click", event => {
    if (event.target.id === "diagnostics-modal") closeDiagnostics();
  });
  document.querySelector("#export-diagnostics").addEventListener("click", () => {
    const report = collectDiagnostics();
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gamer-place-diagnose-v${app.version}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showAppMessage("Diagnosebericht erstellt. Du kannst die JSON-Datei hier im Chat anhängen.", "success");
  });
}

async function registerOfflineSupport() {
  if (!("serviceWorker" in navigator)) return { supported: false, registered: false };
  if (!/^https?:$/.test(window.location.protocol)) return { supported: true, registered: false, reason: "Service Worker benötigt HTTP oder HTTPS." };
  try {
    const registration = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
    return { supported: true, registered: true, scope: registration.scope };
  } catch (error) {
    app.runtimeErrors.push({ kind: "Service Worker", message: String(error?.message || error).slice(0, 500), source: "sw.js", line: 0, column: 0, at: new Date().toISOString() });
    return { supported: true, registered: false, reason: String(error?.message || error).slice(0, 240) };
  }
}

function finishStartupScreen() {
  const splash = document.querySelector("#app-splash");
  if (!splash) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = reduced ? 180 : 2050;
  window.setTimeout(() => {
    splash.classList.add("is-leaving");
    window.setTimeout(() => {
      splash.remove();
      document.documentElement.dataset.gpSplashFinished = "true";
      document.dispatchEvent(new CustomEvent("gamerplace:splash-finished"));
    }, reduced ? 80 : 650);
  }, delay);
}

const settingsKey = "gamer-place-settings";
const defaultSettings = { theme: "graphite", reducedMotion: false, sounds: false, privateProfile: true };

function readSettings() {
  const saved = readJson(settingsKey, {});
  return normalizeStoredSettings(saved);
}

function applySettings(settings) {
  const safeTheme = ["graphite", "moss", "earth"].includes(settings.theme) ? settings.theme : "graphite";
  document.documentElement.dataset.theme = safeTheme;
  document.documentElement.classList.toggle("user-reduced-motion", settings.reducedMotion === true);
  const theme = document.querySelector("#setting-theme");
  const motion = document.querySelector("#setting-reduced-motion");
  const sounds = document.querySelector("#setting-sounds");
  const privacy = document.querySelector("#setting-private-profile");
  if (theme) theme.value = safeTheme;
  if (motion) motion.checked = settings.reducedMotion === true;
  if (sounds) sounds.checked = settings.sounds === true;
  if (privacy) privacy.checked = settings.privateProfile !== false;
}

async function createLocalCloudPreview() {
  const button = document.querySelector("#settings-cloud-preview");
  const status = document.querySelector("#cloud-preview-status");
  if (!button || !status) return;
  button.disabled = true;
  status.textContent = "Anmeldung wird geprüft …";
  try {
    const user = await getAuthenticatedUser();
    if (!user?.id) {
      status.textContent = "Bitte melde dich zuerst über „Anmelden“ an. Es wurden keine Cloud-IDs angelegt.";
      return;
    }
    const result = prepareLocalCloudPreview({
      userId: user.id,
      profile: readProfile(),
      games: readGames(),
      history: readHistory(),
      rank: readRankState()
    }, globalThis.localStorage);
    if (!result.valid) {
      status.textContent = "Vorschau nicht möglich: " + result.errors.join(" ");
      return;
    }
    const preview = result.preview;
    const counts = [
      `Profil: ${preview.player_profiles.length}`,
      `Games: ${preview.user_games.length}`,
      `Fortschritte: ${preview.game_progress.length}`,
      `Chronik: ${preview.game_history.length}`
    ];
    const warnings = result.warnings.length ? " Hinweise: " + result.warnings.join(" ") : "";
    status.textContent = "Lokale Vorschau erstellt · " + counts.join(" · ") +
      `. Neue Spielzuordnungen: ${result.mapping.added}.` +
      " Nichts wurde hochgeladen oder in Supabase geändert." + warnings;
  } catch {
    status.textContent = "Die lokale Vorschau konnte nicht erstellt werden. Deine Spieldaten wurden nicht hochgeladen.";
  } finally {
    button.disabled = false;
  }
}

function initSettings() {
  const settings = readSettings();
  applySettings(settings);
  const save = patch => {
    const next = { ...readSettings(), ...patch };
    if (!writeJson(settingsKey, next)) {
      showAppMessage("Einstellung konnte nicht gespeichert werden. Prüfe den Gerätespeicher.", "error");
      applySettings(readSettings());
      return;
    }
    applySettings(next);
    const status = document.querySelector("#settings-status");
    if (status) status.textContent = "Einstellungen gespeichert · nur auf diesem Gerät.";
  };
  document.querySelector("#setting-theme").addEventListener("change", event => save({ theme: event.target.value }));
  document.querySelector("#setting-reduced-motion").addEventListener("change", event => save({ reducedMotion: event.target.checked }));
  document.querySelector("#setting-sounds").addEventListener("change", event => save({ sounds: event.target.checked }));
  document.querySelector("#setting-private-profile").addEventListener("change", event => save({ privateProfile: event.target.checked }));
  document.querySelector("#settings-open-profile").addEventListener("click", openProfile);
  document.querySelector("#settings-export-backup").addEventListener("click", exportLocalBackup);
  document.querySelector("#settings-cloud-preview")?.addEventListener("click", createLocalCloudPreview);
  document.querySelector("#settings-import-backup").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    await importLocalBackup(file);
  });
  document.addEventListener("click", event => {
    if (!readSettings().sounds || !event.target.closest("button")) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 620;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, context.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.075);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.08);
      oscillator.onended = () => context.close();
    } catch { /* Audio is optional; the app remains usable without it. */ }
  });
}

const scanBatchKey = "gamer-place-smart-sync-batch";
let activeScanBatch = normalizeScanBatch(readJson(scanBatchKey, null));

function renderSyncBatch() {
  const list = document.querySelector("#sync-file-list");
  const summary = document.querySelector("#sync-summary");
  if (!list || !summary) return;
  const stats = getScanBatchSummary(activeScanBatch);
  summary.textContent = stats.total ? stats.total + " Dateien · " + stats.pending + " offen · " + stats.review + " zu prüfen · " + stats.confirmed + " bestätigt" : "Noch keine Dateien vorgemerkt."; 
  list.replaceChildren();
  activeScanBatch.items.forEach(item => {
    const row = document.createElement("div");
    row.className = "sync-file-row";
    const name = document.createElement("strong");
    name.textContent = item.name;
    const meta = document.createElement("small");
    const statusLabels = { pending: "Wartet auf Analyse", review: "Manuelle Prüfung", confirmed: "Bestätigt" };
    meta.textContent = item.type + " · " + (item.size / 1024 / 1024).toFixed(2) + " MB · " + (statusLabels[item.status] || "Unbekannter Status");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "sync-remove";
    remove.textContent = "Entfernen";
    remove.setAttribute("aria-label", item.name + " aus dem Batch entfernen");
    remove.addEventListener("click", () => saveScanBatch(removeScanItem(activeScanBatch, item.id)));
    row.append(name, meta, remove);
    list.append(row);
  });
}

function saveScanBatch(nextBatch) {
  if (!writeJson(scanBatchKey, nextBatch)) {
    showAppMessage("Smart-Sync-Liste konnte nicht gespeichert werden. Deine bisherige Liste bleibt erhalten.", "error");
    return false;
  }
  activeScanBatch = nextBatch;
  renderSyncBatch();
  return true;
}

function initSmartSync() {
  const picker = document.querySelector("#sync-files");
  const clear = document.querySelector("#sync-clear");
  if (!picker) return;
  picker.addEventListener("change", () => {
    const result = addScanFiles(activeScanBatch, picker.files);
    if (result.added || result.rejected.length) {
      const saved = saveScanBatch(result.batch);
      if (saved && result.rejected.length) showAppMessage(result.added + " hinzugefügt, " + result.rejected.length + " abgewiesen.", result.added ? "success" : "error");
      else if (saved && result.added) showAppMessage(result.added + " Datei(en) für Smart Sync vorgemerkt.", "success");
    }
    picker.value = "";
  });
  clear?.addEventListener("click", () => {
    if (!activeScanBatch.items.length) return;
    if (saveScanBatch(clearScanBatch(activeScanBatch))) showAppMessage("Smart-Sync-Batch geleert.", "success");
  });
  renderSyncBatch();
}

function initAssistant() {
  const panel = document.querySelector("#assistant-panel");
  const launcher = document.querySelector("#assistant-launcher");
  const close = document.querySelector("#assistant-close");
  const form = document.querySelector("#assistant-form");
  const input = document.querySelector("#assistant-input");
  const messages = document.querySelector("#assistant-messages");
  if (!panel || !launcher || !form || !input || !messages) return;
  const setOpen = open => {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    if (open) input.focus();
    else launcher.focus();
  };
  launcher.addEventListener("click", () => setOpen(panel.hidden));
  close?.addEventListener("click", () => setOpen(false));
  const appendMessage = (content, role) => {
    const item = document.createElement("article");
    item.className = `assistant-message ${role === "user" ? "assistant-message-user" : "assistant-message-bot"}`;
    item.textContent = content;
    messages.append(item);
    messages.scrollTop = messages.scrollHeight;
  };
  let sending = false;
  const send = async value => {
    const message = String(value || "").trim();
    if (!message || sending) return;
    appendMessage(message, "user");
    input.value = "";
    const user = await getAuthenticatedUser();
    if (!user) {
      appendMessage("Bitte melde dich zuerst mit deinem Gamer-Place-Konto an. Die echte KI ist nur für angemeldete Nutzer verfügbar.", "bot");
      return;
    }
    const rank = getRankProgress(readRankState());
    const context = buildAssistantContext({ profile: readProfile(), games: readGames(), rank, history: readHistory() });
    sending = true;
    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    appendMessage("Ich denke nach …", "bot");
    const pending = messages.lastElementChild;
    try {
      const result = await askGamingAssistant({ message, context });
      if (pending?.isConnected) pending.remove();
      if (result.error) {
        const messagesByError = {
          ai_not_configured: "Die KI-Verbindung ist noch nicht aktiviert. Der geschützte Server muss zuerst eingerichtet werden.",
          ai_rate_limited: "Die KI ist gerade ausgelastet. Bitte versuche es gleich noch einmal.",
          ai_unavailable: "Die KI ist gerade nicht erreichbar. Bitte versuche es später erneut.",
          unauthorized: "Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an."
        };
        appendMessage(messagesByError[result.error] || "Die Anfrage konnte nicht beantwortet werden. Bitte prüfe die Serververbindung.", "bot");
      } else appendMessage(result.answer, "bot");
    } catch {
      if (pending?.isConnected) pending.remove();
      appendMessage("Die KI-Verbindung konnte nicht hergestellt werden. Bitte prüfe deine Internetverbindung und melde dich erneut an.", "bot");
    } finally {
      sending = false;
      if (submit) submit.disabled = false;
      input.focus();
    }
  };
  form.addEventListener("submit", event => { event.preventDefault(); void send(input.value); });
  document.querySelectorAll("[data-assistant-prompt]").forEach(button => button.addEventListener("click", () => { void send(button.dataset.assistantPrompt); }));
}

function init() {
  finishStartupScreen();
  captureRuntimeDiagnostics();
  document.documentElement.dataset.appVersion = app.version;
  document.querySelector("#app-version").textContent = `v${app.version}`;
  initNavigation();
  initFeaturedDiscoveries();
  initAuthUI();
  initSettings();
  initProfile();
  document.querySelector("#mobile-open-profile")?.addEventListener("click", () => document.querySelector("#open-profile")?.click());
  initRank();
  initAssistant();
  initGames();
  initGameHub();
  initHistory();
  initSmartSync();
  initFeedback();
  document.querySelector("#export-backup")?.addEventListener("click", exportLocalBackup);
  document.querySelector("#support-export-backup")?.addEventListener("click", exportLocalBackup);
  document.querySelector("#support-open-feedback")?.addEventListener("click", () => document.querySelector("#open-feedback")?.click());
  document.querySelector("#support-open-diagnostics")?.addEventListener("click", () => document.querySelector("#open-diagnostics")?.click());
  initDiagnostics();
  registerOfflineSupport().then(result => {
    app.offlineSupport = result;
    if (!result.registered && result.reason) showAppMessage(`Offline-Funktion konnte nicht aktiviert werden: ${result.reason}`, "error");
  });
  ["#start-setup", "#reopen-tutorial", "#bottom-tutorial"].forEach(selector => {
    document.querySelector(selector)?.addEventListener("click", openTutorial);
  });
  document.querySelector("#close-tutorial").addEventListener("click", closeTutorial);
  document.querySelector("#tutorial-skip").addEventListener("click", closeTutorial);
  document.querySelector("#tutorial-next").addEventListener("click", () => {
    if (app.tutorialStep < tutorialSteps.length - 1) {
      app.tutorialStep += 1;
      renderTutorialStep();
    } else closeTutorial();
  });
  document.querySelector("#tutorial-modal").addEventListener("click", event => {
    if (event.target.id === "tutorial-modal") closeTutorial();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !document.querySelector("#tutorial-modal").hidden) closeTutorial();
    if (event.key === "Escape" && !document.querySelector("#profile-modal").hidden) closeProfile();
    if (event.key === "Escape" && !document.querySelector("#game-modal").hidden) closeGameHub();
    if (event.key === "Escape" && !document.querySelector("#feedback-modal").hidden) closeFeedback();
    if (event.key === "Escape" && !document.querySelector("#diagnostics-modal").hidden) closeDiagnostics();

    if (event.key !== "Tab") return;
    const dialog = [...document.querySelectorAll(".modal-backdrop:not([hidden]) [role='dialog']")].at(-1);
    if (!dialog) return;
    const focusable = [...dialog.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")]
      .filter(node => !node.hidden && node.getClientRects().length > 0);
    if (!focusable.length) { event.preventDefault(); dialog.focus(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });
  document.addEventListener("gamerplace:auth-closed", () => { if (!readText(app.tutorialKey, "")) openTutorial(); }, { once: true });
}

init();