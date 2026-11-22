// kit/runner.js: the timer that plays the moves nobody at the screen makes.
'use strict';
const Runner = require('../runner.js');

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

// A runner over a queue of moves, recording what it performed.
function setup(moves, extra = {}) {
  const done = [];
  const r = Runner.create(
    Object.assign(
      { next: () => moves[0] || null, perform: (a) => done.push(moves.shift() && a), pace: () => 400 },
      extra,
    ),
  );
  return { r, done };
}

test('plays the queued moves one at a time at the pace asked for', () => {
  const { r, done } = setup(['a', 'b']);
  r.schedule();
  jest.advanceTimersByTime(399);
  expect(done).toEqual([]);
  jest.advanceTimersByTime(1);
  expect(done).toEqual(['a']);
  jest.advanceTimersByTime(400);
  expect(done).toEqual(['a', 'b']);
  jest.advanceTimersByTime(5000);
  expect(done).toEqual(['a', 'b']);
});

test('speed divides the pace, and Max does not wait at all', () => {
  const { r, done } = setup(['a', 'b', 'c']);
  r.setSpeed(4);
  expect(r.speed).toBe(4);
  r.schedule();
  jest.advanceTimersByTime(100);
  expect(done).toEqual(['a']);
  r.setSpeed('0');
  jest.advanceTimersByTime(100);
  expect(done).toEqual(['a', 'b']);
  jest.runOnlyPendingTimers();
  expect(done).toEqual(['a', 'b', 'c']);
});

test('pausing stops what was queued, and playing picks it up again', () => {
  const { r, done } = setup(['a']);
  r.schedule();
  r.setPaused(true);
  expect(r.paused).toBe(true);
  jest.advanceTimersByTime(5000);
  expect(done).toEqual([]);
  r.schedule();
  jest.advanceTimersByTime(5000);
  expect(done).toEqual([]);
  r.setPaused(false);
  jest.advanceTimersByTime(400);
  expect(done).toEqual(['a']);
});

test('nothing moves while the game says it is blocked, and scheduling twice queues once', () => {
  let blocked = true;
  const { r, done } = setup(['a', 'b'], { blocked: () => blocked });
  r.schedule();
  jest.advanceTimersByTime(1000);
  expect(done).toEqual([]);
  blocked = false;
  r.schedule();
  r.schedule();
  jest.advanceTimersByTime(400);
  expect(done).toEqual(['a']);
  r.reset();
  jest.advanceTimersByTime(1000);
  expect(done).toEqual(['a']);
});

test('a move with no pace of its own lingers 600ms', () => {
  const { r, done } = setup(['a'], { pace: undefined });
  r.schedule();
  jest.advanceTimersByTime(599);
  expect(done).toEqual([]);
  jest.advanceTimersByTime(1);
  expect(done).toEqual(['a']);
});

test('the speed menu reads ¼× up to Max', () => {
  expect(Runner.SPEEDS.map(Runner.speedLabel)).toEqual(['0.25×', '0.5×', '1×', '2×', '4×', '8×', 'Max']);
});
