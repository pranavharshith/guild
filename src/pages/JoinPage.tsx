import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { getRankForXp } from '../data/ranks';
import { COUNTRIES_LIST } from '../data/members';
import { JoinGlobeArt, MemberAvatar } from '../components/illustrations/GuildArtwork';
import { GuildProgressBar, GuildStarSpinner } from '../components/ui/GuildLoaders';

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

const AVATAR_OPTIONS = [
  { id: 'pranav', label: 'Explorer' },
  { id: 'zenith', label: 'Cobalt' },
  { id: 'devarjun', label: 'Amber' },
  { id: 'lunaraven', label: 'Violet' },
  { id: 'sakuradev', label: 'Rose' },
  { id: 'rizwen', label: 'Emerald' },
  { id: 'meera', label: 'Sunset' },
  { id: 'mateosol', label: 'Sky' },
  { id: 'elenav', label: 'Marigold' },
  { id: 'kai', label: 'Indigo' },
];

const INTEREST_OPTIONS = [
  'Web Apps',
  'UI/UX Design',
  'Game Dev',
  'Open Source',
  'Climate Tech',
  'AI & ML',
  'Community Building',
  '3D & Illustration',
  'Writing & Docs',
  'Mentorship',
];

const SKILL_OPTIONS = [
  'TypeScript',
  'React',
  'Python',
  'Figma',
  'Design Systems',
  'Rust',
  'Game Design',
  'Cloud & DevOps',
  'Technical Writing',
  'Product Strategy',
];

function evaluatePassword(pw: string) {
  return {
    minLength: pw.length >= 12,
    hasUpper: /[A-Z]/.test(pw),
    hasLower: /[a-z]/.test(pw),
    hasNumber: /[0-9]/.test(pw),
    hasSpecial: /[^A-Za-z0-9]/.test(pw),
  };
}

function isStrongPassword(checks: ReturnType<typeof evaluatePassword>): boolean {
  return (
    checks.minLength &&
    checks.hasUpper &&
    checks.hasLower &&
    checks.hasNumber &&
    checks.hasSpecial
  );
}

const PasswordRequirements: React.FC<{ checks: ReturnType<typeof evaluatePassword> }> = ({ checks }) => (
  <div className="mt-2.5 flex flex-wrap gap-1.5">
    {[
      { ok: checks.minLength, label: '12+ chars' },
      { ok: checks.hasUpper, label: 'Uppercase A–Z' },
      { ok: checks.hasLower, label: 'Lowercase a–z' },
      { ok: checks.hasNumber, label: 'Number 0–9' },
      { ok: checks.hasSpecial, label: 'Symbol !@#$' },
    ].map((rule) => (
      <span
        key={rule.label}
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
          rule.ok
            ? 'bg-[#DCFCE7] text-[#15803D] border-[#22C55E]'
            : 'bg-[#F8FAFC] text-[#64748B] border-[#DCE4F0]'
        }`}
      >
        <CheckCircle2 className="w-3 h-3" /> {rule.label}
      </span>
    ))}
  </div>
);

interface TurnstileBoxProps {
  widgetId: string;
  retryNonce: number;
  requiredLabel: string;
  turnstileRef: React.RefObject<TurnstileInstance | null>;
  turnstileOptions: {
    theme: 'light';
    size: 'flexible';
    appearance: 'always';
    retry: 'auto';
  };
  captchaToken: string | null;
  captchaError: string | null;
  widgetReady: boolean;
  onWidgetLoad: () => void;
  onSuccess: (token: string) => void;
  onExpire: () => void;
  onTimeout: () => void;
  onUnsupported: () => void;
  onError: () => void;
  onRetry: () => void;
}

const TurnstileBox: React.FC<TurnstileBoxProps> = ({
  widgetId,
  retryNonce,
  requiredLabel,
  turnstileRef,
  turnstileOptions,
  captchaToken,
  captchaError,
  widgetReady,
  onWidgetLoad,
  onSuccess,
  onExpire,
  onTimeout,
  onUnsupported,
  onError,
  onRetry,
}) => (
  <div
    data-testid="turnstile-container"
    className="rounded-2xl border-2 border-[#DCE4F0] bg-[#F8FAFC] p-3 sm:p-4 space-y-2"
  >
    <div className="flex items-center justify-between text-xs font-extrabold text-[#162447]">
      <span className="inline-flex items-center gap-1.5">
        <ShieldCheck className="w-4 h-4 text-[#185ADB]" /> Human Verification
      </span>
      {captchaToken ? (
        <span className="text-[#15803D]">Verified ✓</span>
      ) : (
        <span className="text-[#64748B]">{requiredLabel}</span>
      )}
    </div>

    {TURNSTILE_SITE_KEY ? (
      <div
        className="pt-1 min-h-[68px]"
        aria-label="Cloudflare Turnstile human verification widget"
        data-turnstile-ready={String(widgetReady)}
      >
        <Turnstile
          key={`${widgetId}-${retryNonce}`}
          id={widgetId}
          ref={turnstileRef}
          siteKey={TURNSTILE_SITE_KEY}
          options={turnstileOptions}
          onWidgetLoad={onWidgetLoad}
          onSuccess={onSuccess}
          onExpire={onExpire}
          onTimeout={onTimeout}
          onUnsupported={onUnsupported}
          onError={onError}
        />
        {!widgetReady && !captchaError && (
          <p className="text-[11px] font-semibold text-[#64748B] mt-1">
            Loading Cloudflare Turnstile verification...
          </p>
        )}
        {captchaError && (
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#DC2626]">{captchaError}</p>
            <button
              type="button"
              onClick={onRetry}
              className="text-xs font-extrabold text-[#185ADB] underline cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    ) : (
      <p className="text-xs text-[#B45309] font-semibold">
        Cloudflare Turnstile site key (`VITE_TURNSTILE_SITE_KEY`) is not configured in this build.
      </p>
    )}
  </div>
);

export const JoinPage: React.FC = () => {
  const {
    currentUser,
    passwordRecoveryMode,
    clearPasswordRecovery,
    joinGuild,
    resendConfirmationEmail,
    loginDemoUser,
    signInWithOAuth,
    enabledOAuthProviders,
    requestPasswordReset,
    completePasswordReset,
    lastError,
    clearError,
    supabaseConnected,
  } = useGuild();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signup' | 'login' | 'reset'>('signup');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [existingEmailConflict, setExistingEmailConflict] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);

  // Signup form fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [countryName, setCountryName] = useState('India');
  const [avatarId, setAvatarId] = useState('pranav');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['Web Apps', 'Open Source']);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['TypeScript', 'React']);
  const [languagesInput, setLanguagesInput] = useState('English');
  const [isPublic, setIsPublic] = useState(true);
  const [showCustomize, setShowCustomize] = useState(false);

  // Login & Reset form fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);

  // Cloudflare Turnstile CAPTCHA state
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [widgetReady, setWidgetReady] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  const turnstileOptions = useMemo(
    () => ({
      theme: 'light' as const,
      size: 'flexible' as const,
      appearance: 'always' as const,
      retry: 'auto' as const,
    }),
    [],
  );

  const passwordChecks = useMemo(() => evaluatePassword(password), [password]);
  const recoveryPasswordChecks = useMemo(
    () => evaluatePassword(newRecoveryPassword),
    [newRecoveryPassword],
  );
  const isPasswordValid = isStrongPassword(passwordChecks);
  const isRecoveryPasswordValid = isStrongPassword(recoveryPasswordChecks);

  const selectedCountry = useMemo(
    () => COUNTRIES_LIST.find((c) => c.name === countryName) || { name: countryName, flag: '🌍' },
    [countryName],
  );

  const switchMode = (nextMode: 'signup' | 'login' | 'reset', prefillEmail?: string) => {
    setMode(nextMode);
    setErrorMsg(null);
    clearError();
    setExistingEmailConflict(null);
    setCaptchaToken(null);
    setCaptchaError(null);
    setWidgetReady(false);
    if (prefillEmail) {
      if (nextMode === 'login') setLoginEmail(prefillEmail);
      if (nextMode === 'reset') setResetEmail(prefillEmail);
    }
  };

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaError(null);
    setWidgetReady(false);
    setRetryNonce((n) => n + 1);
    turnstileRef.current?.reset();
  };

  const toggleChip = (item: string, list: string[], setter: (next: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else if (list.length < 5) {
      setter([...list, item]);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    clearError();
    setExistingEmailConflict(null);

    if (username.trim().length < 2) {
      setErrorMsg('Please choose a username of at least 2 characters.');
      return;
    }
    if (!email.trim().includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!isPasswordValid) {
      setErrorMsg(
        'Please use a stronger password (at least 12 characters with uppercase, lowercase, number, and special character).',
      );
      return;
    }
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setErrorMsg('Please complete the Cloudflare Turnstile verification check before creating your account.');
      return;
    }

    setSubmitting(true);
    const parsedLanguages = languagesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await joinGuild({
      username: username.trim(),
      email: email.trim(),
      password,
      captchaToken: captchaToken || undefined,
      country: selectedCountry.name,
      flag: selectedCountry.flag,
      avatarId,
      interests: selectedInterests.length > 0 ? selectedInterests : ['Open Source'],
      skills: selectedSkills.length > 0 ? selectedSkills : ['Collaboration'],
      languages: parsedLanguages.length > 0 ? parsedLanguages : ['English'],
      isPublic,
    });
    setSubmitting(false);

    if (!res.ok) {
      resetCaptcha();
      if (res.existingAccount) {
        setExistingEmailConflict(email.trim());
      }
      setErrorMsg(res.error || 'Could not create your Guild Base account. Please try again.');
      return;
    }

    if (res.needsEmailConfirmation) {
      setConfirmationEmail(email.trim());
      resetCaptcha();
      return;
    }

    navigate('/my-base');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    clearError();
    setExistingEmailConflict(null);

    if (!loginEmail.trim().includes('@')) {
      setErrorMsg('Please enter your account email address.');
      return;
    }
    if (!loginPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setErrorMsg('Please complete the Cloudflare Turnstile verification check before signing in.');
      return;
    }

    setSubmitting(true);
    const res = await loginDemoUser(loginEmail.trim(), loginPassword, captchaToken || undefined);
    setSubmitting(false);

    if (!res.ok) {
      resetCaptcha();
      setErrorMsg(res.error || 'Could not sign in. Please check your credentials.');
      return;
    }

    navigate('/my-base');
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    clearError();

    if (!resetEmail.trim().includes('@')) {
      setErrorMsg('Please enter your account email address.');
      return;
    }
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setErrorMsg('Please complete the Cloudflare Turnstile verification check before requesting a reset link.');
      return;
    }

    setSubmitting(true);
    const res = await requestPasswordReset(resetEmail.trim(), captchaToken || undefined);
    setSubmitting(false);

    if (!res.ok) {
      resetCaptcha();
      setErrorMsg(res.error || 'Could not send password reset email.');
      return;
    }

    setResetSentEmail(resetEmail.trim());
    resetCaptcha();
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    clearError();

    if (!isRecoveryPasswordValid) {
      setErrorMsg(
        'Please choose a stronger password (at least 12 characters with uppercase, lowercase, number, and special character).',
      );
      return;
    }

    setSubmitting(true);
    const res = await completePasswordReset(newRecoveryPassword);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not update your password. Please request a fresh reset link.');
      return;
    }

    navigate('/my-base');
  };

  // Password recovery screen triggered from email recovery link
  if (passwordRecoveryMode) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div className="guild-brutal-card p-6 sm:p-8 bg-white space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#DBEAFE] border-2 border-[#162447] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-[#185ADB]" />
            </div>
            <div>
              <h1 className="font-display font-black text-2xl text-[#162447]">Set a New Password</h1>
              <p className="text-xs font-semibold text-[#64748B]">
                Choose a strong 12+ character password to complete recovery and enter Guild Base.
              </p>
            </div>
          </div>

          {(errorMsg || lastError) && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-[#FEF2F2] border-2 border-[#EF4444] text-sm font-bold text-[#991B1B] flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg || lastError}</span>
            </div>
          )}

          <form onSubmit={handleCompleteRecovery} className="space-y-4">
            <div>
              <label
                htmlFor="recovery-password"
                className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
              >
                New Password (12+ characters) *
              </label>
              <div className="relative">
                <input
                  id="recovery-password"
                  type={showRecoveryPassword ? 'text' : 'password'}
                  required
                  minLength={12}
                  autoComplete="new-password"
                  value={newRecoveryPassword}
                  onChange={(e) => setNewRecoveryPassword(e.target.value)}
                  placeholder="Enter a strong new password"
                  className="w-full pl-4 pr-11 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                />
                <button
                  type="button"
                  onClick={() => setShowRecoveryPassword((v) => !v)}
                  aria-label={showRecoveryPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#162447] cursor-pointer"
                >
                  {showRecoveryPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <PasswordRequirements checks={recoveryPasswordChecks} />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting || !isRecoveryPasswordValid}
                className="flex-1 guild-pill-btn bg-[#185ADB] hover:bg-[#1447B8] disabled:opacity-50 text-white border-2 border-[#162447] py-3 text-sm font-black shadow-[0_3px_0_#162447] justify-center"
              >
                {submitting ? (
                  <>
                    <GuildStarSpinner size="xs" label="Saving Password" /> Saving Password...
                  </>
                ) : (
                  'Save Password & Enter My Base →'
                )}
              </button>
              <button
                type="button"
                onClick={clearPasswordRecovery}
                className="guild-pill-btn bg-[#FFFDF8] text-[#162447] border-2 border-[#DCE4F0] px-4 py-3 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-16">
        <div className="guild-brutal-card p-8 bg-white text-center space-y-4">
          <div className="flex justify-center">
            <MemberAvatar avatarId={currentUser.avatarId} size="xl" />
          </div>
          <h1 className="font-display font-black text-3xl text-[#162447]">
            Welcome back, {currentUser.username} {currentUser.flag}
          </h1>
          <p className="text-sm sm:text-base text-[#475569]">
            You are already signed in to Guild Base ({getRankForXp(currentUser.xp).name} ·{' '}
            {currentUser.xp.toLocaleString()} XP).
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/my-base"
              className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm inline-flex items-center gap-2"
            >
              Open My Base <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/quests"
              className="guild-pill-btn bg-[#FFD43B] text-[#162447] border-2 border-[#162447] px-6 py-2.5 text-sm"
            >
              Explore Quests
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const turnstileProps = {
    retryNonce,
    turnstileRef,
    turnstileOptions,
    captchaToken,
    captchaError,
    widgetReady,
    onWidgetLoad: () => setWidgetReady(true),
    onSuccess: (token: string) => {
      setCaptchaToken(token);
      setCaptchaError(null);
    },
    onExpire: () => {
      setCaptchaToken(null);
      setCaptchaError('Verification expired. Please complete the check again.');
    },
    onTimeout: () => {
      setCaptchaToken(null);
      setCaptchaError('Verification timed out. Please retry the check.');
    },
    onUnsupported: () => {
      setCaptchaToken(null);
      setCaptchaError('Browser challenge unsupported. Please try another browser.');
    },
    onError: () => {
      setCaptchaToken(null);
      setCaptchaError('Verification challenge could not load. Click retry below.');
    },
    onRetry: resetCaptcha,
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 pb-14 space-y-6">
      {/* Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD43B] border-2 border-[#162447] text-xs font-extrabold text-[#162447]">
            <Sparkles className="w-3.5 h-3.5" /> GLOBAL GUILD PASSPORT
          </div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            {mode === 'signup'
              ? 'JOIN THE GUILD'
              : mode === 'reset'
                ? 'RESET PASSWORD'
                : 'SIGN IN TO GUILD BASE'}
          </h1>
          <p className="text-sm sm:text-base font-medium text-[#475569] max-w-xl">
            Claim your global guild identity, take on real quests, build projects with teammates across borders, and track verified XP.
          </p>
        </div>
        <JoinGlobeArt className="w-40 h-32 sm:w-48 sm:h-36 shrink-0" />
      </div>

      {/* Email confirmation / reset sent state */}
      {confirmationEmail || resetSentEmail ? (
        <div className="guild-brutal-card p-8 bg-white max-w-2xl mx-auto text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#DCFCE7] border-2 border-[#16A34A] flex items-center justify-center">
            <Mail className="w-7 h-7 text-[#15803D]" />
          </div>
          <h2 className="font-display font-black text-2xl text-[#162447]">Check your inbox</h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            {resetSentEmail ? (
              <>
                We sent a password reset link to <strong className="text-[#162447]">{resetSentEmail}</strong>. Open the link from your email to choose a new 12+ character password.
              </>
            ) : (
              <>
                We sent a verification link to <strong className="text-[#162447]">{confirmationEmail}</strong>. Confirm your email to activate your Guild Passport and then sign in.
              </>
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {confirmationEmail && (
              <button
                type="button"
                disabled={resendingEmail}
                onClick={async () => {
                  setResendingEmail(true);
                  const res = await resendConfirmationEmail(confirmationEmail);
                  setResendingEmail(false);
                  setResendStatus(
                    res.ok
                      ? 'Verification email resent! Check your inbox and spam folder.'
                      : res.error || 'Could not resend right now. Try Sign In or wait a minute.',
                  );
                }}
                className="guild-pill-btn bg-[#FFFBEB] text-[#162447] border-2 border-[#F59E0B] px-5 py-2.5 text-sm disabled:opacity-60"
              >
                {resendingEmail ? (
                  <>
                    <GuildStarSpinner size="xs" label="Resending email" /> Resending Email...
                  </>
                ) : (
                  'Resend Verification Email'
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const targetEmail = resetSentEmail || confirmationEmail || '';
                setConfirmationEmail(null);
                setResetSentEmail(null);
                setResendStatus(null);
                switchMode('login', targetEmail);
              }}
              className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm"
            >
              Go to Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmationEmail(null);
                setResetSentEmail(null);
                setResendStatus(null);
              }}
              className="guild-pill-btn bg-[#FFFDF8] text-[#162447] border-2 border-[#DCE4F0] px-5 py-2.5 text-sm"
            >
              Back
            </button>
          </div>
          {resendStatus && (
            <p className="text-xs font-bold text-[#185ADB] pt-1">{resendStatus}</p>
          )}
        </div>
      ) : (
        <div className="max-w-2xl mx-auto">
          {/* Mode Switcher */}
          <div className="flex justify-center gap-2 mb-5">
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`guild-pill-btn px-6 py-2.5 text-sm border-2 ${
                mode === 'signup'
                  ? 'bg-[#185ADB] text-white border-[#162447] shadow-[0_3px_0_#162447]'
                  : 'bg-white text-[#162447] border-[#DCE4F0]'
              }`}
            >
              <UserPlus className="w-4 h-4" /> New Member Sign Up
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`guild-pill-btn px-6 py-2.5 text-sm border-2 ${
                mode === 'login' || mode === 'reset'
                  ? 'bg-[#185ADB] text-white border-[#162447] shadow-[0_3px_0_#162447]'
                  : 'bg-white text-[#162447] border-[#DCE4F0]'
              }`}
            >
              <Lock className="w-4 h-4" /> Sign In
            </button>
          </div>

          <div className="guild-brutal-card p-4 sm:p-8 bg-white space-y-5">
            {!supabaseConnected && (
              <div className="p-3.5 rounded-2xl bg-[#FEF2F2] border-2 border-[#EF4444] text-xs font-bold text-[#991B1B] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Backend configuration (`VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`) is missing in this build environment. Authentication requires a connected Supabase project.
                </span>
              </div>
            )}

            {mode !== 'reset' && (enabledOAuthProviders.github || enabledOAuthProviders.google) && (
              <div className="space-y-2.5 pb-4 border-b border-[#EEF2F7]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {enabledOAuthProviders.github && (
                    <button
                      type="button"
                      onClick={() => void signInWithOAuth('github')}
                      className="guild-pill-btn bg-[#162447] hover:bg-[#0F172A] text-white py-2.5 px-4 text-xs font-extrabold border-2 border-[#162447]"
                    >
                      Continue with GitHub
                    </button>
                  )}
                  {enabledOAuthProviders.google && (
                    <button
                      type="button"
                      onClick={() => void signInWithOAuth('google')}
                      className="guild-pill-btn bg-[#FFFDF8] hover:bg-[#EFF6FF] text-[#162447] py-2.5 px-4 text-xs font-extrabold border-2 border-[#DCE4F0]"
                    >
                      Continue with Google
                    </button>
                  )}
                </div>
                <div className="text-center text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  or continue with email &amp; Turnstile
                </div>
              </div>
            )}

            {(errorMsg || lastError) && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-[#FEF2F2] border-2 border-[#EF4444] text-sm font-bold text-[#991B1B] space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg || lastError}</span>
                </div>
                {existingEmailConflict && (
                  <div className="flex flex-wrap gap-2 pl-6">
                    <button
                      type="button"
                      onClick={() => switchMode('login', existingEmailConflict)}
                      className="px-3 py-1 rounded-full bg-white border border-[#EF4444] text-xs font-extrabold text-[#162447] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      Sign In Instead →
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('reset', existingEmailConflict)}
                      className="px-3 py-1 rounded-full bg-[#185ADB] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Reset Password
                    </button>
                  </div>
                )}
                {mode === 'login' && (errorMsg || lastError || '').toLowerCase().includes('email not confirmed') && loginEmail.trim() && (
                  <div className="pl-6">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await resendConfirmationEmail(loginEmail.trim());
                        if (res.ok) {
                          setConfirmationEmail(loginEmail.trim());
                          setErrorMsg(null);
                        } else if (res.error) {
                          setErrorMsg(res.error);
                        }
                      }}
                      className="px-3 py-1 rounded-full bg-white border border-[#EF4444] text-xs font-extrabold text-[#162447] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      Resend Confirmation Email →
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === 'signup' ? (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="join-username"
                      className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
                    >
                      Guild Handle *
                    </label>
                    <input
                      id="join-username"
                      type="text"
                      required
                      minLength={2}
                      maxLength={32}
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Choose a username"
                      className="w-full px-4 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="join-country"
                      className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
                    >
                      Country *
                    </label>
                    <select
                      id="join-country"
                      autoComplete="country-name"
                      value={countryName}
                      onChange={(e) => setCountryName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-bold text-[#162447] bg-[#FFFDF8]"
                    >
                      {COUNTRIES_LIST.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.flag} {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="join-email"
                    className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="join-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="join-password"
                    className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
                  >
                    Password (12+ characters) *
                  </label>
                  <div className="relative">
                    <input
                      id="join-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={12}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong 12+ character password"
                      className="w-full pl-4 pr-11 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#162447] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <PasswordRequirements checks={passwordChecks} />
                </div>

                {/* Optional Avatar & Interests customization */}
                <div className="rounded-2xl border-2 border-[#E2E8F0] bg-[#FFFDF8] p-4">
                  <button
                    type="button"
                    onClick={() => setShowCustomize((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-extrabold uppercase tracking-wide text-[#162447] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <MemberAvatar avatarId={avatarId} size="sm" />
                      Customize Avatar, Skills &amp; Visibility (Optional)
                    </span>
                    {showCustomize ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {showCustomize && (
                    <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-4">
                      <div>
                        <div className="text-xs font-extrabold text-[#162447] mb-2">Choose Passport Avatar</div>
                        <div className="grid grid-cols-5 gap-2">
                          {AVATAR_OPTIONS.map((av) => (
                            <button
                              key={av.id}
                              type="button"
                              onClick={() => setAvatarId(av.id)}
                              className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                                avatarId === av.id
                                  ? 'border-[#185ADB] bg-[#EFF6FF]'
                                  : 'border-[#DCE4F0] bg-white hover:border-[#94A3B8]'
                              }`}
                            >
                              <MemberAvatar avatarId={av.id} size="sm" />
                              <span className="text-[10px] font-bold text-[#162447]">{av.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-extrabold text-[#162447] mb-1.5">
                          Interests (up to 5)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {INTEREST_OPTIONS.map((item) => {
                            const active = selectedInterests.includes(item);
                            return (
                              <button
                                key={item}
                                type="button"
                                onClick={() => toggleChip(item, selectedInterests, setSelectedInterests)}
                                className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#185ADB] text-white border-[#162447]'
                                    : 'bg-white text-[#475569] border-[#DCE4F0]'
                                }`}
                              >
                                {item}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-extrabold text-[#162447] mb-1.5">
                          Skills (up to 5)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SKILL_OPTIONS.map((item) => {
                            const active = selectedSkills.includes(item);
                            return (
                              <button
                                key={item}
                                type="button"
                                onClick={() => toggleChip(item, selectedSkills, setSelectedSkills)}
                                className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#FF7A1A] text-white border-[#162447]'
                                    : 'bg-white text-[#475569] border-[#DCE4F0]'
                                }`}
                              >
                                {item}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="join-languages"
                          className="block text-xs font-extrabold text-[#162447] mb-1"
                        >
                          Languages (comma-separated)
                        </label>
                        <input
                          id="join-languages"
                          type="text"
                          value={languagesInput}
                          onChange={(e) => setLanguagesInput(e.target.value)}
                          placeholder="English, Japanese, Spanish"
                          className="w-full px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs font-medium bg-white"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs font-bold text-[#162447] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isPublic}
                          onChange={(e) => setIsPublic(e.target.checked)}
                          className="accent-[#185ADB] w-4 h-4"
                        />
                        Show my profile in the public Member Directory
                      </label>
                    </div>
                  )}
                </div>

                <TurnstileBox
                  widgetId="cf-turnstile-signup"
                  requiredLabel="Required before submission"
                  {...turnstileProps}
                />

                {submitting && (
                  <GuildProgressBar
                    compact
                    label="Creating your Guild Passport and syncing profile..."
                  />
                )}

                <button
                  type="submit"
                  disabled={submitting || (Boolean(TURNSTILE_SITE_KEY) && !captchaToken)}
                  className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#1447B8] disabled:opacity-50 disabled:cursor-not-allowed text-white border-2 border-[#162447] py-3.5 text-base font-black shadow-[0_4px_0_#162447] justify-center"
                >
                  {submitting ? (
                    <>
                      <GuildStarSpinner size="xs" label="Creating Account" /> Creating Account...
                    </>
                  ) : (
                    'Create Account →'
                  )}
                </button>
              </form>
            ) : mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-extrabold uppercase tracking-wide text-[#162447]"
                    >
                      Password *
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('reset', loginEmail)}
                      className="text-xs font-extrabold text-[#185ADB] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-4 pr-11 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#162447] cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <TurnstileBox
                  widgetId="cf-turnstile-login"
                  requiredLabel="Required to sign in"
                  {...turnstileProps}
                />

                {submitting && (
                  <GuildProgressBar
                    compact
                    label="Signing in and syncing your Guild Passport..."
                  />
                )}

                <button
                  type="submit"
                  disabled={submitting || (Boolean(TURNSTILE_SITE_KEY) && !captchaToken)}
                  className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#1447B8] disabled:opacity-50 disabled:cursor-not-allowed text-white border-2 border-[#162447] py-3.5 text-base font-black shadow-[0_4px_0_#162447] justify-center"
                >
                  {submitting ? (
                    <>
                      <GuildStarSpinner size="xs" label="Signing In" /> Signing In...
                    </>
                  ) : (
                    'Sign In →'
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <p className="text-xs sm:text-sm text-[#475569]">
                  Enter your account email address and complete Turnstile verification to receive a password reset link.
                </p>

                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-extrabold uppercase tracking-wide text-[#162447] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-[#FFFDF8]"
                  />
                </div>

                <TurnstileBox
                  widgetId="cf-turnstile-reset"
                  requiredLabel="Required to send reset email"
                  {...turnstileProps}
                />

                {submitting && (
                  <GuildProgressBar
                    compact
                    label="Requesting password reset link for your account..."
                  />
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={submitting || (Boolean(TURNSTILE_SITE_KEY) && !captchaToken)}
                    className="flex-1 guild-pill-btn bg-[#185ADB] hover:bg-[#1447B8] disabled:opacity-50 disabled:cursor-not-allowed text-white border-2 border-[#162447] py-3.5 text-sm font-black shadow-[0_4px_0_#162447] justify-center"
                  >
                    {submitting ? (
                      <>
                        <GuildStarSpinner size="xs" label="Sending Link" /> Sending Link...
                      </>
                    ) : (
                      'Send Reset Link →'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('login', resetEmail)}
                    className="guild-pill-btn bg-[#FFFDF8] text-[#162447] border-2 border-[#DCE4F0] px-5 py-3 text-sm"
                  >
                    Back to Sign In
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
