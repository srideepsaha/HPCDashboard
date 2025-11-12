/* eslint-env cypress */

// frontend/cypress/e2e/auth_signin.cy.js

describe('Clerk Sign In flow', () => {
  // Small helper: wait for Clerk network bootstrap (dev_browser -> environment -> client)
  const waitForClerkBootstrap = () => {
    cy.intercept('POST', '**/v1/dev_browser**').as('clerkDevBrowser');
    cy.intercept(/\/v1\/environment(\?.*)?$/).as('clerkEnv');
    cy.intercept(/\/v1\/client(\?.*)?$/).as('clerkClient');

    // Visiting triggers those calls
    cy.wait(['@clerkDevBrowser', '@clerkEnv', '@clerkClient'], { timeout: 20000 });
    cy.waitForClerk(); // your custom promise gate (window.Clerk.loaded)
  };

  it('signs in with email and reaches the dashboard', () => {
    cy.clerkTestSetup();

    const email = Cypress.env('CYPRESS_TEST_USER_EMAIL');
    const password = Cypress.env('CYPRESS_TEST_USER_PASSWORD');
    expect(email, 'CYPRESS_TEST_USER_EMAIL must be set').to.be.a('string');
    expect(password, 'CYPRESS_TEST_USER_PASSWORD must be set').to.be.a('string');

    cy.visit('/signin');
    waitForClerkBootstrap();

    cy.get('#username').should('be.visible').clear().type(email);
    cy.get('#password').should('be.visible').clear().type(password, { log: false });

    // Ensure the button has actually become enabled before clicking
    cy.contains('button', 'Sign in', { timeout: 10000 })
      .should('be.enabled')
      .click();

    cy.location('pathname', { timeout: 30000 }).should('eq', '/dashboard');
    cy.contains(/dashboard|overview|jobs/i).should('be.visible');
  });

  it('signs in with username and reaches the dashboard (if username env is configured)', function () {
    cy.clerkTestSetup();

    const username = Cypress.env('CYPRESS_TEST_USER_USERNAME');
    const password = Cypress.env('CYPRESS_TEST_USER_PASSWORD');

    if (!username) {
      cy.log('CYPRESS_TEST_USER_USERNAME not set; skipping username sign-in test.');
      this.skip();
    }
    expect(password, 'CYPRESS_TEST_USER_PASSWORD must be set').to.be.a('string');

    // Start fresh on the sign-in page each test run
    cy.visit('/signin');
    waitForClerkBootstrap();

    cy.get('#username').should('be.visible').clear().type(username);
    cy.get('#password').should('be.visible').clear().type(password, { log: false });

    // Guard again against the “disabled button” flake
    cy.contains('button', 'Sign in', { timeout: 10000 })
      .should('be.enabled')
      .click();

    cy.location('pathname', { timeout: 30000 }).should('eq', '/dashboard');
    cy.contains(/dashboard|overview|jobs/i).should('be.visible');
  });
});
