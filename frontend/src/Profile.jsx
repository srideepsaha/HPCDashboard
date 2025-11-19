import React from 'react';
import { useTheme } from './hooks/useTheme';
import {
  useUser,
  useSignIn,
  SignedIn,
  SignedOut,
  useReverification,
} from '@clerk/clerk-react';

/**
 * Profile Component
 * 
 * Displays user profile information and allows password management.
 * Features:
 * - Shows user details (Avatar, Name, Email, Join Date, Last Login).
 * - Password change functionality with step-up verification.
 * - Theme toggle and navigation back to dashboard.
 */
export default function Profile() {
  const { theme, toggleTheme } = useTheme();
  const { user, isLoaded } = useUser();
  const { isLoaded: signInLoaded, signIn, setActive } = useSignIn();
  const newPasswordInputId = 'profile-new-password';
  const confirmPasswordInputId = 'profile-confirm-password';

  // ------- Clerk-derived basics -------
  const firstName = user?.firstName || '';
  const lastName = user?.lastName || '';
  const displayName =
    (firstName || lastName)
      ? `${firstName} ${lastName}`.trim()
      : (user?.username || user?.primaryEmailAddress?.emailAddress || user?.id || 'User');

  const initials = (firstName || lastName)
    ? `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase()
    : (displayName?.slice(0, 2) || 'U');

  const avatarUrl = user?.imageUrl || '';
  const username = user?.username || '—';
  const email = user?.primaryEmailAddress?.emailAddress || '—';

  const lastLoginText = (() => {
    try { const d = user?.lastSignInAt ? new Date(user.lastSignInAt) : null; return d ? d.toLocaleString() : '—'; }
    catch { return '—'; }
  })();

  const joinDateText = (() => {
    try { const d = user?.createdAt ? new Date(user.createdAt) : null; return d ? d.toLocaleDateString() : '—'; }
    catch { return '—'; }
  })();

  const handleBackToDashboard = () => {
    window.location.href = '/dashboard';
  };

  // ------- Change Password (signed-in) -------
  // (Removed current password input/logic)
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [signOutOthers, setSignOutOthers] = React.useState(true);

  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');

  const [showNew, setShowNew] = React.useState(false);
  const [showConf, setShowConf] = React.useState(false);

  const MIN_LEN = 8;
  const newPwValid = newPassword.length >= MIN_LEN;
  const confirmValid = newPassword === confirmPassword;
  const canSubmit = isLoaded && !saving && newPwValid && confirmValid;

  /**
   * Maps Clerk error codes to user-friendly messages.
   * Handles common password errors like 'pwned', format, or auth issues.
   */
  function mapClerkError(err) {
    const code = err?.errors?.[0]?.code;
    const long = err?.errors?.[0]?.longMessage;
    if (code === 'form_password_pwned') return 'That password appears in known breaches. Please choose a stronger password.';
    if (code === 'form_param_format_invalid') return 'Password does not meet the required format.';
    if (code === 'authorization_error' || code === 'reverification-error') return 'Additional verification is required. Please complete the verification modal.';
    return long || 'Failed to update password.';
  }

  // Wrap the sensitive action with step-up reverification
  const updatePasswordWithStepUp = useReverification(async () => {
    return user.updatePassword({
      newPassword,
      signOutOfOtherSessions: !!signOutOthers,
    });
  });

  /**
   * Handles the password change form submission.
   * Validates inputs, calls the Clerk update method, and manages UI state.
   */
  async function handleChangePassword(e) {
    e.preventDefault();
    setMessage(''); setError('');
    if (!isLoaded || !user) return;

    if (!newPwValid) { setError(`New password must be at least ${MIN_LEN} characters.`); return; }
    if (!confirmValid) { setError('New passwords do not match.'); return; }

    setSaving(true);
    try {
      const res = await updatePasswordWithStepUp(); // triggers step-up if needed and retries
      if (!res) { // user closed/cancelled the modal
        setError('Verification was cancelled.');
        return;
      }
      setMessage('Password updated successfully.');
      setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      setError(mapClerkError(err));
    } finally {
      setSaving(false);
    }
  }

  // ------- Forgot password (email code) – optional helper -------
  // Note: These are currently unused but may be needed for future password reset functionality
  // eslint-disable-next-line no-unused-vars
  const [resetEmail, setResetEmail] = React.useState('');
  // eslint-disable-next-line no-unused-vars
  const [resetCodeSent, setResetCodeSent] = React.useState(false);
  // eslint-disable-next-line no-unused-vars
  const [resetCode, setResetCode] = React.useState('');
  // eslint-disable-next-line no-unused-vars
  const [resetNewPassword, setResetNewPassword] = React.useState('');
  // eslint-disable-next-line no-unused-vars
  const [resetting, setResetting] = React.useState(false);
  // eslint-disable-next-line no-unused-vars
  const [resetMsg, setResetMsg] = React.useState('');
  // eslint-disable-next-line no-unused-vars
  const [resetErr, setResetErr] = React.useState('');

  /**
   * Maps password reset errors to user-friendly messages.
   */
  function mapResetErr(err) {
    const code = err?.errors?.[0]?.code;
    const long = err?.errors?.[0]?.longMessage;
    if (code === 'identifier_not_found') return 'No account found for that email.';
    if (code === 'form_code_incorrect') return 'Incorrect code. Please check the email and try again.';
    if (code === 'form_code_expired') return 'That code has expired. Request a new one.';
    return long || 'There was a problem processing your reset.';
  }

  /**
   * Initiates the password reset flow by sending a code to the email.
   */
  // eslint-disable-next-line no-unused-vars
  async function startReset(e) {
    e.preventDefault();
    setResetErr(''); setResetMsg('');
    if (!signInLoaded || !signIn) return;
    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: resetEmail,
      });
      setResetCodeSent(true);
      setResetMsg('We sent a code to your email.');
    } catch (err) {
      setResetErr(mapResetErr(err));
    }
  }

  /**
   * Completes the password reset using the code and new password.
   */
  // eslint-disable-next-line no-unused-vars
  async function finishReset(e) {
    e.preventDefault();
    setResetErr(''); setResetMsg('');
    if (!signInLoaded || !signIn) return;
    setResetting(true);
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: resetCode,
        password: resetNewPassword,
      });
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        setResetMsg('Password reset. You are now signed in.');
      } else {
        setResetErr('Unexpected status during reset. Please try again.');
      }
    } catch (err) {
      setResetErr(mapResetErr(err));
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-950 dark:to-gray-900 text-gray-900 dark:text-gray-100">
      {/* Top Nav */}
      <nav className="sticky top-0 z-10 backdrop-blur bg-white/70 dark:bg-gray-900/60 border-b border-gray-200 dark:border-gray-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBackToDashboard}
              className="text-sm px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
            >
              ← Back to Dashboard
            </button>
            <div className="text-base sm:text-lg font-semibold">Profile</div>
          </div>
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700"
              title="Toggle dark mode"
            >
              {theme === 'dark' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {/* Small avatar */}
            <div className="w-8 h-8 rounded-full overflow-hidden bg-blue-600 text-white flex items-center justify-center text-sm font-medium ring-2 ring-blue-200/60 dark:ring-blue-900/40">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList?.remove('hidden');
                  }}
                />
              ) : null}
              <div className={`w-full h-full bg-blue-600 text-white flex items-center justify-center text-sm font-medium ${avatarUrl ? 'hidden' : ''}`}>
                {initials}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Profile Header */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/70 backdrop-blur p-6 shadow-sm">
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-full overflow-hidden bg-blue-600 text-white flex items-center justify-center text-xl font-semibold ring-4 ring-blue-100 dark:ring-blue-950 shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList?.remove('hidden');
                  }}
                />
              ) : null}
              <div className={`w-full h-full bg-blue-600 text-white flex items-center justify-center text-xl font-semibold ${avatarUrl ? 'hidden' : ''}`}>
                {initials}
              </div>
            </div>

            <div className="flex-1">
              <h1 className="text-2xl font-semibold tracking-tight">{displayName}</h1>

              {/* Four info cards */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Username */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-gray-50 to-white dark:from-gray-950 dark:to-gray-900 p-3 shadow-sm">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 20h14M12 14a4 4 0 100-8 4 4 0 000 8z" />
                    </svg>
                    Username
                  </div>
                  <div className="mt-1 font-mono text-sm text-gray-900 dark:text-gray-100 break-all">{username}</div>
                </div>

                {/* Email */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-gray-50 to-white dark:from-gray-950 dark:to-gray-900 p-3 shadow-sm">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Email
                  </div>
                  <div className="mt-1 text-sm">
                    {email !== '—' ? (
                      <a href={`mailto:${email}`} className="text-blue-600 hover:underline break-all">{email}</a>
                    ) : (
                      <span className="text-gray-700 dark:text-gray-200">—</span>
                    )}
                  </div>
                </div>

                {/* Member since */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-gray-50 to-white dark:from-gray-950 dark:to-gray-900 p-3 shadow-sm">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3M3 11h18M5 19h14a2 2 0 002-2v-6H3v6a2 2 0 002 2z" />
                    </svg>
                    Member since
                  </div>
                  <div className="mt-1 text-sm text-gray-900 dark:text-gray-100">{joinDateText}</div>
                </div>

                {/* Last login */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-gray-50 to-white dark:from-gray-950 dark:to-gray-900 p-3 shadow-sm">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v5l3 3M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Last login
                  </div>
                  <div className="mt-1 text-sm text-gray-900 dark:text-gray-100">{lastLoginText}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Change Password (signed-in) */}
        <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/70 backdrop-blur p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Change Password</h3>
          </div>

          <div className="mt-4 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent dark:via-gray-800" />

          <SignedIn>
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md mt-4">
              <div>
                <label className="block text-sm mb-1" htmlFor={newPasswordInputId}>New password</label>
                <div className="relative">
                  <input
                    id={newPasswordInputId}
                    type={showNew ? 'text' : 'password'}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pr-12 text-sm dark:border-gray-700 dark:bg-gray-900"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button type="button" onClick={() => setShowNew(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                    {showNew ? 'Hide' : 'Show'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Must be at least {MIN_LEN} characters.</p>
              </div>

              <div>
                <label className="block text-sm mb-1" htmlFor={confirmPasswordInputId}>Confirm new password</label>
                <div className="relative">
                  <input
                    id={confirmPasswordInputId}
                    type={showConf ? 'text' : 'password'}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pr-12 text-sm dark:border-gray-700 dark:bg-gray-900"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button type="button" onClick={() => setShowConf(s => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                    {showConf ? 'Hide' : 'Show'}
                  </button>
                </div>
                {!confirmValid && confirmPassword.length > 0 && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">Passwords do not match.</p>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={signOutOthers}
                  onChange={(e) => setSignOutOthers(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-700"
                />
                Sign out other sessions after changing password
              </label>

              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              {message && <p className="text-sm text-green-600 dark:text-green-400">{message}</p>}

              <button
                type="submit"
                disabled={!canSubmit}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Update Password'}
              </button>
            </form>
          </SignedIn>

          <SignedOut>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">
              You need to sign in to manage your password.
            </p>
          </SignedOut>
        </section>
      </main>
    </div>
  );
}
