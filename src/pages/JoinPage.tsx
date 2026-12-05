import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  CheckCircle2,
  Globe2,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { COUNTRIES_LIST } from '../data/members';
import { JoinGlobeArt, MemberAvatar } from '../components/illustrations/GuildArtwork';

const AVATAR_CHOICES = ['pranav', 'lunaraven', 'zenith', 'sakuradev', 'devarjun', 'mateosol'];
const INTEREST_PRESETS = [
  'Web Dev',
  'Design',
  'Game Dev',
  'AI / ML',
  'Creative Art',
  'Audio & Music',
  'Open Source',
  'Writing',
];

const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

export const JoinPage: React.FC = () => {
  const { joinGuild, loginDemoUser, supabaseConnected } = useGuild();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES_LIST[0].name);
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_CHOICES[0]);
  const [interestsInput, setInterestsInput] = useState('');
  const [languagesInput, setLanguagesInput] = useState('English');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Web Dev', 'Design']);
  const [isPublic, setIsPublic] = useState(true);

  const [loginHandle, setLoginHandle] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Cloudflare Turnstile CAPTCHA state
  const turnstileRef = useRef<TurnstileInstance | undefined>(undefined);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaMessage, setCaptchaMessage] = useState<string | null>(null);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    turnstileRef.current?.reset();
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const passwordChecks = [
    { ok: password.length >= 12, label: '12+ chars' },
    { ok: /[a-z]/.test(password), label: 'a-z' },
    { ok: /[A-Z]/.test(password), label: 'A-Z' },
    { ok: /[0-9]/.test(password), label: '0-9' },
    { ok: /[^A-Za-z0-9]/.test(password), label: 'symbol' },
  ];
  const isStrongPassword = passwordChecks.every((c) => c.ok);

  const handleStep1Continue = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (supabaseConnected && !isStrongPassword) {
      setFormError(
        'Password must be at least 12 characters with uppercase, lowercase, a number, and a special character.',
      );
      return;
    }
    resetCaptcha();
    setStep(2);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (supabaseConnected && TURNSTILE_SITE_KEY && !captchaToken) {
      setFormError('Please complete the human verification check before creating your account.');
      return;
    }

    setSubmitting(true);

    const countryObj =
      COUNTRIES_LIST.find((c) => c.name === selectedCountry) || COUNTRIES_LIST[0];
    const customTags = interestsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const combined = Array.from(new Set([...selectedTags, ...customTags]));
    const langs = languagesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await joinGuild({
        username: username.trim() || 'NewExplorer',
        email: email.trim(),
        password: password.trim() || undefined,
        captchaToken: captchaToken ?? undefined,
        country: countryObj.name,
        flag: countryObj.flag,
        avatarId: selectedAvatar,
        interests: combined,
        skills: combined.slice(0, 3),
        languages: langs.length ? langs : ['English'],
        isPublic,
      });

      if (!res.ok) {
        setFormError(res.error || 'Could not create account.');
        return;
      }
      if (res.needsEmailConfirmation) {
        setEmailConfirmationSent(true);
        return;
      }
      navigate('/my-base');
    } finally {
      setSubmitting(false);
      resetCaptcha();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const isEmailLogin = supabaseConnected && loginHandle.includes('@');
    if (isEmailLogin && TURNSTILE_SITE_KEY && !captchaToken) {
      setFormError('Please complete the human verification check before signing in.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginDemoUser(
        loginHandle,
        loginPassword || undefined,
        captchaToken ?? undefined,
      );
      if (!res.ok) {
        setFormError(res.error || 'Invalid credentials.');
        return;
      }
      navigate('/my-base');
    } finally {
      setSubmitting(false);
      resetCaptcha();
    }
  };

  const renderTurnstileBox = () => {
    if (!supabaseConnected) return null;

    if (!TURNSTILE_SITE_KEY) {
      return (
        <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE68A] text-xs font-semibold text-[#92400E] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <span>
            Cloudflare Turnstile Site Key (<code>VITE_TURNSTILE_SITE_KEY</code>) is not configured in
            this environment yet. Add your public Site Key to <code>.env.local</code> or GitHub
            Actions Secrets.
          </span>
        </div>
      );
    }

    return (
      <div className="p-3.5 rounded-2xl bg-[#FFFDF8] border-2 border-[#DCE4F0] space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
          <span className="inline-flex items-center gap-1.5 text-[#162447]">
            <ShieldCheck className="w-4 h-4 text-[#185ADB]" /> Human Verification
          </span>
          {captchaToken ? (
            <span className="text-[#16A34A] font-extrabold">Verified ✓</span>
          ) : (
            <span className="text-[#64748B]">Required</span>
          )}
        </div>

        <div className="flex justify-center overflow-hidden">
          <Turnstile
            ref={turnstileRef}
            siteKey={TURNSTILE_SITE_KEY}
            options={{ theme: 'light', size: 'flexible' }}
            onSuccess={(token) => {
              setCaptchaToken(token);
              setCaptchaMessage(null);
            }}
            onExpire={() => {
              setCaptchaToken(null);
              setCaptchaMessage('Verification expired — please verify again.');
            }}
            onTimeout={() => {
              setCaptchaToken(null);
              setCaptchaMessage('Verification timed out — please retry.');
            }}
            onError={() => {
              setCaptchaToken(null);
              setCaptchaMessage('Security check failed to load. Please retry.');
            }}
          />
        </div>

        {captchaMessage && (
          <div className="text-xs font-bold text-[#B91C1C] text-center">{captchaMessage}</div>
        )}
      </div>
    );
  };

  const signupBlockedByCaptcha = Boolean(supabaseConnected && TURNSTILE_SITE_KEY && !captchaToken);
  const loginBlockedByCaptcha = Boolean(
    supabaseConnected && loginHandle.includes('@') && TURNSTILE_SITE_KEY && !captchaToken,
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
      {/* Header Banner */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 mb-7">
        <div>
          <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
            {mode === 'signup' ? 'JOIN THE GUILD' : 'WELCOME BACK'}
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
            {mode === 'signup'
              ? 'Be part of something bigger.'
              : 'Step right back into your base.'}
          </p>
        </div>
        <JoinGlobeArt className="w-36 h-28 sm:w-44 sm:h-36 shrink-0" />
      </div>

      {/* Centered Account Card */}
      <div className="guild-card p-6 sm:p-8 bg-white max-w-xl mx-auto">
        {formError && (
          <div className="mb-4 p-3 rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#B91C1C]">
            {formError}
          </div>
        )}

        {emailConfirmationSent ? (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="w-12 h-12 text-[#22C55E] mx-auto" />
            <h2 className="font-display font-black text-2xl text-[#162447]">
              Confirm Your Email Address
            </h2>
            <p className="text-sm text-[#475569]">
              We sent a verification link to <strong>{email}</strong>. Click the link in your inbox,
              then log in below to enter your Guild Base!
            </p>
            <button
              type="button"
              onClick={() => {
                setEmailConfirmationSent(false);
                setMode('login');
                setLoginHandle(email);
                resetCaptcha();
              }}
              className="guild-pill-btn bg-[#185ADB] text-white px-6 py-3 text-sm border-2 border-[#162447]"
            >
              Go to Log In →
            </button>
          </div>
        ) : mode === 'signup' ? (
          step === 1 ? (
            <form onSubmit={handleStep1Continue} className="space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase text-[#64748B]">
                <span>Step 1 of 2 · Essential Identity</span>
                <span className="text-[#185ADB]">Quick Start</span>
              </div>

              <div className="relative">
                <AtSign className="w-4 h-4 text-[#185ADB] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={32}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
                />
              </div>

              <div className="relative">
                <Mail className="w-4 h-4 text-[#185ADB] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address (kept private)"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
                />
              </div>

              {supabaseConnected && (
                <div className="space-y-2">
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#185ADB] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={12}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create strong password (12+ chars)"
                      className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {passwordChecks.map((c) => (
                      <span
                        key={c.label}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          c.ok
                            ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                            : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                        }`}
                      >
                        {c.ok ? '✓ ' : ''}
                        {c.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="relative">
                <Globe2 className="w-4 h-4 text-[#185ADB] absolute left-4 top-1/2 -translate-y-1/2" />
                <select
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  aria-label="Select your country"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
                >
                  {COUNTRIES_LIST.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full mt-2 guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white py-3.5 text-base border-2 border-[#162447] shadow-[0_4px_0_0_#162447]"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-center text-xs font-semibold text-[#64748B] pt-2">
                Already a member?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    resetCaptcha();
                    setMode('login');
                  }}
                  className="text-[#185ADB] font-extrabold hover:underline cursor-pointer"
                >
                  Log in
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold uppercase text-[#64748B]">
                <button
                  type="button"
                  onClick={() => {
                    resetCaptcha();
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1 text-[#185ADB] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span>Step 2 of 2 · Customize &amp; Verify</span>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase text-[#64748B] mb-2">
                  Choose your explorer avatar
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  {AVATAR_CHOICES.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setSelectedAvatar(av)}
                      className={`p-1 rounded-full transition-all cursor-pointer ${
                        selectedAvatar === av
                          ? 'ring-3 ring-[#185ADB] scale-105'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                      aria-label={`Select avatar ${av}`}
                    >
                      <MemberAvatar avatarId={av} size="md" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="relative mb-2.5">
                  <Sparkles className="w-4 h-4 text-[#FF7A1A] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={interestsInput}
                    onChange={(e) => setInterestsInput(e.target.value)}
                    placeholder="Custom interests or skills (optional)"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_PRESETS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#185ADB] text-white border-[#162447]'
                            : 'bg-[#FDF6E9] text-[#475569] border-[#DCE4F0] hover:border-[#185ADB]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#64748B] mb-1">
                  Languages spoken (for cross-border matching)
                </label>
                <input
                  type="text"
                  value={languagesInput}
                  onChange={(e) => setLanguagesInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border-2 border-[#DCE4F0] text-sm font-semibold bg-[#FFFDF8]"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] text-xs font-semibold text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="accent-[#185ADB] mt-0.5"
                />
                <span>
                  <Shield className="w-3.5 h-3.5 inline mr-1 text-[#185ADB]" />
                  List my profile in the public Member Directory (your email is never shown publicly)
                </span>
              </label>

              {renderTurnstileBox()}

              <button
                type="submit"
                disabled={submitting || signupBlockedByCaptcha}
                className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 text-base border-2 border-[#162447] shadow-[0_4px_0_0_#162447]"
              >
                {submitting
                  ? 'Creating Account...'
                  : signupBlockedByCaptcha
                    ? 'Complete Verification Above'
                    : 'Create Account & Enter Base'}{' '}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <p className="text-sm text-[#475569]">
              Sign in with your email and password, or enter a demo member username (e.g.{' '}
              <strong>LunaRaven</strong>) to preview.
            </p>
            <div className="relative">
              <AtSign className="w-4 h-4 text-[#185ADB] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={loginHandle}
                onChange={(e) => setLoginHandle(e.target.value)}
                placeholder="Email or username"
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
              />
            </div>

            {supabaseConnected && (
              <div className="relative">
                <Lock className="w-4 h-4 text-[#185ADB] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password (required for email sign-in)"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-semibold bg-[#FFFDF8]"
                />
              </div>
            )}

            {loginHandle.includes('@') && renderTurnstileBox()}

            <button
              type="submit"
              disabled={submitting || loginBlockedByCaptcha}
              className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 text-base border-2 border-[#162447] shadow-[0_4px_0_0_#162447]"
            >
              {submitting
                ? 'Signing In...'
                : loginBlockedByCaptcha
                  ? 'Complete Verification Above'
                  : 'Enter My Base'}{' '}
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-center text-xs font-semibold text-[#64748B] pt-2">
              New to Guild Base?{' '}
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  resetCaptcha();
                  setMode('signup');
                  setStep(1);
                }}
                className="text-[#185ADB] font-extrabold hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
