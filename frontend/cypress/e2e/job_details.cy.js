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
    const email = Cypress.env('CYPRESS_TEST_USER_EMAIL');
    const password = Cypress.env('CYPRESS_TEST_USER_PASSWORD');
    expect(email, 'CYPRESS_TEST_USER_EMAIL must be set').to.be.a('string');
    expect(password, 'CYPRESS_TEST_USER_PASSWORD must be set').to.be.a('string');

    cy.visit('/signin');
    waitForClerkBootstrap();

    cy.get('#username').should('be.visible').clear().type(email);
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
          // Try clicking a link if present…
          const link = $tr.find('a[href^="/job/"]').first();
          if (link.length) {
            cy.wrap(link).click();
          } else {
            // …otherwise click the 2nd cell (adjust if your job id/name is another column)
            cy.wrap($tr).find('td').eq(1).click();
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
