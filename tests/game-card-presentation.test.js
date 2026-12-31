import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [app, css] = await Promise.all([
  readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8')
]);

test('game cards show a status badge on the cover', () => {
  assert.match(app, /className = "cover-status "/);
  assert.match(app, /cover\.append\(coverBrand, coverTitle, coverTag, coverStatus\)/);
  assert.match(css, /\.library-cover-art \.cover-status/);
});

test('game card status styles distinguish all three progress states', () => {
  for (const status of ['In Arbeit', 'Abgeschlossen', 'Nicht begonnen']) {
    assert.ok(app.includes(status));
    assert.ok(css.includes(status));
  }
  assert.match(css, /\.game-card-status\[data-status=/);
});

test('recorded playtime appears in the game card without placeholder values', () => {
  assert.match(app, /Number\.isFinite\(game\.playtimeMinutes\)/);
  assert.match(app, /"Spielzeit " \+ formatPlaytime\(playtimeMinutes\)/);
  assert.match(css, /\.game-card-playtime/);
});
