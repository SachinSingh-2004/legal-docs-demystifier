import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Mail,
  Lock,
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Eye,
  EyeOff,
  Scale,
  ShieldCheck,
  Sparkles,
  MessageSquare,
  Loader2,
  X
} from 'lucide-react';
import toast from '../utils/toast';
import { apiFetch } from '../utils/api';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password states
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotToken, setForgotToken] = useState('');
  const [forgotSending, setForgotSending] = useState(false);

  // Reset password states
  const [showReset, setShowReset] = useState(false);
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await login(email, password);
      toast.success('Successfully logged in!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid email or password');
      toast.error(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail) {
      setForgotError('Please enter your email address');
      return;
    }

    setForgotSending(true);
    setForgotError('');
    setForgotSuccess('');

    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send reset code');

      setForgotSuccess(data.message || 'A 6-digit verification code has been sent to your email.');
      setForgotToken(data.token || '');
      if (data.emailSent) {
        setShowReset(true);
      }
      toast.success(data.emailSent ? 'Reset code sent to your email!' : 'Reset code generated');
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotSending(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    if (!resetTokenInput || !newPassword) {
      setForgotError('Please enter both the 6-digit code and your new password');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('New password must be at least 6 characters');
      return;
    }

    setResetSubmitting(true);
    setForgotError('');

    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetTokenInput.trim(), password: newPassword })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');

      setResetSuccess('Password reset successfully! You can now sign in.');
      toast.success('Password reset completed');
      setTimeout(() => {
        setShowReset(false);
        setShowForgot(false);
        setResetSuccess('');
        setForgotSuccess('');
        setForgotToken('');
        setForgotEmail('');
        setResetTokenInput('');
        setNewPassword('');
      }, 2200);
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setResetSubmitting(false);
    }
  };

  return (
    <div
      className="relative w-full overflow-hidden flex items-center justify-center px-4 py-10 sm:py-14 bg-gradient-to-br from-[#f1f7f5] via-[#e8f4f1] to-[#fef9ed] dark:from-[#041110] dark:via-[#071918] dark:to-[#112520] bg-surface-texture"
      style={{ minHeight: 'calc(100vh - 64px)' }}
    >
      {/* Subtle decorative background blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-teal-400/20 blur-3xl"></div>
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-amber-400/20 blur-3xl"></div>

      <div className="relative w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-[var(--border)] bg-[var(--surface)] animate-fade-in">
        {/* Left Brand Showcase Panel (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-10 xl:p-12 bg-brand-mesh text-white relative overflow-hidden">
          <div className="pointer-events-none absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl"></div>
          <div className="pointer-events-none absolute bottom-0 left-0 w-56 h-56 bg-amber-300/15 rounded-full translate-y-1/3 -translate-x-1/3 blur-2xl"></div>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2.5 bg-white/15 backdrop-blur-sm border border-white/25 px-3.5 py-2 rounded-full mb-8">
              <div className="w-7 h-7 rounded-full bg-white text-teal-800 flex items-center justify-center shadow-sm">
                <Scale size={15} />
              </div>
              <span className="font-display font-bold text-sm tracking-tight text-white">
                Legal Docs Demystifier
              </span>
            </div>

            <h1 className="font-display text-3xl xl:text-4xl font-extrabold leading-tight text-white mb-4">
              Understand every clause before you sign.
            </h1>
            <p className="text-sm text-teal-100 leading-relaxed max-w-md">
              Turn dense contracts, offer letters, and agreements into clear summaries, risk scores, and actionable insights in seconds.
            </p>
          </div>

          <div className="relative z-10 space-y-3.5 my-8">
            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-emerald-200">
                <ShieldCheck size={18} />
              </div>
              <div>
                <p className="font-semibold text-sm text-white">Risk & Red-Flag Detection</p>
                <p className="text-xs text-teal-100 mt-0.5">Spot hidden penalties, deadlines, and one-sided clauses instantly.</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-amber-200">
                <Sparkles size={18} />
              </div>
              <div>
                <p className="font-semibold text-sm text-white">Plain-Language & Hindi Support</p>
                <p className="text-xs text-teal-100 mt-0.5">Switch between English and Hindi explanations with one click.</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 text-amber-200">
                <MessageSquare size={18} />
              </div>
              <div>
                <p className="font-semibold text-sm text-white">Citation-Backed AI Chat</p>
                <p className="text-xs text-teal-100 mt-0.5">Ask questions and get answers grounded directly in your document.</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-teal-100/90 font-medium pt-4 border-t border-white/15">
            <Lock size={13} />
            <span>Protected with JWT authentication & encrypted sessions</span>
          </div>
        </div>

        {/* Right Sign-In Form Panel */}
        <div className="lg:col-span-6 p-7 sm:p-10 xl:p-12 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto">
            {/* Mobile Brand Badge */}
            <div className="flex lg:hidden items-center justify-center mb-5">
              <div className="w-12 h-12 rounded-2xl bg-brand-mesh text-white flex items-center justify-center shadow-md">
                <Scale size={24} />
              </div>
            </div>

            <div className="text-center lg:text-left mb-7">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
                Welcome Back
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1.5">
                Sign in to access your contract analyses and AI tools
              </p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/60 dark:text-red-200 rounded-xl flex items-start gap-2.5 mb-5 text-xs font-semibold">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-1.5" htmlFor="email">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    className="form-input pl-11 pr-4 py-3 text-sm rounded-xl bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-500/15"
                    placeholder="name@company.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="form-label mb-0 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]" htmlFor="password">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => { setShowForgot(true); setForgotError(''); setForgotSuccess(''); }}
                    className="text-xs text-teal-700 dark:text-teal-400 hover:underline font-semibold bg-transparent"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="form-input pl-11 pr-11 py-3 text-sm rounded-xl bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-500/15"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(prev => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--text-primary)] bg-transparent p-1 transition"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3.5 px-5 rounded-xl font-semibold text-sm text-white bg-brand-mesh hover:brightness-110 shadow-lg shadow-teal-900/30 hover:shadow-teal-800/40 transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 pt-6 border-t border-[var(--border)] text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                New to Demystifier?{' '}
                <Link to="/register" className="text-teal-700 dark:text-teal-400 hover:underline font-bold">
                  Create a free account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password / Reset Password Modal */}
      {showForgot && (
        <div className="modal-backdrop">
          <div className="modal border border-[var(--border)]">
            <div className="modal-header">
              <h3 className="modal-title text-[var(--text-primary)]">
                {showReset ? 'Set New Password' : 'Reset Password'}
              </h3>
              <button onClick={() => setShowForgot(false)} className="modal-close" aria-label="Close modal">
                <X size={16} />
              </button>
            </div>

            {forgotError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/60 dark:text-red-200 rounded-xl flex items-center gap-2 mb-4 text-xs font-semibold">
                <AlertCircle size={16} className="shrink-0" />
                <span>{forgotError}</span>
              </div>
            )}

            {forgotSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-800/60 dark:text-emerald-200 rounded-xl flex items-center gap-2 mb-4 text-xs font-semibold">
                <CheckCircle size={16} className="shrink-0" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            {resetSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-800/60 dark:text-emerald-200 rounded-xl flex items-center gap-2 mb-4 text-xs font-semibold">
                <CheckCircle size={16} className="shrink-0" />
                <span>{resetSuccess}</span>
              </div>
            )}

            {!showReset ? (
              <form onSubmit={handleForgotSubmit}>
                <p className="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
                  Enter your registered email address. We will send a <strong>6-digit verification code</strong> straight to your inbox (valid for 15 minutes).
                </p>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input rounded-xl"
                    placeholder="you@example.com"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    required
                  />
                </div>

                {forgotToken && (
                  <div className="p-3.5 bg-teal-50 text-teal-900 dark:bg-teal-900/30 dark:text-teal-200 rounded-xl mb-4 text-xs border border-teal-200 dark:border-teal-800/60">
                    <p className="font-bold mb-1.5">Development Reset Code:</p>
                    <code className="bg-white dark:bg-slate-800 text-teal-900 dark:text-teal-100 p-2 rounded-lg font-mono select-all block text-center text-base font-bold tracking-widest border border-teal-200 dark:border-teal-700">
                      {forgotToken}
                    </code>
                  </div>
                )}

                <div className="flex gap-3 justify-end mt-6">
                  {forgotToken && (
                    <button
                      type="button"
                      onClick={() => setShowReset(true)}
                      className="btn btn-secondary btn-sm"
                    >
                      Enter Code
                    </button>
                  )}
                  <button type="submit" className="btn btn-primary btn-sm flex items-center gap-1.5" disabled={forgotSending}>
                    {forgotSending ? <><Loader2 size={14} className="animate-spin" /> Sending...</> : 'Send Reset Code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit}>
                <p className="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
                  Check your inbox (and spam folder) for <strong>{forgotEmail}</strong> and enter the 6-digit code below.
                </p>
                <div className="form-group">
                  <label className="form-label">6-Digit Verification Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="form-input rounded-xl font-mono text-center font-extrabold text-xl tracking-[0.4em]"
                    placeholder="000000"
                    value={resetTokenInput}
                    onChange={e => setResetTokenInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-input rounded-xl"
                    placeholder="Min 6 characters"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="flex items-center justify-between gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => { setShowReset(false); setForgotError(''); setForgotSuccess(''); }}
                    className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline bg-transparent"
                  >
                    ← Resend / Change Email
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm flex items-center gap-1.5" disabled={resetSubmitting}>
                    {resetSubmitting ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : 'Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
