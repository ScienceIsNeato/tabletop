// Autosave and undo for a game whose whole state is one plain object. The game is kept in the browser's
// storage under the key each game names, and undo keeps snapshots taken before each action, so any action
// (dice included, since the dice's state is in the game) can be taken back.
(function (root) {
  'use strict';

  // key: e.g. 'pdoom.save.v1'. upgrade (optional) brings an older save up to date, or returns null to drop it.
  function saves(key, upgrade = (s) => s) {
    return {
      save(state) {
        try {
          localStorage.setItem(key, JSON.stringify(state));
        } catch {
          /* storage blocked: the game still works, it just won't resume */
        }
      },
      load() {
        try {
          const raw = localStorage.getItem(key);
          return raw ? upgrade(JSON.parse(raw)) : null;
        } catch {
          return null;
        }
      },
      clear() {
        try {
          localStorage.removeItem(key);
        } catch {
          /* nothing to clear */
        }
      },
    };
  }

  // Undo steps, oldest dropped first once there are more than `limit`.
  function history(limit = 200) {
    let snaps = [];
    return {
      // Call before changing the game.
      push(state) {
        snaps.push(JSON.stringify(state));
        if (snaps.length > limit) snaps.shift();
      },
      // The game as it was before the last action, or null.
      pop: () => (snaps.length ? JSON.parse(snaps.pop()) : null),
      // Forget the snapshot just taken (the action it was for turned out not to be allowed).
      drop: () => void snaps.pop(),
      clear: () => void (snaps = []),
      get length() {
        return snaps.length;
      },
    };
  }

  const api = { saves, history };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) root.KitStore = api;
})(typeof window !== 'undefined' ? window : globalThis);
