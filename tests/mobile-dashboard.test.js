import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, css] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8')
]);

test('mobile dashboard keeps overview, statistics and rank visible', () => {
  const mobilePatch = css.slice(css.lastIndexOf('/* Gamer Place 0.83.3'));
  assert.match(mobilePatch, /\.overview-grid\s*\{[\s\S]*?display\s*:\s*grid\s*!important/);
  assert.match(mobilePatch, /\.gaming-stats-panel\s*\{[\s\S]*?display\s*:\s*block\s*!important/);
  assert.match(mobilePatch, /\.rank-progression\s*\{[\s\S]*?display\s*:\s*block\s*!important/);
});

test('mobile dashboard sections exist in the page markup', () => {
  for (const id of ['gaming-stats', 'rewards']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /class="overview-grid"/);
});
