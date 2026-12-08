// ESLint's recommended rules; formatting is Prettier's job. Every script is a plain IIFE that runs in the page
// (and, for the dice, the runner and the store, under Node too); the tests and the page loader run in Jest.
'use strict';
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/', 'coverage/'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ['tests/**/*.js', 'testing/*.js'],
    languageOptions: { globals: { ...globals.jest } },
  },
];
