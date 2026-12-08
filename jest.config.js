// The tabletop's own tests: tests/*.test.js, under Node or (the ones that ask) a simulated page.
'use strict';

module.exports = {
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['*.js', '!*.config.js'],
  coverageThreshold: { global: { lines: 80, statements: 80, functions: 80, branches: 70 } },
};
