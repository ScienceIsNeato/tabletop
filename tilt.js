// The tilt dial: a slider pinned to the corner of the table's view that leans the whole table back, as if
// seen from further round. It is this screen's view only, remembered between visits.
(function (root) {
  'use strict';

  // The dial's markup, for a page to put inside its .table-view (kit/tabletop.css draws it).
  const HTML =
    '<label class="tilt-control" title="Tilt the table back (double-click to lay it flat)">' +
    '<svg viewBox="0 0 24 16" aria-hidden="true"><path class="tilt-eye" d="M2 13 L22 13" />' +
    '<path class="tilt-top" d="M6 13 L18 13" /></svg><span>Tilt</span>' +
    '<input type="range" id="tilt" min="0" max="60" step="1" value="0" aria-label="Tilt the table back" />' +
    '<output id="tilt-out">0°</output></label>';

  // input: the slider; output: where the angle is written; key: where it is remembered; view: the table's
  // pan-and-zoom (kit/panzoom.js), which does the leaning; onTilt: anything else that should know the angle
  // (pieces that stand up to face the player, say). Returns a function that sets the tilt.
  function init({ input, output, key, view, onTilt = () => {} }) {
    const doc = input.ownerDocument;
    const set = (deg) => {
      input.value = deg;
      output.textContent = `${deg}°`;
      doc.documentElement.style.setProperty('--tilt', `${deg}deg`);
      onTilt(deg);
      view.setTilt(deg);
      try {
        root.localStorage.setItem(key, String(deg));
      } catch {
        /* storage blocked: the tilt just isn't remembered */
      }
    };
    let saved = 0;
    try {
      saved = Number(root.localStorage.getItem(key)) || 0;
    } catch {
      /* storage blocked */
    }
    set(Math.min(60, Math.max(0, saved)));
    input.addEventListener('input', () => set(Number(input.value)));
    const control = input.closest('.tilt-control') || input;
    control.addEventListener('dblclick', () => set(0));
    // Dragging the slider (or scrolling over it) mustn't pan or zoom the table underneath.
    ['pointerdown', 'wheel'].forEach((t) => control.addEventListener(t, (e) => e.stopPropagation()));
    return set;
  }

  const api = { init, HTML };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) root.KitTilt = api;
})(typeof window !== 'undefined' ? window : globalThis);
