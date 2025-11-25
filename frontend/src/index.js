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
  throw new Error('Missing REACT_APP_CLERK_PUBLISHABLE_KEY');
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ClerkProvider
      publishableKey={pk}
      signInUrl="/signin"
      signUpUrl="/signup"
      // Always send users to dashboard after auth
      forceRedirectUrl="/dashboard"
      // If fallback is preferred, use this:
      // fallbackRedirectUrl="/dashboard"
    >
      <App />
    </ClerkProvider>
  </React.StrictMode>
);

reportWebVitals();
