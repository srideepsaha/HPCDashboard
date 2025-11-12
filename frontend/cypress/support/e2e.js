/* eslint-env cypress */

// frontend/cypress/support/e2e.js

import './commands';

beforeEach(() => {
  cy.clearCookies();
  cy.clearLocalStorage();
});

// frontend/cypress/support/e2e.js

// already importing commands in this file? keep that import at top
// import './commands';

Cypress.on('uncaught:exception', (err) => {
  // Ignore SSE/network aborts or React teardown timing
  if (/BodyStreamBuffer was aborted|network.*aborted|cancelled/i.test(err.message)) {
    return false;
  }
  return true;
});

Cypress.on('window:unhandledrejection', (event) => {
  const msg = String(event?.reason?.message || event?.reason || '');
  if (/BodyStreamBuffer was aborted|network.*aborted|cancelled/i.test(msg)) {
    return false;
  }
  return true;
});
