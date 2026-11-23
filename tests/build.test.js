// tools/build.js: each game is copied out with the kit inside it, so the folder stands alone.
'use strict';
const fs = require('fs');
const path = require('path');
const { build, dist } = require('../../tools/build.js');

test('a built game has its page, its scripts and its own copy of the kit', () => {
  expect(build()).toContain('pdoom');
  const game = path.join(dist, 'pdoom');
  const html = fs.readFileSync(path.join(game, 'index.html'), 'utf8');
  expect(html).not.toContain('../../kit/');
  // Every script and stylesheet the page asks for is there.
  const asked = [...html.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))/g)].map((m) => m[1]);
  expect(asked.length).toBeGreaterThan(10);
  asked.forEach((file) => expect(fs.existsSync(path.join(game, file))).toBe(true));
  expect(fs.existsSync(path.join(game, 'tests'))).toBe(false);
  // Its finished pictures come along; the art studio's raw renders and the list they came from don't.
  expect(fs.existsSync(path.join(game, 'art', 'africa.webp'))).toBe(true);
  expect(fs.readdirSync(path.join(game, 'art')).every((f) => f.endsWith('.webp'))).toBe(true);
});
