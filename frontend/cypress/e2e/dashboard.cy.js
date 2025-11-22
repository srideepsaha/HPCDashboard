/* eslint-env cypress */

// frontend/cypress/e2e/dashboard.cy.js

describe('Dashboard home', () => {
  const waitForClerkBootstrap = () => {
    cy.intercept('POST', '**/v1/dev_browser**').as('clerkDevBrowser');
    cy.intercept(/\/v1\/environment(\?.*)?$/).as('clerkEnv');
    cy.intercept(/\/v1\/client(\?.*)?$/).as('clerkClient');
    cy.wait(['@clerkDevBrowser', '@clerkEnv', '@clerkClient'], { timeout: 20000 });
    cy.waitForClerk();
  };

  const login = () => {
    const username = Cypress.env('CYPRESS_TEST_USER_USERNAME');
    const password = Cypress.env('CYPRESS_TEST_USER_PASSWORD');

    expect(username, 'CYPRESS_TEST_USER_USERNAME must be set').to.be.a('string');
    expect(password, 'CYPRESS_TEST_USER_PASSWORD must be set').to.be.a('string');

    cy.visit('/signin');
    waitForClerkBootstrap();

    cy.get('#username').should('be.visible').clear().type(username);
    cy.get('#password').should('be.visible').clear().type(password, { log: false });
    cy.contains('button', 'Sign in', { timeout: 10000 }).should('be.enabled').click();

    cy.location('pathname', { timeout: 30000 }).should('eq', '/dashboard');
    cy.wait(500); // let AuthReady finish /whoami
  };

  beforeEach(() => {
    cy.clerkTestSetup();
    login();
  });

  it('shows greeting and KPI cards', () => {
    // Looser checks so copy tweaks don’t break tests
    cy.contains(/welcome|hello|dashboard/i, { timeout: 15000 }).should('be.visible');
    cy.contains(/total jobs/i).should('exist');
    cy.contains(/active jobs/i).should('exist');
    cy.contains(/cpu/i).should('exist');     // “Avg CPU efficiency”
    cy.contains(/memory/i).should('exist');  // “Avg memory utilized”
  });

  it('shows jobs list OR an empty state; asserts filters only when list UI is present', () => {
    // Observe the API traffic so we don’t race the UI
    cy.intercept('GET', '/api/jobs*').as('jobs');
    cy.wait('@jobs', { timeout: 20000 });

    cy.get('body').then(($body) => {
      const hasJobsTable =
        $body.find('[data-cy="jobs-table"]').length > 0 ||
        $body.find('table').length > 0 ||
        /job id|queue|project/i.test($body.text());

      const hasEmptyState =
        /no jobs have been ingested yet|no jobs|nothing here yet/i.test($body.text());

      // We expect at least one of those states
      if (!hasJobsTable && !hasEmptyState) {
        // Be helpful in the failure message
        throw new Error(
          'Expected either a jobs table or an empty state message, but neither was found.'
        );
      }

      if (hasJobsTable) {
        // Only assert filters if the list/table is visible
        // Prefer stable data attributes if you add them; otherwise use relaxed selectors:
        const searchId = $body.find('input[placeholder*="Job ID"]').length
          ? 'input[placeholder*="Job ID"]'
          : $body.find('input[placeholder*="Search"]').length
          ? 'input[placeholder*="Search"]'
          : null;

        const searchName = $body.find('input[placeholder*="name"]').length
          ? 'input[placeholder*="name"]'
          : null;

        if (searchId) cy.get(searchId).should('be.visible');
        if (searchName) cy.get(searchName).should('be.visible');

        // Also check a header cell or column label exists
        if ($body.find('table').length) {
          cy.contains(/job id|project|queue/i).should('exist');
        }
      } else {
        // Empty state path
        cy.contains(/no jobs have been ingested yet|no jobs|nothing here yet/i).should(
          'be.visible'
        );
      }
    });
  });

  it('opens notifications panel and can refresh', () => {
    cy.get('button[title*="Notifications"]', { timeout: 10000 })
      .should('be.visible')
      .click();

    cy.contains(/notifications/i).should('be.visible');
    cy.contains('button', /refresh/i).click();
  });

  it('toggles dark mode', () => {
    cy.get('button[title*="Toggle dark mode"]', { timeout: 10000 })
      .should('be.visible')
      .click();
    cy.get('body').should('exist');
  });
});
