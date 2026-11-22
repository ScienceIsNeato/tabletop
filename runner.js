// Plays the moves nobody at the screen makes (bot seats, and the game's own steps) one at a time, at a
// speed people can follow. The game says what the next move is and how long it should linger; the runner
// owns the timer, the pause button and the speed menu.
(function (root) {
  'use strict';

  // Speed multipliers for watching. 0 means as fast as the browser can draw.
  const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 0];
  const speedLabel = (v) => (v === 0 ? 'Max' : `${v}×`);

  // hooks:
  //   next()        the next automatic move, or null when it's a person's turn (or the game is over)
  //   perform(a)    make it and redraw; false if it turned out not to be allowed
  //   pace(a)       how long it lingers at 1× speed, in ms (default 600)
  //   blocked()     true while nothing should move (a dialog is open, the game screen is hidden)
  function create(hooks) {
    const run = { timer: null, paused: false, speed: 1 };

    function reset() {
      clearTimeout(run.timer);
      run.timer = null;
    }

    function step(a) {
      run.timer = null;
      if (run.paused) return;
      hooks.perform(a);
      schedule();
    }

    // Queue the next automatic move, if there is one and nothing is already waiting.
    function schedule() {
      if (run.timer || run.paused || (hooks.blocked && hooks.blocked())) return;
      const a = hooks.next();
      if (!a) return;
      const ms = run.speed ? (hooks.pace ? hooks.pace(a) : 600) / run.speed : 0;
      run.timer = setTimeout(() => step(a), ms);
    }

    return {
      schedule,
      reset,
      setPaused(p) {
        run.paused = !!p;
        if (run.paused) reset();
        else schedule();
      },
      setSpeed(v) {
        run.speed = Number(v);
      },
      get paused() {
        return run.paused;
      },
      get speed() {
        return run.speed;
      },
    };
  }

  const api = { create, SPEEDS, speedLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) root.KitRunner = api;
})(typeof window !== 'undefined' ? window : globalThis);
