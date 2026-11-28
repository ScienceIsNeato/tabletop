// The window onto a virtual tabletop. Scroll (or pinch) over the table to zoom toward the cursor; drag
// anywhere to pan. A drag that actually moved swallows the click it would otherwise end in, so panning
// never moves a piece by accident. On a phone-sized screen the page scrolls normally and the browser's own
// pinch-zoom applies instead.
(function (root) {
  'use strict';

  // The table's transform: the tilt leans it back about the middle of the view, seen from 2.2 window-heights
  // away; then the pan and zoom. One transform, so the browser draws a zoomed, tilted table at its zoomed
  // size. (No tilt on a phone-sized screen.)
  function tableTransform(view, v, small) {
    const parts = [];
    if (v.tilt && !small) {
      const cx = view.clientWidth / 2;
      const cy = view.clientHeight / 2;
      parts.push(
        `translate(${cx}px, ${cy}px) perspective(${innerHeight * 2.2}px) rotateX(${v.tilt}deg) translate(${-cx}px, ${-cy}px)`,
      );
    }
    // scale3d, not scale: a table's edges stand in depth, and a 2D scale would leave them full thickness.
    if (v.z !== 1 || v.x || v.y) parts.push(`translate(${v.x}px, ${v.y}px) scale3d(${v.z}, ${v.z}, ${v.z})`);
    return parts.join(' ');
  }
  // Zooms by a wheel step toward the pointer, so what's under it stays under it.
  function zoomToward(view, v, e) {
    const r = view.getBoundingClientRect();
    const mx = e.clientX - r.left;
    const my = e.clientY - r.top;
    // Trackpad pinches arrive as ctrl+wheel with small deltas, so they get a stronger response.
    const z = Math.min(4, Math.max(Math.min(0.5, v.z), v.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
    v.x = mx - ((mx - v.x) * z) / v.z;
    v.y = my - ((my - v.y) * z) / v.z;
    v.z = z;
  }

  // Sets the pan and zoom so that a piece (r: where it is on screen now, with the table flat) fills this
  // share of the window, in the middle. False, changing nothing, for a piece with no size.
  function closeUp(view, v, r, fill) {
    if (!r.width || !r.height) return false;
    const at = view.getBoundingClientRect();
    const x = (r.left - at.left - v.x) / v.z;
    const y = (r.top - at.top - v.y) / v.z;
    const [w, h] = [r.width / v.z, r.height / v.z];
    v.z = Math.min(4, fill * Math.min(view.clientWidth / w, view.clientHeight / h));
    v.x = (view.clientWidth - w * v.z) / 2 - x * v.z;
    v.y = (view.clientHeight - h * v.z) / 2 - y * v.z;
    return true;
  }

  // view: the fixed window; world: the table inside it, which gets the transform. apart: a selector for
  // what lies under the pieces (the table's own slab, bigger than any layout on it), left out when the view
  // is fitted to what is on the table.
  function panZoom(view, world, { apart = null } = {}) {
    const v = { z: 1, x: 0, y: 0, tilt: 0 };
    const small = () => matchMedia('(max-width: 900px)').matches;
    const apply = () => (world.style.transform = tableTransform(view, v, small()));
    // The tilt leans about the middle of the view, which moves when the window does.
    addEventListener('resize', () => v.tilt && apply());
    // Fast while it moves, sharp once it settles: while a zoom, pan or tilt is under way the browser is told
    // the table is moving and only scales its last drawing; a moment after the last step it draws it once,
    // sharp, at the new size.
    const SETTLE_MS = 250;
    let settle = null;
    const moving = () => {
      world.style.willChange = 'transform';
      clearTimeout(settle);
      settle = setTimeout(() => (world.style.willChange = ''), SETTLE_MS);
    };
    view.addEventListener(
      'wheel',
      (e) => {
        if (small()) return;
        e.preventDefault();
        zoomToward(view, v, e);
        moving();
        apply();
      },
      { passive: false },
    );
    let drag = null;
    let dragged = false;
    view.addEventListener('pointerdown', (e) => {
      if (small() || (e.button !== 0 && e.button !== 1)) return;
      drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y };
      dragged = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      view.classList.add('panning');
      v.x = drag.vx + dx;
      v.y = drag.vy + dy;
      moving();
      apply();
    });
    window.addEventListener('pointerup', () => {
      drag = null;
      view.classList.remove('panning');
    });
    view.addEventListener(
      'click',
      (e) => {
        if (!dragged) return;
        dragged = false;
        e.stopPropagation();
        e.preventDefault();
      },
      true,
    );
    return {
      // Back to the whole table: one bigger than the window shrinks to fit; anything smaller shows at full
      // size, laid out by the stylesheet.
      reset() {
        world.style.transform = '';
        const vw = view.clientWidth;
        const vh = view.clientHeight;
        const under = apart ? [...world.querySelectorAll(apart)] : [];
        under.forEach((el) => (el.hidden = true));
        const ww = world.scrollWidth;
        const wh = world.scrollHeight;
        under.forEach((el) => (el.hidden = false));
        v.z = small() || !ww || !wh ? 1 : Math.min(1, vw / ww, vh / wh);
        v.x = v.z < 1 ? (vw - ww * v.z) / 2 : 0;
        v.y = v.z < 1 ? (vh - wh * v.z) / 2 : 0;
        apply();
      },
      // Brings one piece on the table up close: it fills this share of the window, in the middle. (Measured
      // with the table laid flat for a moment, so the lean doesn't skew where the piece is.)
      focus(el, fill = 0.9) {
        if (small() || !el) return;
        world.style.transform = tableTransform(view, { ...v, tilt: 0 }, false);
        if (closeUp(view, v, el.getBoundingClientRect(), fill)) moving();
        apply();
      },
      // Leans the table back by this many degrees (0 lays it flat).
      setTilt(deg) {
        v.tilt = deg;
        moving();
        apply();
      },
      view: () => ({ ...v }),
    };
  }

  const api = { panZoom, tableTransform, zoomToward };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.document) root.KitPanZoom = api;
})(typeof window !== 'undefined' ? window : globalThis);
