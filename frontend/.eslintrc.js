// frontend/.eslintrc.js
module.exports = {
  root: true,

  // Don’t lint generated stuff
  ignorePatterns: ['node_modules/', 'build/', 'dist/'],

  // CRA preset handles ESM + JSX + React conventions
  extends: ['react-app', 'react-app/jest'],

  overrides: [
    // Cypress tests & support
    {
      files: ['cypress/**/*.{js,jsx,ts,tsx}'],
      env: { browser: true, mocha: true },
      // No plugin needed; declare globals directly to avoid peer-dep issues
      globals: {
        cy: 'readonly',
        Cypress: 'readonly',
        expect: 'readonly',
      },
    },
    // Cypress config (runs in Node, uses ESM)
    {
      files: ['cypress.config.js'],
      env: { node: true },
      parserOptions: { sourceType: 'module' },
    },
  ],
};
