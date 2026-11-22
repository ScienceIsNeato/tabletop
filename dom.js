// Small helpers every game's screen code uses: safe text for HTML, plurals, and the toast line.
(function (root) {
  'use strict';

  const esc = (t) =>
    String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const $ = (q) => document.querySelector(q);

  // A line that shows for a moment at the bottom of the screen.
  let toastTimer;
  function toast(msg, el = $('#toast')) {
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  const api = { esc, plural, $, toast };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) root.KitDom = api;
})(typeof window !== 'undefined' ? window : globalThis);
