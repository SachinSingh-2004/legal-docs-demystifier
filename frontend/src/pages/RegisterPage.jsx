import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  User,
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
  Languages,
  Loader2
} from 'lucide-react';
import toast from '../utils/toast';
import { apiFetch } from '../utils/api';

const getPasswordStrength = (pw) => {
  if (!pw) return { label: '', score: 0, color: 'bg-slate-200' };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-red-500', text: 'text-red-600' };
  if (score === 2) return { label: 'Fair', score: 2, color: 'bg-amber-500', text: 'text-amber-600' };
  if (score === 3) return { label: 'Good', score: 3, color: 'bg-teal-500', text: 'text-teal-600' };
  return { label: 'Strong', score: 4, color: 'bg-emerald-500', text: 'text-emerald-600' };
};

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Email verification dialog state
  const [showVerifyScreen, setShowVerifyScreen] = useState(false);
  const [verifyToken, setVerifyToken] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const result = await register(name, email, password);
      setRegisteredEmail(email.trim());

      if (result.emailSent) {
        setShowVerifyScreen(true);
        toast.success('Welcome email & 6-digit OTP sent to your inbox!');
      } else if (result.verificationToken) {
        setVerifyToken(result.verificationToken);
        setShowVerifyScreen(true);
        toast.success('Registration successful!');
      } else {
        toast.success('Registration successful! You can now sign in.');
        navigate('/login');
      }
    } catch (err) {
      setError(err.message || 'Registration failed');
      toast.error(err.message || 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyNow = async (e) => {
    if (e) e.preventDefault();
    const codeToVerify = verifyToken || otpInput.trim();
    if (!codeToVerify) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (!verifyToken && codeToVerify.length !== 6) {
      setError('Verification OTP must be 6 digits.');
      return;
    }

    setVerifying(true);
    setError('');
    try {
      const res = await apiFetch(`/api/auth/verify-email?token=${encodeURIComponent(codeToVerify)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');

      setVerifySuccess(true);
      toast.success('Email verified successfully!');
      setTimeout(() => {
        navigate('/login');
      }, 2200);
    } catch (err) {
      setError(`Verification failed: ${err.message}`);
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    if (!registeredEmail) return;
    setResending(true);
    setError('');
    try {
      const res = await apiFetch('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: registeredEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not resend OTP');
      toast.success(data.message || 'New OTP sent to your email!');
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      className="relative w-full overflow-hidden flex items-center justify-center px-4 py-10 sm:py-14 bg-gradient-to-br from-[#f1f7f5] via-[#e8f4f1] to-[#fef9ed] dark:from-[#041110] dark:via-[#071918] dark:to-[#112520] bg-surface-texture"
      style={{ minHeight: 'calc(100vh - 64px)' }}
    >
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl"></div>
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-teal-400/20 blur-3xl"></div>

      <div className="relative w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-[var(--border)] bg-[var(--surface)] animate-fade-in">
        {/* Left Brand Panel */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 bg-brand-mesh text-white relative overflow-hidden">
          <div className="pointer-events-none absolute top-0 right-0 w-56 h-56 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl"></div>

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2.5 bg-white/15 backdrop-blur-sm border border-white/25 px-3.5 py-2 rounded-full mb-8">
              <div className="w-7 h-7 rounded-full bg-white text-teal-800 flex items-center justify-center shadow-sm">
                <Scale size={15} />
              </div>
              <span className="font-display font-bold text-sm text-white">Demystifier</span>
            </div>

            <h1 className="font-display text-3xl font-extrabold leading-tight text-white mb-4">
              Start reviewing smarter in under a minute.
            </h1>
            <p className="text-sm text-teal-100 leading-relaxed">
              Create your free account to upload contracts, run risk simulations, and chat with AI grounded in your own documents.
            </p>
          </div>

          <div className="relative z-10 space-y-3 my-8">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 border border-white/15 text-xs font-medium">
              <ShieldCheck size={17} className="text-emerald-200 shrink-0" />
              <span>Private per-user workspace with bcrypt & JWT security</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 border border-white/15 text-xs font-medium">
              <Sparkles size={17} className="text-amber-200 shrink-0" />
              <span>Instant AI summaries, red flags & ATS resume audits</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 border border-white/15 text-xs font-medium">
              <Languages size={17} className="text-amber-200 shrink-0" />
              <span>English & Hindi translations with one click</span>
            </div>
          </div>

          <p className="relative z-10 text-[11px] text-teal-100/80 pt-4 border-t border-white/15">
            No credit card required. Delete your documents anytime.
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 xl:p-12 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto">
            <div className="flex lg:hidden items-center justify-center mb-5">
              <div className="w-12 h-12 rounded-2xl bg-brand-mesh text-white flex items-center justify-center shadow-md">
                <Scale size={24} />
              </div>
            </div>

            <div className="text-center lg:text-left mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
                {showVerifyScreen ? 'Verify Your Email' : 'Create Your Account'}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {showVerifyScreen
                  ? 'Enter the 6-digit OTP we emailed you to activate your account.'
                  : 'Register free to analyze contracts & resumes with AI'}
              </p>
            </div>

            {error && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/60 dark:text-red-200 rounded-xl flex items-start gap-2.5 mb-5 text-xs font-semibold">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {!showVerifyScreen ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="form-label text-xs font-semibold uppercase tracking-wide mb-1.5" htmlFor="name">
                    Full Name
                  </label>
                  <div className="relative">
                    <User size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      className="form-input pl-11 pr-4 py-3 text-sm rounded-xl"
                      placeholder="Your full name"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label text-xs font-semibold uppercase tracking-wide mb-1.5" htmlFor="email">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      className="form-input pl-11 pr-4 py-3 text-sm rounded-xl"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label text-xs font-semibold uppercase tracking-wide mb-1.5" htmlFor="password">
                      Password
                    </label>
                    <div className="relative">
                      <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        className="form-input pl-11 pr-10 py-3 text-sm rounded-xl"
                        placeholder="Min 6 chars"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(p => !p)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[var(--text-primary)] bg-transparent p-1"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="form-label text-xs font-semibold uppercase tracking-wide mb-1.5" htmlFor="confirmPassword">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="confirmPassword"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        className="form-input pl-11 pr-4 py-3 text-sm rounded-xl"
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Password Strength Meter */}
                {password && (
                  <div className="space-y-1.5">
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1.5 flex-1 rounded-full transition-all ${
                            strength.score >= lvl ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-[11px] font-semibold ${strength.text}`}>
                      Password strength: {strength.label}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full mt-2 py-3.5 px-5 rounded-xl font-semibold text-sm text-white bg-brand-mesh hover:brightness-110 shadow-lg shadow-teal-900/30 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

                <p className="text-[11px] text-center text-[var(--text-muted)] pt-1">
                  By registering, you agree to our{' '}
                  <Link to="/terms" className="text-teal-700 dark:text-teal-400 hover:underline font-medium">Terms</Link>
                  {' '}and{' '}
                  <Link to="/privacy" className="text-teal-700 dark:text-teal-400 hover:underline font-medium">Privacy Policy</Link>.
                </p>
              </form>
            ) : (
              <div className="text-center py-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300 flex items-center justify-center">
                  <Mail size={32} />
                </div>

                {verifySuccess ? (
                  <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-200 rounded-xl flex items-center gap-2 justify-center font-semibold text-sm">
                    <CheckCircle size={20} />
                    <span>Email verified! Redirecting to login...</span>
                  </div>
                ) : verifyToken ? (
                  <>
                    <p className="text-xs text-[var(--text-secondary)] mb-5 leading-relaxed">
                      Account created successfully! Click below to verify your email instantly in local development mode.
                    </p>
                    <div className="p-3.5 bg-teal-50 text-teal-900 dark:bg-teal-900/30 dark:text-teal-200 rounded-xl mb-5 text-xs border border-teal-200 dark:border-teal-800/60">
                      <p className="font-bold mb-1.5">Development Verification Token</p>
                      <code className="bg-white dark:bg-slate-800 p-2 rounded-lg font-mono select-all block text-center font-semibold text-xs border border-teal-200 dark:border-teal-700 break-all">
                        {verifyToken}
                      </code>
                    </div>
                    <button
                      onClick={handleVerifyNow}
                      className="w-full py-3.5 rounded-xl font-semibold text-sm text-white bg-brand-mesh hover:brightness-110 shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                      disabled={verifying}
                    >
                      {verifying ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        <>
                          Verify Email & Continue <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <form onSubmit={handleVerifyNow} className="space-y-4 text-left">
                    <p className="text-xs text-center text-[var(--text-secondary)] leading-relaxed">
                      We sent a <strong>Welcome email</strong> with a <strong>6-digit verification OTP</strong> to{' '}
                      <strong className="text-[var(--text-primary)]">{registeredEmail}</strong>.
                      <br />
                      <span className="text-[11px] text-[var(--text-muted)]">Check your Spam/Promotions folder if you don&apos;t see it.</span>
                    </p>

                    <div>
                      <label className="form-label text-xs font-semibold uppercase tracking-wide text-center block mb-1.5" htmlFor="otp">
                        6-Digit Verification OTP
                      </label>
                      <input
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className="form-input rounded-xl font-mono text-center font-extrabold text-2xl tracking-[0.45em] py-3.5"
                        placeholder="000000"
                        value={otpInput}
                        onChange={e => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-xl font-semibold text-sm text-white bg-brand-mesh hover:brightness-110 shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      disabled={verifying || otpInput.length !== 6}
                    >
                      {verifying ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Verifying...
                        </>
                      ) : (
                        <>
                          Verify Email & Continue <ArrowRight size={16} />
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <button
                        type="button"
                        onClick={handleResendOTP}
                        disabled={resending}
                        className="font-semibold text-teal-700 dark:text-teal-400 hover:underline bg-transparent cursor-pointer disabled:opacity-50"
                      >
                        {resending ? 'Sending...' : 'Resend OTP'}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-transparent cursor-pointer"
                      >
                        Skip for now →
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="mt-7 pt-5 border-t border-[var(--border)] text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                Already have an account?{' '}
                <Link to="/login" className="text-teal-700 dark:text-teal-400 hover:underline font-bold">
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
