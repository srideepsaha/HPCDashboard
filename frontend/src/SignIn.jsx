// src/SignIn.js
import React from 'react';
import { useSignIn, useClerk, useAuth } from '@clerk/clerk-react';

/**
 * Validates that the username meets length and character requirements.
 * (No more email allowed here.)
 */
function validateUsername(value) {
  return /^[a-zA-Z0-9_]{3,50}$/.test(value); // letters, numbers, underscore
}

/**
 * SignIn Component
 * 
 * Handles user authentication and login.
 * Features:
 * - Username and Password login form.
 * - Forgot Password flow using email verification codes.
 * - Redirects to dashboard upon successful login.
 * - Displays error messages for invalid credentials or auth failures.
 */
export default function SignIn() {
  const { isLoaded, signIn } = useSignIn();
  const { setActive } = useClerk();
  const { isSignedIn, getToken } = useAuth();

  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [remember, setRemember] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverMessage, setServerMessage] = React.useState(null);

  // Forgot password states
  const [resetEmail, setResetEmail] = React.useState('');
  const [resetCodeSent, setResetCodeSent] = React.useState(false);
  const [resetCode, setResetCode] = React.useState('');
  const [resetNewPassword, setResetNewPassword] = React.useState('');
  const [resetting, setResetting] = React.useState(false);
  const [resetMsg, setResetMsg] = React.useState('');
  const [resetErr, setResetErr] = React.useState('');
  const [showResetPassword, setShowResetPassword] = React.useState(false); // show/hide reset password

  React.useEffect(() => {
    if (isSignedIn) window.location.href = '/dashboard';
  }, [isSignedIn]);

  /**
   * Validates the sign-in form inputs.
   * Updates the `errors` state with any validation issues.
   */
  const validate = () => {
    const newErrors = {};
    if (!username.trim()) newErrors.username = 'Username is required';
    else if (!validateUsername(username))
      newErrors.username = 'Must be a valid username (3–50 chars, letters, numbers, underscores)';
    if (!password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handles the sign-in form submission.
   * Attempts to sign in with Clerk and redirects to dashboard on success.
   */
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
      const result = await signIn.create({
        identifier: username.trim(), // now only username
        password,
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });

        try {
          const token = await getToken({ template: 'Authentication', skipCache: true });
          if (token) {
            await fetch('/api/auth-test', {
              method: 'GET',
              headers: { Authorization: `Bearer ${token}` },
              credentials: 'omit',
            });
          }
        } catch (e) {
          console.warn('Auth-test call failed:', e);
        }

        window.location.href = '/dashboard';
        return;
      }

      setServerMessage({
        type: 'error',
        text: 'Additional verification required. Complete next steps.',
      });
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

  // ---------- Forgot Password handlers ----------
  /**
   * Initiates the password reset flow by sending a verification code.
   */
  const startReset = async (e) => {
    e.preventDefault();
    setResetErr('');
    setResetMsg('');

    if (!isLoaded) {
      setResetErr('Auth not ready yet. Try again in a moment.');
      return;
    }

    try {
      const res = await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: resetEmail.trim(),
      });
      console.debug('[reset:create] status', res?.status, res);
      setResetCodeSent(true);
      setResetMsg('We sent a reset code to your email. Check your inbox or the Clerk Dashboard → Email & SMS.');
    } catch (err) {
      const code = err?.errors?.[0]?.code;
      const msg =
        code === 'identifier_not_found'
          ? 'No account found for that email.'
          : err?.errors?.[0]?.longMessage || 'Failed to send reset code. Please try again.';
      setResetErr(msg);
    }
  };

  /**
   * Completes the password reset using the code and new password.
   * Signs the user in upon success.
   */
  const finishReset = async (e) => {
    e.preventDefault();
    setResetErr('');
    setResetMsg('');
    setResetting(true);

    try {
      const res = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: resetCode,
        password: resetNewPassword,
      });
      console.debug('[reset:attempt] status', res?.status, res);

      if (res.status === 'complete') {
        await setActive({ session: res.createdSessionId });
        setResetMsg('Password reset successful. You are now signed in.');
      } else if (res.status === 'needs_second_factor') {
        setResetErr('Your account requires 2FA. Complete the second factor to finish.');
      } else {
        setResetErr('Unexpected status during reset. Please try again.');
      }
    } catch (err) {
      const code = err?.errors?.[0]?.code;
      const msg =
        code === 'form_code_incorrect'
          ? 'The code is incorrect.'
          : code === 'form_code_expired'
            ? 'The code has expired. Request a new one.'
            : err?.errors?.[0]?.longMessage || 'Failed to reset password.';
      setResetErr(msg);
    } finally {
      setResetting(false);
    }
  };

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

          {/* ---------- Sign In Form ---------- */}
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
            </div>

            <button
              type="submit"
              disabled={disabled}
              className={`w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 dark:focus-visible:ring-offset-gray-800 ${
                submitting ? 'cursor-wait' : ''
              }`}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>

            <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
              New here?{' '}
              <a href="/signup" className="font-medium text-blue-600 hover:underline">
                Create an account
              </a>
            </p>
          </form>

          {/* ---------- Forgot Password (bottom section) ---------- */}
          <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-4">
            <details>
              <summary className="cursor-pointer text-sm text-blue-600 hover:underline">
                Forgot password?
              </summary>
              <div className="mt-3 space-y-3 text-gray-700 dark:text-gray-200">
                {!resetCodeSent ? (
                  <form onSubmit={startReset} className="space-y-3">
                    <input
                      type="email"
                      placeholder="Enter your email"
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                    />
                    {resetErr && <p className="text-xs text-red-600">{resetErr}</p>}
                    {resetMsg && <p className="text-xs text-green-600">{resetMsg}</p>}
                    <button
                      type="submit"
                      disabled={!isLoaded || !resetEmail}
                      className={`w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 ${
                        !isLoaded ? 'cursor-wait' : ''
                      }`}
                    >
                      Send reset code
                    </button>
                  </form>
                ) : (
                  <form onSubmit={finishReset} className="space-y-3">
                    <input
                      type="text"
                      placeholder="Enter code"
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      required
                    />
                    <div className="relative">
                      <input
                        type={showResetPassword ? 'text' : 'password'}
                        placeholder="New password"
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 pr-24 text-sm dark:border-gray-700 dark:bg-gray-900"
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        required
                      />
                      <div className="absolute inset-y-0 right-2 flex items-center">
                        <button
                          type="button"
                          onClick={() => setShowResetPassword((v) => !v)}
                          className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                        >
                          {showResetPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>
                    {resetErr && <p className="text-xs text-red-600">{resetErr}</p>}
                    {resetMsg && <p className="text-xs text-green-600">{resetMsg}</p>}
                    <button
                      type="submit"
                      disabled={resetting}
                      className={`w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 ${
                        resetting ? 'cursor-wait' : ''
                      }`}
                    >
                      {resetting ? 'Resetting…' : 'Reset password'}
                    </button>
                  </form>
                )}
              </div>
            </details>
          </div>
        </div>
      </section>
    </main>
  );
}
