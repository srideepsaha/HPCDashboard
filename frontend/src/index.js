// src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { ClerkProvider } from '@clerk/clerk-react';

const pk = process.env.REACT_APP_CLERK_PUBLISHABLE_KEY;
if (!pk) {
  // Fail early in dev if the key is missing
  // (CRA injects it at build time via Docker build args)
  // You can remove this check if you prefer silent failure.
  // eslint-disable-next-line no-throw-literal
  throw new Error('Missing REACT_APP_CLERK_PUBLISHABLE_KEY');
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ClerkProvider
      publishableKey={pk}
      // Use new redirect props (afterSignIn/afterSignUp are deprecated)
      signInUrl="/signin"
      signUpUrl="/signup"
      // Always send users to dashboard after auth
      forceRedirectUrl="/dashboard"
      // If you prefer fallback (only when no redirect_url present), use:
      // fallbackRedirectUrl="/dashboard"
    >
      <App />
    </ClerkProvider>
  </React.StrictMode>
);

reportWebVitals();
