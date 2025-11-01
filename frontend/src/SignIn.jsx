import React from 'react';
import { useSignIn, useClerk, useAuth } from '@clerk/clerk-react';
// keep if/when you call your backend after auth
// import { postSignin } from './authApi';

function validateUsername(value) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value);
}

export default function SignIn() {
  const { isLoaded, signIn } = useSignIn();
  const { setActive } = useClerk();
  const { isSignedIn, getToken } = useAuth(); // ⬅️ added getToken

  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [remember, setRemember] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverMessage, setServerMessage] = React.useState(null);

  // If already signed in, skip the page
  React.useEffect(() => {
    if (isSignedIn) window.location.href = '/dashboard';
  }, [isSignedIn]);

  // Helpful debug: shows which PK was baked into this build (CRA builds at compile time)
  React.useEffect(() => {
    // eslint-disable-next-line no-console
    console.log('Clerk publishable key:', process.env.REACT_APP_CLERK_PUBLISHABLE_KEY);
  }, []);

  const validate = () => {
    const newErrors = {};
    if (!username.trim()) newErrors.username = 'Username is required';
    else if (!validateUsername(username))
      newErrors.username = 'Username must be 3-20 characters, letters, numbers, and underscores only';
    if (!password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerMessage(null);
    if (!validate()) return;

    if (!isLoaded) {
      setServerMessage({ type: 'error', text: 'Auth not ready yet, try again.' });
      return;
    }

    setSubmitting(true);
    try {
      // Real sign-in via Clerk (username + password)
      const result = await signIn.create({
        identifier: username, // requires username sign-in enabled in Clerk dashboard
        password,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });

        // NEW: get a Clerk session JWT and send it to backend
        try {
          const token = await getToken({ template: "Authentication", skipCache: true }); // or getToken({ template: 'fastapi' }) if you use a JWT template
          if (token) {
            await fetch('/api/auth-test', {
              method: 'GET',
              headers: { Authorization: `Bearer ${token}` },
              credentials: 'omit',
            });
          }
        } catch (e) {
          // non-fatal: backend ping is optional
          // eslint-disable-next-line no-console
          console.warn('Auth-test call failed:', e);
        }

        // OPTIONAL example: inform your backend after auth
        // const token = await getToken(); // from useAuth()
        // await postSignin(token);

        window.location.href = '/dashboard';
        return;
      }

      setServerMessage({ type: 'error', text: 'Additional verification required. Complete next steps.' });
    } catch (err) {
      const details =
        (err?.errors && err.errors.map((e) => e.message).join(' | ')) ||
        err?.message ||
        'Invalid username or password';
      setServerMessage({ type: 'error', text: details });
    } finally {
      setSubmitting(false);
    }
  };

  const disabled = submitting || !username || !password;

  return (
    <main className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <section className="w-full max-w-md animate-fade-in">
        <div className="rounded-2xl border border-gray-200/70 bg-white/90 backdrop-blur shadow-xl p-6 sm:p-8 dark:bg-gray-800/80 dark:border-gray-700">
          <header className="mb-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-semibold">Welcome back</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              Track HPC usage and job performance in real time.
            </p>
          </header>

          {serverMessage && (
            <div
              className={
                'mb-4 text-sm rounded-md p-3 ' +
                (serverMessage.type === 'error'
                  ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200'
                  : 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-200')
              }
            >
              {serverMessage.text}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="username" className="block text-sm font-medium">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                className={`mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${
                  errors.username ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'
                }`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium">
                Password
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`w-full rounded-lg border px-3 py-2 pr-24 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${
                    errors.password ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'
                  }`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-700"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <a href="/reset-password" className="text-sm text-blue-600 hover:underline">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={disabled}
              className={`w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 focus-visible:ring-offset-white disabled:opacity-60 disabled:cursor-not-allowed dark:focus-visible:ring-offset-gray-800 ${
                submitting ? 'cursor-wait' : ''
              }`}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>

            {/* Keep your mock path straight to dashboard */}
            <button
              type="button"
              onClick={() => {
                window.location.href = '/dashboard';
              }}
              className="w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-400 focus-visible:ring-offset-white dark:bg-gray-900 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-800 dark:focus-visible:ring-offset-gray-800"
            >
              Mock sign in (dev)
            </button>

            <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
              New here?{' '}
              <a href="/signup" className="font-medium text-blue-600 hover:underline">
                Create an account
              </a>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}
