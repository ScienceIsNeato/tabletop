// kit/rng.js: dice whose state lives in the game, so the same game rolls the same numbers again.
'use strict';
const Rng = require('../rng.js');

test('the same seed gives the same numbers, and the state moves on', () => {
  const a = { rng: 42 };
  const b = { rng: 42 };
  const first = [Rng.rand(a), Rng.rand(a), Rng.rand(a)];
  expect([Rng.rand(b), Rng.rand(b), Rng.rand(b)]).toEqual(first);
  expect(new Set(first).size).toBe(3);
  expect(a.rng).not.toBe(42);
  first.forEach((v) => expect(v >= 0 && v < 1).toBe(true));
});

test('a restored state replays the same rolls', () => {
  const s = { rng: 7 };
  Rng.roll(s);
  const saved = JSON.parse(JSON.stringify(s));
  const next = [Rng.roll(s), Rng.roll(s), Rng.roll(s), Rng.roll(s)];
  expect([Rng.roll(saved), Rng.roll(saved), Rng.roll(saved), Rng.roll(saved)]).toEqual(next);
});

test('a die lands on every face and never off it', () => {
  const s = { rng: 1 };
  const seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(Rng.roll(s));
  expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  expect(Rng.roll(s, 1)).toBe(1);
  expect(Rng.randInt(s, 1)).toBe(0);
});

test('a shuffle keeps every card and changes the order', () => {
  const s = { rng: 3 };
  const cards = Array.from({ length: 30 }, (_, i) => i);
  const out = Rng.shuffle(s, cards.slice());
  expect(out.slice().sort((x, y) => x - y)).toEqual(cards);
  expect(out).not.toEqual(cards);
});
