// Loads a game's real page into Jest's simulated browser (jsdom) for the screen-code tests: index.html's
// body, small stand-ins for the few browser features jsdom lacks (animations, dialogs, media queries), then
// every script in the page's own order, through require so their coverage counts.
'use strict';
const fs = require('fs');
const { fileURLToPath, pathToFileURL } = require('url');

// What jsdom doesn't do. Animations finish at once; dialogs just open and close.
function standIns(window) {
  const done = () => ({ finished: Promise.resolve(), cancel() {}, finish() {}, playState: 'finished' });
  window.Element.prototype.animate = done;
  window.Element.prototype.getAnimations = () => [];
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const dialog = window.HTMLDialogElement.prototype;
  dialog.showModal = function () {
    this.open = true;
  };
  // Closing fires 'close', as in a browser, with the button's value as the dialog's returnValue.
  dialog.close = function (value) {
    this.open = false;
    if (value !== undefined) this.returnValue = value;
    this.dispatchEvent(new window.Event('close'));
  };
}

// The files behind the page's <script> tags, in order (read from index.html, so the list can't drift from
// it). Each src is an address relative to the page, as a browser reads it.
function scripts(page, html) {
  return [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => fileURLToPath(new URL(m[1], page)));
}

// A fresh page from a game's index.html (its full path): optionally with a saved game in storage (under
// saveKey) and a query string, then every script loaded.
function loadPage(indexFile, { saveKey = '', save = null, search = '' } = {}) {
  jest.resetModules();
  window.history.replaceState(null, '', `/${search}`);
  window.localStorage.clear();
  if (save) window.localStorage.setItem(saveKey, JSON.stringify(save));
  const html = fs.readFileSync(indexFile, 'utf8');
  document.body.innerHTML = html
    .slice(html.indexOf('<body>') + 6, html.indexOf('</body>'))
    .replace(/<script[\s\S]*?<\/script>/g, '');
  standIns(window);
  for (const file of scripts(pathToFileURL(indexFile), html)) require(file);
}

const $ = (q) => document.querySelector(q);
const click = (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const stored = (key) => JSON.parse(window.localStorage.getItem(key) || 'null');

module.exports = { loadPage, $, click, stored };
