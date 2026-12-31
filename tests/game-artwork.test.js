import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [app, css, sw, sports, indie] = await Promise.all([
  readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
  readFile(new URL('../styles/app.css', import.meta.url), 'utf8'),
  readFile(new URL('../sw.js', import.meta.url), 'utf8'),
  readFile(new URL('../assets/art-sports.svg', import.meta.url), 'utf8'),
  readFile(new URL('../assets/art-indie.svg', import.meta.url), 'utf8')
]);

test('game categories map to original non-franchise artwork', () => {
  assert.match(app, /ea sports fc\|fifa\|nba 2k[\s\S]*?game-art-sports/);
  assert.match(app, /among us\|fall guys\|rocket league[\s\S]*?game-art-indie/);
  assert.match(css, /\.game-art-sports[\s\S]*?art-sports\.svg/);
  assert.match(css, /\.game-art-indie[\s\S]*?art-indie\.svg/);
});

test('new category artwork files are standalone original SVG illustrations', () => {
  for (const artwork of [sports, indie]) {
    assert.match(artwork, /^<svg\s/);
    assert.match(artwork, /<\/svg>$/);
    assert.doesNotMatch(artwork, /Nintendo|Xbox|PlayStation|Rockstar|EA Sports|Fortnite|Pokémon/i);
  }
});

test('new genre artwork is included in the offline app shell', () => {
  assert.match(sw, /\.\/assets\/art-sports\.svg/);
  assert.match(sw, /\.\/assets\/art-indie\.svg/);
});
