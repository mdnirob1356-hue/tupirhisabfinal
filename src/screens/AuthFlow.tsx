import { useEffect, useState, type FormEvent } from 'react';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../hooks/useTheme';
import { isNativeCapacitor } from '../utils/platform';

type AuthStage = 'onboarding' | 'loading' | 'login';

interface OnboardingSlide {
  icon: string;
  title: string;
  description: string;
  badge: string;
}

const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    icon: 'inventory_2',
    badge: 'স্টক ও এন্ট্রি',
    title: 'টুপির সব হিসাব এক জায়গায়',
    description: 'কর্মী ও প্রোডাক্ট কোড ধরে নেয়া, জমা, বেচা ও কিনা এন্ট্রি রাখুন সহজেই।',
  },
  {
    icon: 'payments',
    badge: 'কর্মী ও টাকা',
    title: 'কারে কত পণ্য ও টাকা তাৎক্ষণিক দেখুন',
    description: 'নগদ, অগ্রিম ও বিকাশ পেমেন্ট এবং প্রতিটি কর্মীর হাতে থাকা স্টক সাথে সাথেই হিসাব হয়।',
  },
  {
    icon: 'cloud_done',
    badge: 'অফলাইন ও সিংক',
    title: 'ইন্টারনেট ছাড়াও চলে, অনলাইন হলেই সিংক',
    description: 'অফলাইনেও এন্ট্রি সেভ থাকে এবং নেট পেলেই আপনার অ্যাকাউন্টে নিরাপদে আপলোড হয়।',
  },
];

function AmbientOrbs() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="auth-orb-ring absolute -top-24 -left-24 w-64 h-64 rounded-full" />
      <div className="auth-orb-solid absolute top-[28%] -right-20 w-44 h-44 rounded-full" />
      <div className="auth-orb-ring absolute -bottom-28 -left-20 w-60 h-60 rounded-full" />
      <div className="auth-orb-ring absolute -bottom-32 -right-28 w-72 h-72 rounded-full" />
    </div>
  );
}

function BrandSquircle({ size = 'w-28 h-28', pulse = false }: { size?: string; pulse?: boolean }) {
  return (
    <div
      className={`auth-squircle ${size} rounded-[32px] flex items-center justify-center p-4 shrink-0 ${
        pulse ? 'animate-pulse' : ''
      }`}
    >
      <img
        src="/icon.svg"
        alt="টুপির হিসাব"
        className="w-full h-full object-contain rounded-[18px]"
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29a7.17 7.17 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthFlow() {
  const { authLoading, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } =
    useStore();
  const { theme, setTheme } = useTheme();

  const [stage, setStage] = useState<AuthStage>('onboarding');
  const [slideIdx, setSlideIdx] = useState(0);

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'error' | 'success' } | null>(
    null,
  );

  // 1.6s smooth loading transition between Onboarding and Login
  useEffect(() => {
    if (stage !== 'loading') return;
    const timer = window.setTimeout(() => {
      setStage('login');
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const startLoadingToLogin = () => {
    setFeedback(null);
    setStage('loading');
  };

  const handleOnboardingNext = () => {
    if (slideIdx < ONBOARDING_SLIDES.length - 1) {
      setSlideIdx((prev) => prev + 1);
    } else {
      startLoadingToLogin();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const result = isSignUp
      ? await signUpWithEmail(email, password, rememberMe)
      : await signInWithEmail(email, password, rememberMe);
    if (!result.ok && result.message) {
      setFeedback({ text: result.message, tone: 'error' });
    }
  };

  const handleResetPassword = async () => {
    setFeedback(null);
    const result = await resetPassword(email);
    if (result.message) {
      setFeedback({ text: result.message, tone: result.ok ? 'success' : 'error' });
    }
  };

  const activeSlide = ONBOARDING_SLIDES[slideIdx];
  const isNative = isNativeCapacitor();

  return (
    <div className="auth-canvas relative min-h-screen w-full flex flex-col items-center justify-center px-5 pt-[calc(2rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] overflow-x-hidden">
      <AmbientOrbs />

      {/* Top Controls */}
      <div className="absolute top-[calc(1.25rem+env(safe-area-inset-top))] left-5 right-5 z-20 flex items-center justify-between">
        <div>
          {stage === 'login' && (
            <button
              type="button"
              onClick={() => {
                setSlideIdx(0);
                setStage('onboarding');
              }}
              aria-label="অনবোর্ডিংয়ে ফিরে যান"
              className="auth-squircle w-11 h-11 rounded-2xl flex items-center justify-center hover:scale-105 transition-transform"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
          )}
          {stage === 'onboarding' && (
            <button
              type="button"
              onClick={startLoadingToLogin}
              className="auth-subtle-text px-3 py-2 font-label text-[13px] font-semibold hover:opacity-80 transition-opacity"
            >
              স্কিপ
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'হোয়াইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
          className="auth-squircle w-11 h-11 rounded-2xl flex items-center justify-center hover:scale-105 transition-transform"
        >
          <span
            className="material-symbols-outlined text-[20px] material-symbols-filled"
            aria-hidden="true"
          >
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </div>

      {/* STAGE 1: ONBOARDING */}
      {stage === 'onboarding' && (
        <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-7 text-center pt-6">
          <BrandSquircle size="w-28 h-28" />

          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-[30px] font-bold tracking-tight leading-tight">
              টুপির হিসাব
            </h1>
            <p className="auth-subtle-text font-label text-[13px] font-medium tracking-[0.2em]">
              সহজ • দ্রুত • নিরাপদ
            </p>
          </div>

          <div className="auth-squircle w-full rounded-[28px] p-6 flex flex-col items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#2563eb]/12 text-[#2563eb] flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                {activeSlide.icon}
              </span>
            </div>
            <span className="font-label text-[12px] font-semibold tracking-[0.12em] text-[#2563eb]">
              {activeSlide.badge}
            </span>
            <h2 className="font-title text-[20px] font-semibold leading-snug">
              {activeSlide.title}
            </h2>
            <p className="auth-subtle-text font-body text-[14px] leading-relaxed">
              {activeSlide.description}
            </p>
          </div>

          {/* Slide Dots */}
          <div className="flex items-center justify-center gap-2" role="tablist" aria-label="অনবোর্ডিং ধাপ">
            {ONBOARDING_SLIDES.map((slide, idx) => (
              <button
                key={slide.badge}
                type="button"
                role="tab"
                aria-selected={idx === slideIdx}
                aria-label={`ধাপ ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === slideIdx
                    ? 'w-7 bg-[#2563eb]'
                    : 'w-2 bg-slate-400/45 hover:bg-slate-400/70'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleOnboardingNext}
            className="auth-cta relative w-full h-14 rounded-full font-title text-[17px] font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <span>{slideIdx < ONBOARDING_SLIDES.length - 1 ? 'পরবর্তী' : 'শুরু করুন'}</span>
            <span className="absolute right-2.5 w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_forward
              </span>
            </span>
          </button>

          <p className="auth-subtle-text font-label text-[11px] font-medium tracking-[0.18em] pt-2">
            হিসাব • স্টক • সিংক
          </p>
        </div>
      )}

      {/* STAGE 2: 1.6s LOADING TRANSITION */}
      {stage === 'loading' && (
        <div
          className="relative z-10 w-full max-w-xs flex flex-col items-center gap-6 text-center"
          role="status"
          aria-live="polite"
        >
          <BrandSquircle size="w-28 h-28" pulse />
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-[24px] font-bold tracking-tight">টুপির হিসাব</h1>
            <p className="auth-subtle-text font-label text-[13px] font-medium">
              লগইন পেজ প্রস্তুত হচ্ছে...
            </p>
          </div>
          <div className="w-52 h-2 rounded-full bg-slate-400/25 overflow-hidden">
            <div className="animate-auth-progress h-full rounded-full bg-gradient-to-r from-[#0b6ef6] via-[#2563eb] to-[#4f46e5]" />
          </div>
        </div>
      )}

      {/* STAGE 3: FROSTED LOGIN PAGE */}
      {stage === 'login' && (
        <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-6 pt-8">
          <BrandSquircle size="w-24 h-24" />

          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="font-headline text-[30px] font-bold tracking-tight leading-tight">
              {isSignUp ? 'নতুন অ্যাকাউন্ট' : 'স্বাগতম!'}
            </h1>
            <p className="auth-subtle-text font-label text-[14px] font-medium tracking-[0.06em]">
              {isSignUp
                ? 'টুপির হিসাব শুরু করতে নিবন্ধন করুন'
                : 'চালিয়ে যেতে লগইন করুন'}
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="w-full flex flex-col gap-3.5">
            <label className="relative flex items-center">
              <span
                className="material-symbols-outlined absolute left-4 text-[20px] auth-subtle-text pointer-events-none"
                aria-hidden="true"
              >
                person
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ইমেইল ঠিকানা"
                className="auth-input w-full h-13 pl-12 pr-4 rounded-2xl font-body text-[15px] outline-none focus:ring-2 focus:ring-[#2563eb]/40 transition-shadow"
              />
            </label>

            <label className="relative flex items-center">
              <span
                className="material-symbols-outlined absolute left-4 text-[20px] auth-subtle-text pointer-events-none"
                aria-hidden="true"
              >
                lock
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="পাসওয়ার্ড"
                className="auth-input w-full h-13 pl-12 pr-12 rounded-2xl font-body text-[15px] outline-none focus:ring-2 focus:ring-[#2563eb]/40 transition-shadow"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                className="absolute right-3.5 p-1 auth-subtle-text hover:opacity-80"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showPassword ? 'visibility' : 'visibility_off'}
                </span>
              </button>
            </label>

            <div className="flex items-center justify-between gap-2 px-1">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2563eb]"
                />
                <span className="font-label text-[13px] font-medium">মনে রাখুন</span>
              </label>

              {!isSignUp && (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleResetPassword()}
                  className="font-label text-[13px] font-semibold text-[#2563eb] hover:underline disabled:opacity-60"
                >
                  পাসওয়ার্ড ভুলে গেছেন?
                </button>
              )}
            </div>

            {feedback && (
              <div
                role="alert"
                className={`px-3.5 py-2.5 rounded-xl text-[13px] font-label font-medium text-center ${
                  feedback.tone === 'success'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="auth-cta relative w-full h-14 mt-1 rounded-full font-title text-[17px] font-semibold flex items-center justify-center transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <span>
                {authLoading ? 'অপেক্ষা করুন...' : isSignUp ? 'অ্যাকাউন্ট খুলুন' : 'লগইন'}
              </span>
              <span className="absolute right-2.5 w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </button>
          </form>

          {!isNative && (
            <>
              {/* Divider */}
              <div className="w-full flex items-center gap-3 px-2">
                <span className="auth-divider-line flex-1 h-px" />
                <span className="auth-subtle-text font-label text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap">
                  অথবা GOOGLE দিয়ে এগিয়ে যান
                </span>
                <span className="auth-divider-line flex-1 h-px" />
              </div>

              {/* Google Sign-In Squircle Button */}
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void signInWithGoogle()}
                aria-label="Google দিয়ে লগইন করুন"
                className="auth-squircle h-14 px-6 rounded-2xl flex items-center justify-center gap-3 font-label text-[14px] font-semibold hover:scale-[1.02] transition-transform disabled:opacity-60"
              >
                <GoogleIcon />
                <span>Google দিয়ে লগইন</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setIsSignUp((prev) => !prev);
              setFeedback(null);
            }}
            className="auth-subtle-text font-label text-[13px] font-medium hover:underline"
          >
            {isSignUp
              ? 'আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন'
              : 'নতুন ব্যবহারকারী? ইমেইল দিয়ে অ্যাকাউন্ট খুলুন'}
          </button>

          <p className="auth-subtle-text font-label text-[11px] font-medium tracking-[0.18em] pt-1">
            হিসাব • স্টক • সিংক
          </p>
        </div>
      )}

      {/* Subtle corner brand caption */}
      <div
        className="pointer-events-none hidden sm:flex flex-col items-end auth-subtle-text opacity-80 absolute bottom-5 right-6 font-label text-[10px] font-semibold tracking-[0.22em] leading-snug"
        aria-hidden="true"
      >
        <span>সহজ</span>
        <span>ব্যবসার</span>
        <span>হিসাব</span>
        <span className="w-4 h-0.5 bg-current mt-1 rounded-full opacity-50" />
      </div>
    </div>
  );
}
