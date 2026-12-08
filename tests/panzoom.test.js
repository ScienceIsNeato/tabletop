/** @jest-environment jsdom */
// kit/panzoom.js: the window onto the table.
'use strict';
const PZ = require('../panzoom.js');

let small = false;
function table() {
  document.body.innerHTML = '<div id="view"><div id="world"></div></div>';
  window.matchMedia = () => ({ matches: small });
  const view = document.querySelector('#view');
  const world = document.querySelector('#world');
  return { view, world, pz: PZ.panZoom(view, world) };
}
const mouse = (type, x, y, extra = {}) =>
  new window.MouseEvent(
    type,
    Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }, extra),
  );

beforeEach(() => {
  small = false;
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

test('the transform is the pan and zoom, with the tilt first when the table leans', () => {
  const view = { clientWidth: 800, clientHeight: 600 };
  expect(PZ.tableTransform(view, { z: 1, x: 0, y: 0, tilt: 0 }, false)).toBe('');
  expect(PZ.tableTransform(view, { z: 2, x: 10, y: 20, tilt: 0 }, false)).toBe(
    'translate(10px, 20px) scale3d(2, 2, 2)',
  );
  const tilted = PZ.tableTransform(view, { z: 1, x: 0, y: 0, tilt: 30 }, false);
  expect(tilted).toContain('rotateX(30deg)');
  expect(tilted).toContain('translate(400px, 300px)');
  expect(PZ.tableTransform(view, { z: 1, x: 0, y: 0, tilt: 30 }, true)).toBe('');
});

test('zooming keeps the point under the cursor where it is', () => {
  const view = { getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const v = { z: 1, x: 0, y: 0 };
  PZ.zoomToward(view, v, { clientX: 200, clientY: 100, deltaY: -400, ctrlKey: false });
  expect(v.z).toBeGreaterThan(1);
  // The table point that was under the cursor, (200, 100), still is.
  expect(v.x + 200 * v.z).toBeCloseTo(200);
  expect(v.y + 100 * v.z).toBeCloseTo(100);
  PZ.zoomToward(view, v, { clientX: 0, clientY: 0, deltaY: -99999, ctrlKey: true });
  expect(v.z).toBe(4);
});

test('the wheel zooms the table', () => {
  const { view, world, pz } = table();
  view.dispatchEvent(new window.WheelEvent('wheel', { deltaY: -300, clientX: 50, clientY: 50, cancelable: true }));
  expect(pz.view().z).toBeGreaterThan(1);
  expect(world.style.transform).toContain('scale3d(');
  expect(world.style.willChange).toBe('transform');
  jest.advanceTimersByTime(300);
  expect(world.style.willChange).toBe('');
});

test('a drag pans the table and swallows the click it ends in', () => {
  const { view, world, pz } = table();
  let clicks = 0;
  world.addEventListener('click', () => clicks++);
  view.dispatchEvent(mouse('pointerdown', 100, 100));
  window.dispatchEvent(mouse('pointermove', 102, 101));
  expect(pz.view().x).toBe(0);
  window.dispatchEvent(mouse('pointermove', 160, 130));
  expect(view.classList.contains('panning')).toBe(true);
  expect(pz.view()).toMatchObject({ x: 60, y: 30 });
  window.dispatchEvent(mouse('pointerup', 160, 130));
  expect(view.classList.contains('panning')).toBe(false);
  world.dispatchEvent(mouse('click', 160, 130));
  expect(clicks).toBe(0);
  // A plain click afterwards goes through, and moving without a button down pans nothing.
  world.dispatchEvent(mouse('click', 160, 130));
  expect(clicks).toBe(1);
  window.dispatchEvent(mouse('pointermove', 500, 500));
  expect(pz.view()).toMatchObject({ x: 60, y: 30 });
});

test('Fit puts a table bigger than the window back in view, centred', () => {
  const { view, world, pz } = table();
  Object.defineProperty(view, 'clientWidth', { value: 1000 });
  Object.defineProperty(view, 'clientHeight', { value: 500 });
  Object.defineProperty(world, 'scrollWidth', { value: 2000 });
  Object.defineProperty(world, 'scrollHeight', { value: 500 });
  pz.reset();
  expect(pz.view()).toMatchObject({ z: 0.5, x: 0, y: 125 });
  expect(world.style.transform).toBe('translate(0px, 125px) scale3d(0.5, 0.5, 0.5)');
});

test('the table leans back, and straightens with the window', () => {
  const { world, pz } = table();
  pz.setTilt(25);
  expect(world.style.transform).toContain('rotateX(25deg)');
  window.dispatchEvent(new window.Event('resize'));
  expect(world.style.transform).toContain('rotateX(25deg)');
  pz.setTilt(0);
  expect(world.style.transform).toBe('');
});

test('on a phone-sized screen the page scrolls as usual', () => {
  small = true;
  const { view, pz } = table();
  view.dispatchEvent(new window.WheelEvent('wheel', { deltaY: -300, cancelable: true }));
  view.dispatchEvent(mouse('pointerdown', 10, 10));
  window.dispatchEvent(mouse('pointermove', 90, 90));
  pz.reset();
  expect(pz.view()).toMatchObject({ z: 1, x: 0, y: 0 });
});

test('focus brings one piece up close, in the middle of the window, and does nothing for a piece with no size', () => {
  document.body.innerHTML = '<div id="v"><div id="w"><div id="piece"></div><div id="none"></div></div></div>';
  const [view, world, piece] = ['v', 'w', 'piece'].map((id) => document.getElementById(id));
  Object.defineProperties(view, { clientWidth: { value: 1000 }, clientHeight: { value: 500 } });
  view.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 500 });
  // A piece 200 x 100 lying at (300, 400) on the table.
  piece.getBoundingClientRect = () => ({ left: 300, top: 400, width: 200, height: 100 });
  const pz = PZ.panZoom(view, world);
  pz.focus(piece, 0.8);
  // It fills 0.8 of the window (four times its size), centred: (500 - 400 * 4, 250 - 450 * 4).
  expect(pz.view()).toMatchObject({ z: 4, x: -1100, y: -1550 });
  const before = pz.view();
  pz.focus(document.getElementById('none'));
  pz.focus(null);
  expect(pz.view()).toEqual(before);
});

// A game that takes touch: one finger drags the table and two pinch it, a phone's included.
function touchTable() {
  document.body.innerHTML = '<div id="view"><div id="world"><div class="dial"></div></div></div>';
  window.matchMedia = () => ({ matches: small });
  const view = document.querySelector('#view');
  const world = document.querySelector('#world');
  view.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400 });
  return { view, world, pz: PZ.panZoom(view, world, { touch: true }) };
}
const finger = (type, id, x, y) => {
  const e = mouse(type, x, y);
  Object.defineProperties(e, { pointerId: { value: id }, pointerType: { value: 'touch' } });
  return e;
};

test('with touch, a finger drags the table on a phone-sized screen too', () => {
  small = true;
  const { view, pz } = touchTable();
  view.dispatchEvent(finger('pointerdown', 1, 10, 10));
  window.dispatchEvent(finger('pointermove', 1, 60, 40));
  window.dispatchEvent(finger('pointerup', 1, 60, 40));
  expect(pz.view()).toMatchObject({ z: 1, x: 50, y: 30 });
});

test('two fingers pinch: the table zooms by how far they spread, the point between them staying put', () => {
  small = true;
  const { view, pz } = touchTable();
  view.dispatchEvent(finger('pointerdown', 1, 100, 200));
  view.dispatchEvent(finger('pointerdown', 2, 300, 200));
  // Twice as far apart, about the same middle (200, 200): twice the size, that point where it was.
  window.dispatchEvent(finger('pointermove', 1, 0, 200));
  window.dispatchEvent(finger('pointermove', 2, 400, 200));
  expect(pz.view()).toMatchObject({ z: 2, x: -200, y: -200 });
  // One finger lifts: the other carries on dragging, from where it is.
  window.dispatchEvent(finger('pointerup', 2, 400, 200));
  window.dispatchEvent(finger('pointermove', 1, 10, 210));
  expect(pz.view()).toMatchObject({ z: 2, x: -190, y: -190 });
  window.dispatchEvent(finger('pointerup', 1, 10, 210));
  // A tap after all that still lands: the swallowed click is only the one a drag ends in.
  let tapped = false;
  view.addEventListener('click', () => (tapped = true));
  view.dispatchEvent(finger('pointerdown', 3, 50, 50));
  window.dispatchEvent(finger('pointerup', 3, 50, 50));
  view.dispatchEvent(mouse('click', 50, 50));
  expect(tapped).toBe(true);
});

test("a game's own phone test decides what's a phone, and a phone's table opens on its home piece", () => {
  document.body.innerHTML = '<div id="v"><div id="w"><div class="dial"></div></div></div>';
  const [view, world] = ['v', 'w'].map((id) => document.getElementById(id));
  window.matchMedia = () => ({ matches: false }); // wider than the kit's 900px...
  Object.defineProperties(view, { clientWidth: { value: 400 }, clientHeight: { value: 400 } });
  view.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 400 });
  // ...but the game says phone: the board, 100 x 100 at (50, 50), fills the window.
  world.querySelector('.dial').getBoundingClientRect = () => ({ left: 50, top: 50, width: 100, height: 100 });
  const pz = PZ.panZoom(view, world, { touch: true, home: '.dial', phone: () => true });
  pz.reset();
  expect(pz.view()).toMatchObject({ z: 4, x: -200, y: -200 });
});
