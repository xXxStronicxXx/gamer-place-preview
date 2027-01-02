import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, app, css, sw] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8')
]);

test('Game Hub contains a dedicated visual hero with name, platform and status', () => {
  for (const id of ['game-hub-hero-art', 'game-hub-hero-name', 'game-hub-hero-platform', 'game-hub-hero-status']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /class="game-hub-hero"/);
});

test('opening a game renders its validated cover and current details in the hero', () => {
  assert.match(app, /function renderGameHubHero\(game\)/);
  assert.match(app, /validateGameCover\(game\.coverData\)/);
  assert.match(app, /renderGameHubHero\(game\)/);
  assert.match(app, /status\.dataset\.status = game\.progress \|\| "Nicht begonnen"/);
});

test('Game Hub hero has responsive cinematic styling and state-aware status', () => {
  assert.match(css, /\.game-hub-hero\s*\{/);
  assert.match(css, /\.game-hub-hero-status\[data-status="Abgeschlossen"\]/);
  assert.match(css, /@media\(max-width:600px\)/);
});

test('app and offline cache use the same release version', () => {
  const version = app.match(/version:\s*"([0-9.]+)"/)?.[1];
  assert.ok(version, "app must declare a release version");
  assert.ok(sw.includes("gamer-place-shell-v" + version), "offline cache must match the app version");
});
