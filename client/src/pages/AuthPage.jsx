import { useEffect, useState } from 'react';
import { Bug, Lock, ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { extractApiError } from '../utils/formatters.js';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';

export default function AuthPage() {
  const {
    hasAdmin,
    checkingBootstrap,
    bootstrapError,
    refreshBootstrapStatus,
    login,
    register,
    bootstrapFirstAdmin,
  } = useAuth();
  const { addToast } = useToast();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!checkingBootstrap && hasAdmin === false) {
      setMode('bootstrap');
    } else if (!checkingBootstrap && hasAdmin === true && mode === 'bootstrap') {
      setMode('login');
    }
  }, [checkingBootstrap, hasAdmin, mode]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFormErrors({});
    setSubmitError(null);
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (mode !== 'login' && trimmedName.length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid work email address.';
    }
    if (mode === 'login') {
      if (!password) {
        nextErrors.password = 'Password is required.';
      }
    } else {
      if (password.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters.';
      } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        nextErrors.password =
          'Password must include at least one letter and one number.';
      }
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'bootstrap') {
        const user = await bootstrapFirstAdmin({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        addToast({
          type: 'success',
          title: 'Admin Workspace Initialized',
          message: `Signed in as ${user.name} (Admin).`,
        });
      } else if (mode === 'register') {
        const user = await register({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        addToast({
          type: 'success',
          title: 'Account Created',
          message: `Signed in as ${user.name} (Developer).`,
        });
      } else {
        const user = await login({
          email: email.trim().toLowerCase(),
          password,
        });
        addToast({
          type: 'success',
          title: 'Welcome back',
          message: `Authenticated as ${user.name} (${user.role}).`,
        });
      }
    } catch (err) {
      const parsed = extractApiError(err, 'Authentication failed');
      setSubmitError(parsed);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500';

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0B0F17] px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-600/15 text-violet-400">
            <Bug className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-100">
              DevTrack
            </h1>
            <p className="text-xs text-slate-400">
              Frigga Cloud Labs · Secure Issue Tracking
            </p>
          </div>
        </div>

        {bootstrapError && (
          <ConnectionErrorBanner
            error={bootstrapError}
            onRetry={refreshBootstrapStatus}
            retrying={checkingBootstrap}
          />
        )}

        <div className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/[0.07] bg-[#0B0F17] p-1"
          >
            {hasAdmin === false ? (
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'bootstrap'}
                onClick={() => switchMode('bootstrap')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  mode === 'bootstrap'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Setup</span>
              </button>
            ) : (
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Register</span>
            </button>
          </div>

          {hasAdmin === false && mode === 'login' && (
            <button
              type="button"
              onClick={() => switchMode('bootstrap')}
              className="mt-3 w-full text-center text-xs text-violet-300 hover:underline"
            >
              Need to initialize the first Admin account? Switch to Admin Setup
            </button>
          )}

          {hasAdmin === false && mode === 'register' && (
            <div className="mt-4 flex items-center justify-between rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <span>No Admin exists yet.</span>
              <button
                type="button"
                onClick={() => switchMode('bootstrap')}
                className="font-semibold text-amber-100 underline"
              >
                Initialize Admin
              </button>
            </div>
          )}

          {mode === 'bootstrap' && (
            <div className="mt-4 rounded-lg border border-violet-500/25 bg-violet-500/10 p-3 text-xs leading-relaxed text-violet-200">
              No administrator account exists yet. Create the initial{' '}
              <span className="font-semibold">Admin</span> user to manage team
              roles and destructive operations. This setup locks automatically
              once created.
            </div>
          )}

          {mode === 'register' && (
            <p className="mt-4 text-xs text-slate-400">
              Public registration provisions a{' '}
              <span className="font-medium text-slate-200">Developer</span>{' '}
              account. Administrators can promote roles from Users &amp; Roles.
            </p>
          )}

          {submitError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {submitError.message}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {mode !== 'login' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-slate-300"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="Elena Rostova"
                  className={inputClass}
                />
                {formErrors.name && (
                  <p className="mt-1 text-xs text-rose-400">
                    {formErrors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-300"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFormErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="elena@friggacloud.dev"
                className={inputClass}
              />
              {formErrors.email && (
                <p className="mt-1 text-xs text-rose-400">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFormErrors((prev) => ({ ...prev, password: undefined }));
                }}
                placeholder={
                  mode === 'login'
                    ? 'Enter your password'
                    : 'Minimum 8 chars (letter + number)'
                }
                className={inputClass}
              />
              {formErrors.password && (
                <p className="mt-1 text-xs text-rose-400">
                  {formErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || checkingBootstrap}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Authenticating...'
                  : mode === 'bootstrap'
                  ? 'Create Admin & Continue'
                  : mode === 'register'
                  ? 'Create Developer Account'
                  : 'Sign In to DevTrack'}
              </span>
            </button>

            {hasAdmin === false && mode !== 'login' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-center text-xs text-slate-400 hover:text-slate-200"
              >
                Already have an account? Sign in
              </button>
            )}
          </form>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Sessions use signed JWT Bearer tokens held strictly in memory with
          bcrypt password hashing.
        </p>
      </div>
    </div>
  );
}
