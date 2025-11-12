/* eslint-env cypress */

// frontend/cypress/e2e/landing.cy.js

describe('Landing page', () => {
  it('shows welcome content and auth buttons', () => {
    cy.visit('/');

    cy.contains(/welcome to the hpc resource dashboard/i).should('be.visible');
    cy.contains('button', 'Sign Up').should('be.visible');
    cy.contains('button', 'Sign In').should('be.visible');
  });

  it('navigates to Sign In', () => {
    cy.visit('/');
    cy.contains('button', 'Sign In').click();

    cy.url().should('include', '/signin');
    cy.contains(/welcome back/i).should('be.visible');
  });

  it('navigates to Sign Up', () => {
    cy.visit('/');
    cy.contains('button', 'Sign Up').click();

    cy.url().should('include', '/signup');
    cy.contains(/create your account/i).should('be.visible');
  });
});
