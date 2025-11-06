// src/App.js
import React from 'react';
import SignUp from './SignUp';
import SignIn from './SignIn';
import DashboardHome from './DashboardHome';
import Profile from './Profile';
import JobDetails from './JobDetails';
import './App.css';

import { useClerk, RedirectToSignIn } from '@clerk/clerk-react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { API_BASE } from './api';

import JobToasts from './components/JobToasts';
import { useJobNotifications } from './hooks/useJobNotifications';

/* ------------------- AuthReady wrapper ------------------- */
// src/App.js (replace your current AuthReady with this)

function AuthReady({ children, revalidateOnTabVisible = true }) {
  // Clerk readiness (sync gate #1)
  const { isLoaded: userLoaded, isSignedIn } = useUser();
  const { getToken, isLoaded: authLoaded } = useAuth();
  const { signOut } = useClerk();

  // Async backend validation state (gate #2)
  const [validated, setValidated] = React.useState(false);
  const [err, setErr] = React.useState(null);
  const [gateKey, setGateKey] = React.useState(0); // force remount after validation

  const readyToStartValidation = userLoaded && authLoaded;

  const validate = React.useCallback(async () => {
    setErr(null);
    setValidated(false);

    // must have Clerk ready first
    if (!readyToStartValidation) return;

    // not signed in → bounce
    if (!isSignedIn) {
      setValidated(false);
      return;
    }

    try {
      // always force a fresh token first
      const token1 = await getToken({ template: "Authentication", skipCache: true });
      if (!token1) throw new Error("No token from Clerk");

      let res = await fetch(`${API_BASE}/whoami`, {
        headers: { Authorization: `Bearer ${token1}` },
      });

      if (res.status === 401 || res.status === 403) {
        // retry once with a second fresh token to avoid race w/ revocation/refresh
        const token2 = await getToken({ template: "Authentication", skipCache: true });
        res = await fetch(`${API_BASE}/whoami`, {
          headers: { Authorization: `Bearer ${token2}` },
        });
      }

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(`/whoami failed: ${res.status}${t ? ` — ${t}` : ""}`);
      }

      // success: open the gate & remount children to ensure effects see a good token
      setValidated(true);
      setGateKey((k) => k + 1);
    } catch (e) {
      setErr(e?.message || "Authentication failed");
      setValidated(false);
    }
  }, [readyToStartValidation, isSignedIn, getToken]);

  // Run once on mount / whenever Clerk readiness changes
  React.useEffect(() => {
    if (readyToStartValidation) validate();
  }, [readyToStartValidation, validate]);

  // Optional: re-validate when returning to the tab to avoid back/forward token blips
  React.useEffect(() => {
    if (!revalidateOnTabVisible) return;

    const onVisible = () => {
      if (document.visibilityState === "visible" && isSignedIn) {
        validate();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [isSignedIn, validate, revalidateOnTabVisible]);

  // ---- Render gates ----
  // 1) If Clerk not ready yet → spinner (children never mount)
  if (!userLoaded || !authLoaded) {
    return <FullScreenSpinner label="Resuming connection…" />;
  }

  // 2) If not signed in → redirect (children never mount)
  if (!isSignedIn) {
    return <RedirectToSignIn signInUrl="/signin" />;
  }

  // 3) Signed in but backend not validated yet → spinner (children never mount)
  if (!validated && !err) {
    return <FullScreenSpinner label="Just a moment…" />;
  }

  // 4) Error state → show recovery with retry & signout (children never mount)
  if (err) {
    return (
      <ErrorScreen
        message={err}
        onRetry={validate}
        onSignOut={async () => {
          try {
            await signOut();
          } finally {
            window.location.href = "/signin";
          }
        }}
      />
    );
  }

  // 5) All good → mount protected subtree with a new key
  return <React.Fragment key={gateKey}>{children}</React.Fragment>;
}

/* ---- Small helpers for UI ---- */

function FullScreenSpinner({ label = "Loading…" }) {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-300">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-t-transparent border-blue-600 dark:border-blue-400 mb-4" />
      <p className="text-sm font-medium animate-pulse">{label}</p>
    </div>
  );
}

function ErrorScreen({ message, onRetry, onSignOut }) {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-50 dark:bg-gray-900 text-red-600 dark:text-red-400">
      <p className="mb-4 text-sm">Authentication error: {message}</p>
      <div className="flex gap-2">
        <button
          onClick={onRetry}
          className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
        >
          Retry
        </button>
        <button
          onClick={onSignOut}
          className="px-4 py-2 rounded-md border border-gray-300 bg-white hover:bg-gray-50 dark:bg-gray-800 dark:border-gray-700"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

/* ------------------- TestAuthButton ------------------- */
function TestAuthButton() {
  const { getToken } = useAuth();
  const [username, setUsername] = React.useState(null);

  const testAuth = async () => {
    try {
      const token = await getToken({ template: 'Authentication', skipCache: true });
      const res = await fetch(`${API_BASE}/whoami`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      console.log('Backend says:', data);
      setUsername(data?.claims?.username || null);
      alert(`Backend says: ${JSON.stringify(data, null, 2)}`);
    } catch (err) {
      console.error('Auth test failed:', err);
      alert('Auth test failed. Check console for details.');
    }
  };

  return (
    <div className="inline-flex flex-col items-center">
      <button
        onClick={testAuth}
        className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md mt-4"
      >
        Test Backend Auth
      </button>
      {username && (
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-200">
          DEBUG: Backend sent username <span className="font-medium">{username}</span>
        </p>
      )}
    </div>
  );
}

/* ------------------- SignedInUsername ------------------- */
function SignedInUsername() {
  const { user } = useUser();
  if (!user) return null;
  const name =
    user.username ||
    user.fullName ||
    (user.primaryEmailAddress && user.primaryEmailAddress.emailAddress) ||
    user.id;

  return (
    <p className="mt-2 text-sm text-gray-700 dark:text-gray-200">
      Signed in as <span className="font-medium">{name}</span>
    </p>
  );
}

/* ------------------- Main App ------------------- */
function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const { signOut } = useClerk();
  const { isLoaded, isSignedIn } = useUser();

  // Always call the hook — conditionally use its data instead
  const jobNotifications = useJobNotifications();
  const events = isLoaded && isSignedIn ? jobNotifications.events : [];
  const dismiss = isLoaded && isSignedIn ? jobNotifications.dismiss : () => {};

  // Ask for native Notification permission once (optional)
  React.useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  if (path === '/signup') return <SignUp />;
  if (path === '/signin') return <SignIn />;

  if (path === '/dashboard')
    return (
      <AuthReady>
        <DashboardHome />
        <JobToasts items={events} onDismiss={dismiss} />
      </AuthReady>
    );

  if (path === '/profile')
    return (
      <AuthReady revalidateOnTabVisible={false}>
        <Profile />
        <JobToasts items={events} onDismiss={dismiss} />
      </AuthReady>
    );

  if (path.startsWith('/job/'))
    return (
      <AuthReady>
        <JobDetails />
        <JobToasts items={events} onDismiss={dismiss} />
      </AuthReady>
    );

  const handleSignIn = () => {
    window.location.href = '/signin';
  };
  const handleSignUp = () => {
    window.location.href = '/signup';
  };
  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      window.location.href = '/signin';
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <section aria-label="Welcome Card" className="w-full max-w-xl animate-fade-in">
        <div className="rounded-2xl border border-gray-200/70 bg-white/80 backdrop-blur shadow-xl p-8 md:p-10 dark:bg-gray-800/70 dark:border-gray-700">
          <header className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight">
              Welcome to the HPC Resource Dashboard
            </h1>
            <p className="mt-3 text-sm sm:text-base text-gray-600 dark:text-gray-300">
              Monitor cluster usage, queue status, and job performance in one place.
            </p>
          </header>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
            {isSignedIn && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-800"
              >
                Sign Out
              </button>
            )}

            <button
              type="button"
              onClick={handleSignUp}
              className="inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={handleSignIn}
              className="inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 dark:bg-gray-900 dark:text-blue-300 dark:hover:bg-gray-700/60"
            >
              Sign In
            </button>
          </div>

          {isSignedIn && (
            <div className="mt-6 text-center">
              <TestAuthButton />
              <SignedInUsername />
            </div>
          )}

          <footer className="mt-8 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tip: You can toggle your OS theme to preview dark mode.
            </p>
          </footer>
        </div>
      </section>

      <JobToasts items={events} onDismiss={dismiss} />
    </main>
  );
}

export default App;
