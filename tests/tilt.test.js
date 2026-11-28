/** @jest-environment jsdom */
// kit/tilt.js: the dial that leans the table back, remembered between visits.
'use strict';
const Tilt = require('../tilt.js');

const KEY = 'test.tilt';
function page() {
  document.body.innerHTML = `<div class="table-view">${Tilt.HTML}</div>`;
  const input = document.getElementById('tilt');
  const output = document.getElementById('tilt-out');
  const seen = [];
  const view = { setTilt: (deg) => seen.push(['view', deg]) };
  const set = Tilt.init({ input, output, key: KEY, view, onTilt: (deg) => seen.push(['pieces', deg]) });
  return { input, output, seen, set };
}
beforeEach(() => window.localStorage.clear());

test('it starts flat, and says so everywhere: the slider, the readout, the page and the table', () => {
  const { input, output, seen } = page();
  expect([input.value, output.textContent]).toEqual(['0', '0°']);
  expect(document.documentElement.style.getPropertyValue('--tilt')).toBe('0deg');
  expect(seen).toEqual([
    ['pieces', 0],
    ['view', 0],
  ]);
});

test('moving the slider leans the table and is remembered for the next visit', () => {
  const { input, output, seen } = page();
  input.value = '35';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  expect(output.textContent).toBe('35°');
  expect(document.documentElement.style.getPropertyValue('--tilt')).toBe('35deg');
  expect(seen.slice(-1)).toEqual([['view', 35]]);
  expect(window.localStorage.getItem(KEY)).toBe('35');
  expect(page().input.value).toBe('35');
});

test('a remembered tilt is kept between flat and 60 degrees; a double-click lays the table flat', () => {
  window.localStorage.setItem(KEY, '400');
  const { input, output } = page();
  expect(input.value).toBe('60');
  input.closest('.tilt-control').dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
  expect(output.textContent).toBe('0°');
});

test('dragging or scrolling on the dial never reaches the table under it', () => {
  const { input } = page();
  const heard = [];
  document.querySelector('.table-view').addEventListener('pointerdown', () => heard.push('down'));
  document.querySelector('.table-view').addEventListener('wheel', () => heard.push('wheel'));
  input.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  input.dispatchEvent(new window.Event('wheel', { bubbles: true }));
  expect(heard).toEqual([]);
});

test('with storage blocked the dial still works; it just forgets', () => {
  const store = Object.getOwnPropertyDescriptor(window, 'localStorage');
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('blocked');
    },
  });
  try {
    const { set, output } = page();
    set(20);
    expect(output.textContent).toBe('20°');
  } finally {
    Object.defineProperty(window, 'localStorage', store);
  }
});
