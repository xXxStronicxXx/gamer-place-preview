import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, css] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8')
]);

test('mobile dashboard keeps overview, statistics and rank visible', () => {
  const mobilePatch = css.slice(css.lastIndexOf('/* Gamer Place 0.83.4'));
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

test('mobile dashboard applies compact layouts at both phone breakpoints', () => {
  const mobilePatch = css.slice(css.lastIndexOf('/* Gamer Place 0.83.4'));
  assert.match(mobilePatch, /@media\s*\(max-width:\s*760px\)/);
  assert.match(mobilePatch, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(mobilePatch, /\.overview-grid\s+\.rank-card\s*\{\s*grid-column:\s*1\s*\/\s*-1/);
  assert.match(mobilePatch, /@media\s*\(max-width:\s*390px\)/);
  assert.match(mobilePatch, /\.gaming-stat-card\s*\{[^}]*padding:\s*9px\s*!important/s);
});
