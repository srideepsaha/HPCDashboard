import React from 'react';
import { useSignUp, useClerk, useAuth } from '@clerk/clerk-react';
// keep if you want to ping your backend after signup
// import { postSignup } from './authApi';

function validateUsername(value) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(value);
}

function getPasswordStrength(value) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[A-Za-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score >= 3) return 'strong';
  if (score === 2) return 'okay';
  return 'weak';
}

export default function SignUp() {
  const { isLoaded, signUp } = useSignUp();
  const { setActive, signOut } = useClerk();
  const { isSignedIn, getToken } = useAuth();

  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [username, setUsername] = React.useState('');
  const [email, setEmail] = React.useState('');            
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [agree, setAgree] = React.useState(false);

  const [errors, setErrors] = React.useState({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverMessage, setServerMessage] = React.useState(null);

  // Email verification step
  const [needsEmailVerify, setNeedsEmailVerify] = React.useState(false);
  const [emailCode, setEmailCode] = React.useState('');
  const [verifying, setVerifying] = React.useState(false);
  const [verifyMsg, setVerifyMsg] = React.useState('');
  const [verifyErr, setVerifyErr] = React.useState('');

  const strength = getPasswordStrength(password);

  React.useEffect(() => {
    if (isSignedIn) {
      window.location.href = '/dashboard';
    }
  }, [isSignedIn]);

  const validate = () => {
    const newErrors = {};
    if (!firstName.trim()) newErrors.firstName = 'First name is required';
    if (!lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!username.trim()) newErrors.username = 'Username is required';
    else if (!validateUsername(username))
      newErrors.username =
        'Username must be 3-20 characters, letters, numbers, and underscores only';

    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      newErrors.email = 'Enter a valid email address';

    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      newErrors.password = '8+ chars, with letters and a number';
    }
    if (!confirmPassword) newErrors.confirmPassword = 'Confirm your password';
    else if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!agree) newErrors.agree = 'You must accept the terms';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Create the user and send the email verification code
  const onSubmit = async (e) => {
    e.preventDefault();
    setServerMessage(null);
    if (!validate()) return;

    if (!isLoaded || !signUp) {
      setServerMessage({ type: 'error', text: 'Authentication not ready yet, please try again.' });
      return;
    }

    setSubmitting(true);
    try {
      // 1) Create the sign-up with email + username + password
      const created = await signUp.create({
        emailAddress: email,     
        username,
        password,
        firstName,
        lastName,
      });

      // 2) Send verification code to email
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });

      // Move UI to code entry step
      setNeedsEmailVerify(true);
      setServerMessage({
        type: 'success',
        text: 'We sent a verification code to your email.',
      });
    } catch (err) {
      const msg =
        (err?.errors && err.errors.map((e) => e.message).join(' | ')) ||
        err?.message ||
        'Signup failed';
      if (msg.toLowerCase().includes('session already exists')) {
        setServerMessage({
          type: 'error',
          text: 'You are already signed in. Continue to dashboard or sign out to create a new account.',
        });
      } else {
        setServerMessage({ type: 'error', text: msg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Finish verification and activate the session
  const onVerifyEmail = async (e) => {
    e.preventDefault();
    setVerifyErr(''); setVerifyMsg('');
    if (!isLoaded || !signUp) {
      setVerifyErr('Authentication not ready yet, please try again.');
      return;
    }
    if (!emailCode.trim()) {
      setVerifyErr('Enter the verification code.');
      return;
    }

    setVerifying(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({
        code: emailCode.trim(),
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });

        // Optional: ping backend with a session token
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
          // eslint-disable-next-line no-console
          console.warn('Signup backend ping failed:', e);
        }

        // OPTIONAL: tell your backend you have a new user
        // await postSignup({ firstName, lastName, username, email });

        setVerifyMsg('Email verified. Redirecting…');
        window.location.href = '/dashboard';
        return;
      }

      // If not complete, show a generic message
      setVerifyErr('Additional verification required. Please follow the prompts.');
    } catch (err) {
      const msg =
        (err?.errors && err.errors.map((e) => e.message).join(' | ')) ||
        err?.message ||
        'Verification failed';
      setVerifyErr(msg);
    } finally {
      setVerifying(false);
    }
  };

  const disabled =
    submitting ||
    !firstName ||
    !lastName ||
    !username ||
    !email ||
    !password ||
    !confirmPassword ||
    !agree;

  return (
    <main className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <section className="w-full max-w-md animate-fade-in">
        <div className="rounded-2xl border border-gray-200/70 bg-white/90 backdrop-blur shadow-xl p-6 sm:p-8 dark:bg-gray-800/80 dark:border-gray-700">
          <header className="mb-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-semibold">
              {needsEmailVerify ? 'Verify your email' : 'Create your account'}
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {needsEmailVerify
                ? 'Enter the code we sent to your email to finish creating your account.'
                : 'Manage your HPC jobs and resources efficiently.'}
            </p>
          </header>

          {serverMessage && !needsEmailVerify && (
            <div
              className={
                'mb-4 text-sm rounded-md p-3 ' +
                (serverMessage.type === 'error'
                  ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200'
                  : 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-200')
              }
            >
              {serverMessage.text}
              {serverMessage.type === 'error' &&
                serverMessage.text.toLowerCase().includes('already signed in') && (
                  <div className="mt-3 flex gap-2">
                    <a href="/dashboard" className="underline text-blue-600">
                      Go to dashboard
                    </a>
                    <button
                      type="button"
                      onClick={() => signOut().then(() => window.location.reload())}
                      className="text-blue-600 underline"
                    >
                      Use another account (sign out)
                    </button>
                  </div>
                )}
            </div>
          )}

          {/* Step 1: Sign-up form */}
          {!needsEmailVerify && (
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium">
                    First name
                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    autoComplete="given-name"
                    className={`mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${
                      errors.firstName ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'
                    }`}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                  {errors.firstName && <p className="mt-1 text-xs text-red-600">{errors.firstName}</p>}
                </div>

                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium">
                    Last name
                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    autoComplete="family-name"
                    className={`mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${
                      errors.lastName ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'
                    }`}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                  {errors.lastName && <p className="mt-1 text-xs text-red-600">{errors.lastName}</p>}
                </div>
              </div>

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
                  onBlur={() => {
                    if (username && !validateUsername(username))
                      setErrors((p) => ({
                        ...p,
                        username:
                          'Username must be 3-20 characters, letters, numbers, and underscores only',
                      }));
                  }}
                />
                {errors.username && <p className="mt-1 text-xs text-red-600">{errors.username}</p>}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className={`mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${
                    errors.email ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'
                  }`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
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
                    autoComplete="new-password"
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
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-300">Strength:</span>
                  <span
                    className={
                      strength === 'strong'
                        ? 'text-green-600'
                        : strength === 'okay'
                        ? 'text-yellow-600'
                        : 'text-red-600'
                    }
                  >
                    {strength}
                  </span>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium">
                  Confirm password
                </label>
                <div className="mt-1 relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={`w-full rounded-lg border px-3 py-2 pr-24 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${
                      errors.confirmPassword ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'
                    }`}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
                    >
                      {showConfirm ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
                )}
              </div>

              <div className="pt-2">
                <label className="inline-flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-700"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                  />
                  <span>
                    I agree to the{' '}
                    <a className="underline hover:text-blue-600" href="#">
                      Terms
                    </a>{' '}
                    and{' '}
                    <a className="underline hover:text-blue-600" href="#">
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>
                {errors.agree && <p className="mt-1 text-xs text-red-600">{errors.agree}</p>}
              </div>

              <button
                type="submit"
                disabled={disabled}
                className={`w-full mt-2 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 focus-visible:ring-offset-white disabled:opacity-60 disabled:cursor-not-allowed dark:focus-visible:ring-offset-gray-800 ${
                  submitting ? 'cursor-wait' : ''
                }`}
              >
                {submitting ? 'Creating...' : 'Create account'}
              </button>

              {isSignedIn && (
                <div className="mt-4 text-center text-sm">
                  Already signed in.{' '}
                  <a href="/dashboard" className="text-blue-600 underline">
                    Go to dashboard
                  </a>{' '}
                  or{' '}
                  <button
                    type="button"
                    className="text-blue-600 underline"
                    onClick={() => signOut().then(() => window.location.reload())}
                  >
                    use another account
                  </button>
                  .
                </div>
              )}

              <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
                Already have an account?{' '}
                <a href="/signin" className="font-medium text-blue-600 hover:underline">
                  Sign in
                </a>
              </p>
            </form>
          )}

          {/* Step 2: Email verification code */}
          {needsEmailVerify && (
            <form onSubmit={onVerifyEmail} className="space-y-4" noValidate>
              <div>
                <label htmlFor="emailCode" className="block text-sm font-medium">
                  Verification code
                </label>
                <input
                  id="emailCode"
                  name="emailCode"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  className="mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-700"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              {verifyErr && (
                <p className="text-sm text-red-600 dark:text-red-400">{verifyErr}</p>
              )}
              {verifyMsg && (
                <p className="text-sm text-green-600 dark:text-green-400">{verifyMsg}</p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
              >
                {verifying ? 'Verifying…' : 'Verify & continue'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  // Re-send code
                  try {
                    await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
                    setVerifyMsg('Code re-sent to your email.');
                    setVerifyErr('');
                  } catch (e) {
                    setVerifyErr('Could not resend code. Please try again.');
                  }
                }}
                className="w-full inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium border border-gray-300 bg-white hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
              >
                Resend code
              </button>

              <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-300">
                Enter the 6-digit code sent to <span className="font-mono">{email}</span>.
              </p>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
