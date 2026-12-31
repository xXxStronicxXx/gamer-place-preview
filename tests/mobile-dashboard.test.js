import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, css] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8')
]);

test('mobile dashboard keeps overview, statistics and rank visible', () => {
  const mobileRules = [...css.matchAll(/@media\s*\(max-width:\s*760px\)\s*\{([\s\S]*?)\n\}/g)]
    .map(match => match[1]).join('\n');
  assert.match(mobileRules, /\.overview-grid\s*\{[^}]*display\s*:\s*grid\s*!important/s);
  assert.match(mobileRules, /\.gaming-stats-panel\s*\{[^}]*display\s*:\s*block\s*!important/s);
  assert.match(mobileRules, /\.rank-progression\s*\{[^}]*display\s*:\s*block\s*!important/s);
});

test('mobile dashboard sections exist in the page markup', () => {
  for (const id of ['gaming-stats', 'rewards']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /class="overview-grid"/);
});
