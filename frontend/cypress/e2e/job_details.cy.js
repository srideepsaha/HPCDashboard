/* eslint-env cypress */

// frontend/cypress/e2e/job_details.cy.js

describe('Job details page', () => {
  const waitForClerkBootstrap = () => {
    cy.intercept('POST', '**/v1/dev_browser**').as('clerkDevBrowser');
    cy.intercept(/\/v1\/environment(\?.*)?$/).as('clerkEnv');
    cy.intercept(/\/v1\/client(\?.*)?$/).as('clerkClient');
    cy.wait(['@clerkDevBrowser', '@clerkEnv', '@clerkClient'], { timeout: 20000 });
    cy.waitForClerk();
  };

  const signInViaUI = () => {
    const username = Cypress.env('CYPRESS_TEST_USER_USERNAME');
    const password = Cypress.env('CYPRESS_TEST_USER_PASSWORD');
    expect(username, 'CYPRESS_TEST_USER_USERNAME must be set').to.be.a('string');
    expect(password, 'CYPRESS_TEST_USER_PASSWORD must be set').to.be.a('string');

    cy.visit('/signin');
    waitForClerkBootstrap();

    cy.get('#username').should('be.visible').clear().type(username);
    cy.get('#password').should('be.visible').clear().type(password, { log: false });
    cy.contains('button', 'Sign in', { timeout: 10000 }).should('be.enabled').click();

    // AuthReady -> /api/whoami -> redirect
    cy.location('pathname', { timeout: 30000 }).should('eq', '/dashboard');
    cy.wait(500); // allow dashboard fetches to settle
  };

  beforeEach(() => {
    cy.clerkTestSetup();

    // Intercept jobs list so we can wait/branch based on items
    cy.intercept('GET', '**/api/jobs*').as('getJobs');
    cy.intercept('GET', '**/api/jobs/kpis').as('getKpis');

    signInViaUI();

    // Wait for the first page of jobs and KPIs to render
    cy.wait(['@getKpis', '@getJobs'], { timeout: 20000 });
  });

  it('navigates from dashboard to job details when at least one job exists', () => {
    // Check the latest response to /api/jobs and branch
    cy.get('@getJobs').then((interception) => {
      const body = interception?.response?.body;
      const count = body?.items?.length || 0;

      if (!count) {
        cy.log('No jobs found in /api/jobs; skipping job-details navigation test.');
        return;
      }

      // Ensure table rows are present in the DOM
      cy.get('table tbody tr', { timeout: 10000 })
        .should('have.length.greaterThan', 0)
        .first()
        .then(($tr) => {
          // Try link in the row first
          const $link = $tr.find('a[href^="/job/"]').first();

          if ($link.length) {
            const href = $link.attr('href');
            // Re-query via Cypress so we don't use a stale element
            cy.get(`a[href="${href}"]`).first().click();
          } else {
            // Fallback: click the 2nd cell
            const $cell = $tr.find('td').eq(1);
            const text = $cell.text().trim();

            if (text) {
              // Re-query this cell by its text
              cy.contains('table tbody tr td', text).first().click();
            } else {
              // Absolute fallback: click the cell we already found
              cy.wrap($cell).click();
            }
          }
        });

      cy.location('pathname', { timeout: 15000 }).should('match', /\/job\/.+/);

      // Assertions from your JobDetails.jsx
      cy.contains(/job details/i, { timeout: 10000 }).should('be.visible');
      cy.contains(/performance metrics/i).should('be.visible');
      cy.contains(/overall averages/i).should('be.visible');
      cy.contains(/uploaded data/i).should('be.visible');

      // Back to dashboard
      cy.contains('button', /back to dashboard/i).click();
      cy.location('pathname', { timeout: 10000 }).should('eq', '/dashboard');
    });
  });
});
