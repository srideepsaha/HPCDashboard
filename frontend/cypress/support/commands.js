/* eslint-env cypress */

// frontend/cypress/support/commands.js
import { setupClerkTestingToken } from '@clerk/testing/cypress';

// Global helper so each test can call cy.clerkTestSetup()
Cypress.Commands.add('clerkTestSetup', () => {
  setupClerkTestingToken();
});

// Wait until ClerkJS has fully initialized on the page
Cypress.Commands.add('waitForClerk', () => {
  // 1) Wait for window.Clerk to exist
  cy.window({ timeout: 20000 }).should('have.property', 'Clerk');

  // 2) Wait for its .loaded promise to resolve
  cy.window().then((win) => {
    const loaded = win.Clerk && win.Clerk.loaded;
    if (loaded && typeof loaded.then === 'function') {
      return cy.wrap(loaded, { timeout: 20000 });
    }
  });
});