/* eslint-env cypress */

// frontend/cypress/e2e/auth_signup.cy.js

describe('Sign Up form basic behavior', () => {
  const shortUsername = () => `cyu${Date.now().toString().slice(-6)}`;

  it('fills the form and checks that "Create account" becomes enabled', () => {
    cy.clerkTestSetup();
    cy.visit('/signup');
    cy.waitForClerk();

    const unique = Date.now().toString().slice(-6);
    const emailDomain = Cypress.env('CYPRESS_SIGNUP_EMAIL_DOMAIN') || 'example.com';
    const email = `cypress+${unique}@${emailDomain}`;
    const username = shortUsername();

    // Fill the form (IDs match your SignUp.jsx)
    cy.get('#firstName').type('Test');
    cy.get('#lastName').type('User');
    cy.get('#username').type(username);
    cy.get('#email').type(email);
    cy.get('#password').type('BreadnButterTest1');
    cy.get('#confirmPassword').type('BreadnButterTest1');

    // Assert button becomes enabled once valid
    cy.contains('button', 'Create account')
      .should('be.visible')
      .should('not.be.disabled');
  });
});
