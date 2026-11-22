/** @jest-environment jsdom */
// kit/store.js: the autosave and the undo steps.
'use strict';
const Store = require('../store.js');

beforeEach(() => window.localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('a saved game comes back as it was, and can be cleared', () => {
  const saves = Store.saves('test.save');
  expect(saves.load()).toBeNull();
  saves.save({ round: 3, hand: ['a'] });
  expect(saves.load()).toEqual({ round: 3, hand: ['a'] });
  saves.clear();
  expect(saves.load()).toBeNull();
});

test('an old save goes through the game’s upgrade, which may drop it', () => {
  window.localStorage.setItem('test.save', JSON.stringify({ v: 1 }));
  expect(Store.saves('test.save', (s) => Object.assign(s, { v: 2 })).load()).toEqual({ v: 2 });
  expect(Store.saves('test.save', () => null).load()).toBeNull();
});

test('a save that is not JSON, or storage that is blocked, never breaks the game', () => {
  window.localStorage.setItem('test.save', '{nope');
  const saves = Store.saves('test.save');
  expect(saves.load()).toBeNull();
  const blocked = () => {
    throw new Error('blocked');
  };
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
  expect(() => saves.save({ a: 1 })).not.toThrow();
  expect(() => saves.clear()).not.toThrow();
});

test('undo gives back each earlier game, newest first', () => {
  const h = Store.history();
  const game = { n: 1 };
  h.push(game);
  game.n = 2;
  h.push(game);
  game.n = 3;
  expect(h.length).toBe(2);
  expect(h.pop()).toEqual({ n: 2 });
  expect(h.pop()).toEqual({ n: 1 });
  expect(h.pop()).toBeNull();
});

test('a snapshot can be dropped, old ones fall off the end, and clear forgets them all', () => {
  const h = Store.history(2);
  h.push({ n: 1 });
  h.push({ n: 2 });
  h.push({ n: 3 });
  expect(h.length).toBe(2);
  h.drop();
  expect(h.pop()).toEqual({ n: 2 });
  h.push({ n: 9 });
  h.clear();
  expect(h.length).toBe(0);
});
