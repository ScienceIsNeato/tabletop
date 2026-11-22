/** @jest-environment jsdom */
// kit/dom.js: safe text, plurals and the toast line.
'use strict';
const D = require('../dom.js');

test('text is made safe for HTML', () => {
  expect(D.esc('<b a="1">Tom & Jerry</b>')).toBe('&lt;b a=&quot;1&quot;&gt;Tom &amp; Jerry&lt;/b&gt;');
  expect(D.esc(7)).toBe('7');
});

test('plurals', () => {
  expect(D.plural(1, 'card')).toBe('1 card');
  expect(D.plural(0, 'card')).toBe('0 cards');
  expect(D.plural(3, 'Data Center')).toBe('3 Data Centers');
});

test('a toast shows its line for a moment', () => {
  jest.useFakeTimers();
  document.body.innerHTML = '<div id="toast"></div>';
  D.toast('Not now.');
  expect(D.$('#toast').textContent).toBe('Not now.');
  expect(D.$('#toast').classList.contains('show')).toBe(true);
  jest.advanceTimersByTime(2600);
  expect(D.$('#toast').classList.contains('show')).toBe(false);
  jest.useRealTimers();
});

test('a page without a toast line just says nothing', () => {
  document.body.innerHTML = '';
  expect(() => D.toast('Hello')).not.toThrow();
});
