/* eslint-env cypress */

// frontend/cypress.config.js
import { defineConfig } from 'cypress';
import { clerkSetup } from '@clerk/testing/cypress';
import { config as loadEnv } from 'dotenv'

loadEnv({ path: '../.env' })

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:8080', // nginx + frontend
    setupNodeEvents(on, config) {
      // Initialize Clerk Testing Token once before all tests
      return clerkSetup({ config });
    },
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx}',
    supportFile: 'cypress/support/e2e.js',
    video: false,
  },
});