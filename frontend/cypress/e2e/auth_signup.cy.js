/* eslint-env cypress */

// frontend/cypress/e2e/auth_signup.cy.js

describe('Clerk Sign Up flow', () => {
  // small helper to make a 3–20 char username (<= 12 chars here)
  const shortUsername = () => `cyu${Date.now().toString().slice(-6)}`;

  it('submits the signup form (username + email) and reaches verify-email step', () => {
    cy.clerkTestSetup();

    const unique = Date.now().toString().slice(-6); // keep it short
    const emailDomain = Cypress.env('CYPRESS_SIGNUP_EMAIL_DOMAIN') || 'example.com';
    const email = `cypress+${unique}@${emailDomain}`;
    const username = shortUsername();

    cy.visit('/signup');
    cy.waitForClerk(); // <-- ensure Clerk is fully initialized

    // Fill the form (IDs match your SignUp.jsx)
    cy.get('#firstName').should('be.visible').type('Test');
    cy.get('#lastName').type('User');
    cy.get('#username').type(username);     // 3–20 chars guaranteed
    cy.get('#email').type(email);
    cy.get('#password').type('BreadnButterTest1');
    cy.get('#confirmPassword').type('BreadnButterTest1');

    // Agree to terms (first checkbox on the page)
    cy.get('input[type="checkbox"]').first().check({ force: true });

    // Button enables only when all fields + terms are valid
    cy.contains('button', 'Create account').should('not.be.disabled').click();

    // Component switches to "Verify your email" step
    cy.contains(/verify your email/i, { timeout: 30000 }).should('be.visible');
    cy.contains(/verification code/i).should('be.visible');
  });

  it('shows username length rule (3–20) when too short or too long', () => {
    cy.clerkTestSetup();

    cy.visit('/signup');
    cy.waitForClerk();

    // Too short (2 chars) → triggers onBlur validation in your SignUp.jsx
    cy.get('#username').type('ab').blur();
    cy.contains(/username must be 3-20 characters/i).should('be.visible');

    // Too long (21 chars)
    cy.get('#username').clear().type('a'.repeat(21)).blur();
    cy.contains(/username must be 3-20 characters/i).should('be.visible');
  });
});
