import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, app, css, sw] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8')
]);

test('library overview exposes all four real game status groups', () => {
  for (const id of ['library-total-count', 'library-active-count', 'library-completed-count', 'library-not-started-count']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /data-library-status="In Arbeit"/);
  assert.match(html, /data-library-status="Abgeschlossen"/);
  assert.match(html, /data-library-status="Nicht begonnen"/);
});

test('library status shortcuts stay synchronized with the existing status filter', () => {
  assert.match(app, /button\.dataset\.libraryStatus/);
  assert.match(app, /document\.querySelector\("#library-status-filter"\)\.value = button\.dataset\.libraryStatus/);
  assert.match(app, /button\.setAttribute\("aria-pressed", String\(active\)\)/);
});

test('library overview counts are derived from saved games, not placeholder values', () => {
  assert.match(app, /allGames\.filter\(game => \(game\.progress \|\| "Nicht begonnen"\) === "In Arbeit"\)/);
  assert.match(app, /allGames\.filter\(game => \(game\.progress \|\| "Nicht begonnen"\) === "Abgeschlossen"\)/);
  assert.match(app, /allGames\.filter\(game => \(game\.progress \|\| "Nicht begonnen"\) === "Nicht begonnen"\)/);
});

test('library overview remains responsive and highlights the active filter', () => {
  assert.match(css, /\.library-overview\s*\{[^}]*display:\s*grid/s);
  assert.match(css, /\.library-overview-item\.is-active/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(max-width:390px\)/);
});

test('app and offline cache use the same release version', () => {
  const version = app.match(/version:\s*"([0-9.]+)"/)?.[1];
  assert.ok(version, "app must declare a release version");
  assert.ok(sw.includes("gamer-place-shell-v" + version), "offline cache must match the app version");
});
