// Seeded dice and shuffles for any game. The state lives inside the game object (s.rng), so undo, saved
// games and replays roll exactly the same numbers again. Runs in the page and under Node.
(function (root) {
  'use strict';

  // mulberry32.
  function rand(s) {
    s.rng = (s.rng + 0x6d2b79f5) >>> 0;
    let t = s.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const randInt = (s, n) => Math.floor(rand(s) * n);
  // A die with this many sides: 1 to sides.
  const roll = (s, sides = 6) => randInt(s, sides) + 1;
  function shuffle(s, arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randInt(s, i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  const api = { rand, randInt, roll, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) root.KitRng = api;
})(typeof window !== 'undefined' ? window : globalThis);
