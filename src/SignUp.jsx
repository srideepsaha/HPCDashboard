import React from 'react';
import { postSignup } from './authApi';

function validateEmail(value) {
  return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);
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
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [agree, setAgree] = React.useState(false);

  const [errors, setErrors] = React.useState({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverMessage, setServerMessage] = React.useState(null);

  const strength = getPasswordStrength(password);

  const validate = () => {
    const newErrors = {};
    if (!fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!validateEmail(email)) newErrors.email = 'Enter a valid email';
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

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerMessage(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      await postSignup({ fullName, email, password });
      setServerMessage({ type: 'success', text: 'Account created. Redirecting...' });
      setTimeout(() => {
        // Redirect stub
        window.location.href = '/dashboard';
      }, 800);
    } catch (err) {
      setServerMessage({ type: 'error', text: err?.message || 'Signup failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const disabled = submitting || !fullName || !email || !password || !confirmPassword || !agree;

  return (
    <main className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <section className="w-full max-w-md animate-fade-in">
        <div className="rounded-2xl border border-gray-200/70 bg-white/90 backdrop-blur shadow-xl p-6 sm:p-8 dark:bg-gray-800/80 dark:border-gray-700">
          <header className="mb-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-semibold">Create your account</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Manage your HPC jobs and resources efficiently.</p>
          </header>

          {serverMessage && (
            <div className={"mb-4 text-sm rounded-md p-3 " + (serverMessage.type === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-200' : 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-200')}>
              {serverMessage.text}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium">Full name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                className={`mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${errors.fullName ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'}`}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className={`mt-1 w-full rounded-lg border px-3 py-2 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${errors.email ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => { if (email && !validateEmail(email)) setErrors((p) => ({ ...p, email: 'Enter a valid email' })); }}
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium">Password</label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`w-full rounded-lg border px-3 py-2 pr-24 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${errors.password ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600">
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-300">Strength:</span>
                <span className={strength === 'strong' ? 'text-green-600' : strength === 'okay' ? 'text-yellow-600' : 'text-red-600'}>
                  {strength}
                </span>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium">Confirm password</label>
              <div className="mt-1 relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`w-full rounded-lg border px-3 py-2 pr-24 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-gray-100 ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300 dark:border-gray-700'}`}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                  <button type="button" onClick={() => setShowConfirm((v) => !v)} className="text-xs px-2 py-1 rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600">
                    {showConfirm ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>}
            </div>

            <div className="pt-2">
              <label className="inline-flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-700" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>
                  I agree to the <a className="underline hover:text-blue-600" href="#">Terms</a> and <a className="underline hover:text-blue-600" href="#">Privacy Policy</a>.
                </span>
              </label>
              {errors.agree && <p className="mt-1 text-xs text-red-600">{errors.agree}</p>}
            </div>

            <button
              type="submit"
              disabled={disabled}
              className={`w-full mt-2 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 focus-visible:ring-offset-white disabled:opacity-60 disabled:cursor-not-allowed dark:focus-visible:ring-offset-gray-800 ${submitting ? 'cursor-wait' : ''}`}
            >
              {submitting ? 'Creating...' : 'Create account'}
            </button>

            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
              <span className="text-xs text-gray-500">Or continue with</span>
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => console.log('Google OAuth')} className="w-full rounded-lg border border-gray-300 bg-white py-2 text-sm hover:bg-gray-50 dark:bg-gray-900 dark:border-gray-700">Google</button>
              <button type="button" onClick={() => console.log('GitHub OAuth')} className="w-full rounded-lg border border-gray-300 bg-white py-2 text-sm hover:bg-gray-50 dark:bg-gray-900 dark:border-gray-700">GitHub</button>
            </div>

            <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
              Already have an account? <a href="/signin" className="font-medium text-blue-600 hover:underline">Sign in</a>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}


