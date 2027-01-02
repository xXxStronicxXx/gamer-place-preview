import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, app, css, sw] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8')
]);

test('Game Hub jump navigation observes sections inside its scrollable dialog', () => {
  assert.match(app, /new IntersectionObserver\(entries =>/);
  assert.match(app, /root: gameHubModal/);
  assert.match(app, /const intersectionState = new Map\(\)/);
  assert.match(app, /\[\.\.\.intersectionState\.values\(\)\]/);
  assert.match(app, /sectionObserver\.observe\(target\)/);
  assert.match(app, /button\.setAttribute\("aria-current", "location"\)/);
});

test('Game Hub active navigation state is visible and accessible', () => {
  assert.match(css, /\.game-hub-jump-nav button\.is-active/);
  assert.match(css, /button\[aria-current="location"\]/);
  assert.match(html, /aria-label="Game-Hub-Bereiche"/);
});

test('Game Hub section buttons retain smooth scrolling and active state updates', () => {
  assert.match(app, /target\.scrollIntoView\(\{ behavior: "smooth", block: "start" \}\)/);
  assert.match(app, /button\.classList\.toggle\("is-active", active\)/);
  assert.match(app, /setActiveSection\(target\.id\)/);
});

test('app and offline cache use the same release version', () => {
  const version = app.match(/version:\s*"([0-9.]+)"/)?.[1];
  assert.ok(version, "app must declare a release version");
  assert.ok(sw.includes("gamer-place-shell-v" + version), "offline cache must match the app version");
});
