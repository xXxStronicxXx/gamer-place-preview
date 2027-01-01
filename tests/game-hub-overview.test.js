import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, app, css, sw] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8')
]);

test('Game Hub shows status, playtime, objective and achievement summaries', () => {
  for (const id of ['game-hub-status', 'game-hub-playtime', 'game-hub-objectives', 'game-hub-achievements']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(app, /#game-hub-status/);
  assert.match(app, /#game-hub-playtime/);
  assert.match(app, /#game-hub-objectives/);
  assert.match(app, /#game-hub-achievements/);
});

test('Game Hub navigation targets all main sections', () => {
  for (const id of ['objectives-panel', 'achievements-panel', 'playtime-panel', 'game-notes']) assert.match(html, new RegExp('data-game-hub-target="' + id + '"'));
  assert.match(app, /scrollIntoView\(\{ behavior: "smooth", block: "start" \}\)/);
});

test('Game Hub quick overview and navigation adapt to mobile screens', () => {
  assert.match(css, /\.game-hub-overview\s*\{[^}]*display:\s*grid/s);
  assert.match(css, /\.game-hub-jump-nav\s*\{[^}]*position:\s*sticky/s);
  assert.match(css, /@media\(max-width:600px\)/);
});

test('Game Hub summary updates when playtime and progress lists change', () => {
  assert.match(app, /hubPlaytime\.textContent = formatPlaytime\(next\)/);
  assert.match(app, /hubObjectives\.textContent/);
  assert.match(app, /hubAchievements\.textContent/);
});

test('app and offline cache use the same release version', () => {
  const version = app.match(/version:\\s*"([0-9.]+)"/)?.[1];
  assert.ok(version, 'app must declare a release version');
  assert.match(sw, new RegExp('gamer-place-shell-v' + version.replace(/\\./g, '\\\\.') ));
});


test('Game Hub combines objectives and achievements into a live completion percentage', () => {
  assert.match(html, /id="game-hub-completion"/);
  assert.match(html, /id="game-hub-completion-bar"/);
  assert.match(html, /role="progressbar"/);
  assert.match(app, /function renderGameHubCompletion\(game\)/);
  assert.match(app, /objectives\.filter\(item => item && item\.done === true\)/);
  assert.match(app, /achievements\.filter\(item => item && item\.unlocked === true\)/);
  assert.match(app, /progress\.setAttribute\("aria-valuenow", String\(percent\)\)/);
  assert.match(html, /id="game-hub-completion-bar"[^>]*role="progressbar"/);
  assert.match(app, /progress\.querySelector\("\.game-hub-completion-fill"\)/);
  assert.match(css, /\.game-hub-completion-track/);
});


test("Game Hub shows separate live progress for objectives and achievements", () => {
  for (const id of ["game-hub-objective-percent", "game-hub-objective-bar", "game-hub-achievement-percent", "game-hub-achievement-bar"]) assert.ok(html.includes('id="' + id + '"'));
  assert.ok(app.includes('objectivePercent.textContent = progress.total'));
  assert.ok(app.includes('achievementPercent.textContent = progress.total'));
  assert.ok(app.includes('objectiveBar.setAttribute("aria-valuenow", String(progress.percent))'));
  assert.ok(app.includes('achievementBar.setAttribute("aria-valuenow", String(progress.percent))'));
  assert.ok(css.includes(".game-hub-metric-track"));
});


test("Game Hub filters objectives and achievements without changing full progress totals", () => {
  for (const id of ["objective-filter", "achievement-filter"]) assert.ok(html.includes(`id="${id}"`));
  assert.ok(app.includes("const visibleObjectives = objectives.filter"));
  assert.ok(app.includes("const visibleAchievements = achievements.filter"));
  assert.ok(app.includes("objectiveFilter === \"open\""));
  assert.ok(app.includes("achievementFilter === \"locked\""));
  assert.ok(app.includes("achievement.unlocked === true"));
  assert.ok(app.includes("Für diesen Filter gibt es keine Spielziele."));
  assert.ok(app.includes("Für diesen Filter gibt es keine Erfolge."));
});


test("Game Hub objectives can be removed with confirmation and saved immediately", () => {
  assert.ok(app.includes("objective.text} aus den Spielzielen entfernen"));
  assert.ok(app.includes("„${objective.text}“ wirklich entfernen?"));
  assert.ok(app.includes("(currentGame?.objectives || []).filter(entry => entry.id !== objective.id)"));
  assert.ok(app.includes("Spielziel konnte nicht entfernt werden."));
  assert.ok(css.includes(".objective-list .achievement-remove-button"));
});


test("Game Hub playtime sessions can be removed and totals are updated", () => {
  assert.ok(app.includes("function removeGamePlaySession(eventId)"));
  assert.ok(app.includes("remove.addEventListener(\"click\", () => removeGamePlaySession(session.id))"));
  assert.ok(app.includes("previousHistory.filter(event => event.id !== eventId)"));
  assert.ok(app.includes("Die Sitzung bleibt erhalten."));
  assert.ok(css.includes(".game-play-session-actions"));
});

test("Game Hub playtime sessions can be edited with validated duration and synchronized totals", () => {
  assert.ok(app.includes("function updateGamePlaySession(eventId, nextDuration, nextOccurredAt)"));
  assert.ok(app.includes("nextDuration < 1 || nextDuration > 1440"));
  assert.ok(app.includes("durationMinutes: nextDuration"));
  assert.ok(app.includes("nextDuration - session.durationMinutes"));
  assert.ok(app.includes("writeJson(historyKey, previousHistory)"));
  assert.ok(app.includes('edit.textContent = "Bearbeiten"'));
  assert.ok(app.includes('save.textContent = "Speichern"'));
  assert.ok(app.includes('cancel.textContent = "Abbrechen"'));
  assert.ok(css.includes(".game-play-session-editor"));
});
