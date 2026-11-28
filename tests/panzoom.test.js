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
