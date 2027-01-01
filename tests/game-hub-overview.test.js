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
  const version = app.match(/version:\s*"([0-9.]+)"/)?.[1];
  assert.ok(version, "app must declare a release version");
  assert.ok(sw.includes("gamer-place-shell-v" + version), "offline cache must match the app version");
});
