import { type ReactNode } from 'react';
import { PWAInstallButton } from './PWAInstallButton';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../hooks/useTheme';
import type { RouteId } from '../types';

interface NavItem {
  id: RouteId;
  icon: string;
  label: string;
}

const DRAWER_NAV_ITEMS: NavItem[] = [
  { id: 'home', icon: 'home', label: 'হোম ড্যাশবোর্ড' },
  { id: 'staff-stock', icon: 'group', label: 'কর্মী তালিকা (স্টক)' },
  { id: 'staff-manage', icon: 'manage_accounts', label: 'কর্মী ম্যানেজমেন্ট' },
  { id: 'daily-entry', icon: 'add_box', label: 'দৈনিক এন্ট্রি (নেয়া/জমা/বেচা/কিনা)' },
  { id: 'money-ledger', icon: 'payments', label: 'টাকা লেনদেন (কর্মীদের দেয়া)' },
  { id: 'product-codes', icon: 'qr_code_2', label: 'সব প্রোডাক্ট কোড' },
  { id: 'stock-summary', icon: 'inventory_2', label: 'মোট স্টক ও টাকার হিসাব' },
  { id: 'calculator', icon: 'calculate', label: 'ক্যালকুলেটর' },
  { id: 'history', icon: 'history', label: 'হিস্ট্রি (লেনদেন)' },
  { id: 'settings', icon: 'settings', label: 'সেটিংস' },
];

const BOTTOM_TABS: { id: RouteId; icon: string; label: string; match: RouteId[] }[] = [
  { id: 'home', icon: 'home', label: 'হোম', match: ['home'] },
  { id: 'daily-entry', icon: 'add_box', label: 'এন্ট্রি', match: ['daily-entry'] },
  { id: 'calculator', icon: 'calculate', label: 'ক্যালকুলেটর', match: ['calculator'] },
  { id: 'history', icon: 'history', label: 'হিস্ট্রি', match: ['history'] },
];

function BrandLogo({ size = 'w-10 h-10' }: { size?: string }) {
  return (
    <div
      className={`auth-squircle ${size} rounded-[14px] flex items-center justify-center p-1.5 shrink-0`}
    >
      <img
        src="/icon.svg"
        alt="টুপির হিসাব"
        className="w-full h-full object-contain rounded-[8px]"
      />
    </div>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { route, setRoute, user, signOutUser } = useStore();

  return (
    <div className="flex flex-col h-full gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="flex items-center gap-gutter-sm text-left min-w-0"
        >
          <BrandLogo />
          <div className="flex flex-col min-w-0">
            <h2 className="font-headline text-[20px] font-semibold text-light-on-surface leading-tight truncate">
              টুপির হিসাব
            </h2>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">
              ব্যবসার সহজ হিসাব
            </span>
          </div>
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="মেনু বন্ধ করুন"
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>

      <nav aria-label="সাইডবার মেনু" className="flex flex-col gap-gutter-xs flex-1 overflow-y-auto">
        <span className="px-gutter-sm pb-gutter-xs font-label text-[12px] font-medium text-light-on-surface-variant">
          প্রধান পেজসমূহ
        </span>
        {DRAWER_NAV_ITEMS.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`flex items-center gap-gutter-md px-gutter-md py-2.5 rounded text-left font-label text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-light-primary/10 text-light-primary'
                  : 'text-light-on-surface hover:bg-light-surface-container-low'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 text-light-primary ${
                  active ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
        <div className="pt-gutter-xs mt-gutter-xs border-t border-light-outline-variant/60 flex flex-col">
          <PWAInstallButton variant="menu-item" />
        </div>
      </nav>

      {/* Account Footer */}
      <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-xs">
        <div className="flex items-center gap-gutter-sm px-gutter-xs">
          <div className="w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[13px] font-semibold shrink-0">
            {(user?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-[13px] font-semibold text-light-on-surface truncate">
              {user?.displayName || 'ব্যবহারকারী'}
            </span>
            <span className="font-label text-[11px] text-light-on-surface-variant truncate">
              {user?.email}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOutUser()}
          className="w-full min-h-[38px] px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors flex items-center justify-center gap-gutter-xs font-label text-[13px] font-medium"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            logout
          </span>
          <span>লগআউট</span>
        </button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    setRoute,
    openDailyEntry,
    menuOpen,
    setMenuOpen,
    toasts,
    dismissToast,
    user,
    authLoading,
    isOnline,
    hasPendingWrites,
    syncError,
    resendVerificationEmail,
    refreshAuthUser,
  } = useStore();
  const { theme, setTheme } = useTheme();

  const syncBadge = syncError
    ? {
        icon: 'sync_problem',
        label: 'সিংক সমস্যা',
        className:
          'bg-light-error-container text-light-on-error-container border-light-error/30',
        pulse: false,
      }
    : !isOnline
      ? {
          icon: 'cloud_off',
          label: 'অফলাইন',
          className:
            'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
          pulse: false,
        }
      : hasPendingWrites
        ? {
            icon: 'sync',
            label: 'সিংক হচ্ছে',
            className:
              'bg-light-primary/12 text-light-primary border-light-primary/25',
            pulse: true,
          }
        : {
            icon: 'cloud_done',
            label: 'সিংকড',
            className:
              'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
            pulse: false,
          };

  return (
    <div className="relative min-h-screen text-light-on-surface flex overflow-x-clip">
      {/* Subtle Ambient Frosted Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="auth-orb-ring absolute -top-28 -left-24 w-72 h-72 rounded-full opacity-55" />
        <div className="auth-orb-solid absolute top-[22%] -right-24 w-56 h-56 rounded-full opacity-45" />
        <div className="auth-orb-ring absolute -bottom-32 right-[12%] w-64 h-64 rounded-full opacity-45" />
      </div>

      {/* Desktop Persistent Frosted Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest/75 backdrop-blur-xl border-r border-light-outline-variant/60 p-gutter-lg z-30 shadow-sm">
        <SidebarContent />
      </aside>

      {/* Main Column */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-8">
        {/* Sticky Top Frosted Header (respects Android Edge-to-Edge status bar inset) */}
        <header className="sticky top-0 z-20 bg-light-surface-container-lowest/75 backdrop-blur-xl border-b border-light-outline-variant/60 px-page-margin lg:px-gutter-xl pt-[calc(0.75rem+env(safe-area-inset-top))] pb-gutter-md flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="মেনু খুলুন"
              className="lg:hidden auth-squircle inline-flex items-center justify-center w-10 h-10 rounded-xl text-light-on-surface hover:scale-105 transition-transform shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-[20px] font-semibold text-light-on-surface leading-tight truncate">
                টুপির হিসাব
              </h1>
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">
                কর্মী ও প্রোডাক্ট কোড হিসাব
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
            <div
              role="status"
              title={syncError || syncBadge.label}
              aria-label={syncBadge.label}
              className={`inline-flex items-center gap-1 h-8 px-2 sm:px-2.5 rounded-full border font-label text-[11px] font-semibold whitespace-nowrap shrink-0 ${syncBadge.className}`}
            >
              <span
                className={`material-symbols-outlined text-[15px] ${
                  syncBadge.pulse ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                {syncBadge.icon}
              </span>
              <span className="hidden sm:inline">{syncBadge.label}</span>
            </div>

            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'হোয়াইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
              className="auth-squircle inline-flex items-center justify-center w-10 h-10 rounded-xl text-light-on-surface hover:scale-105 transition-transform shrink-0"
            >
              <span
                className="material-symbols-outlined text-[19px] material-symbols-filled"
                aria-hidden="true"
              >
                {theme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openDailyEntry(0)}
              aria-label="এন্ট্রি করুন"
              className="inline-flex items-center gap-gutter-xs h-10 px-3 sm:px-gutter-md rounded-full bg-light-primary text-light-on-primary transition-all shrink-0 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add_box
              </span>
              <span className="font-label text-[12px] font-semibold hidden sm:inline">এন্ট্রি করুন</span>
            </button>
          </div>
        </header>

        {/* Main Content Container */}
        <main className="flex-1 w-full max-w-md lg:max-w-5xl mx-auto px-page-margin lg:px-gutter-xl py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-md">
          {user && !user.emailVerified && (
            <div
              role="alert"
              className="p-gutter-md rounded-lg border border-amber-500/35 bg-amber-500/10 text-light-on-surface flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
            >
              <div className="flex items-start gap-gutter-sm min-w-0">
                <span
                  className="material-symbols-outlined text-[20px] text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  mark_email_unread
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-label text-[13px] font-semibold">
                    ডাটা সেভ করতে ইমেইল ভেরিফাই করুন
                  </span>
                  <span className="font-body text-[12px] text-light-on-surface-variant">
                    আপনার ইনবক্স বা স্প্যাম ফোল্ডারের লিংকে ক্লিক করে নিচে “ভেরিফাই করেছি” চাপুন।
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs shrink-0 flex-wrap">
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void resendVerificationEmail()}
                  className="h-9 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-[12px] font-semibold hover:bg-light-surface-container-low disabled:opacity-60"
                >
                  আবার পাঠান
                </button>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void refreshAuthUser()}
                  className="h-9 px-gutter-md rounded bg-light-primary text-light-on-primary font-label text-[12px] font-semibold disabled:opacity-60"
                >
                  ভেরিফাই করেছি
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Floating Frosted Bottom Navigation Bar (4 Tabs, Edge-to-Edge safe) */}
      <nav
        aria-label="প্রধান মেনু"
        className="lg:hidden fixed bottom-[calc(0.625rem+env(safe-area-inset-bottom))] left-3 right-3 z-20 rounded-[22px] bg-light-surface-container-lowest/85 backdrop-blur-xl border border-light-outline-variant/60 px-gutter-xs py-1.5 grid grid-cols-4 gap-gutter-xs shadow-lg"
      >
        {BOTTOM_TABS.map((tab) => {
          const active = tab.match.includes(route);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoute(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-2xl transition-all min-h-[46px] ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container-low/70'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[21px] ${
                  active ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              <span className="font-label text-[11px] font-semibold whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Slide-Out Frosted Drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="সাইডবার মেনু"
          className="lg:hidden fixed inset-0 z-50 bg-scrim backdrop-blur-xs flex justify-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <aside className="w-80 max-w-[85vw] h-full bg-light-surface-container-lowest/92 backdrop-blur-xl border-r border-light-outline-variant/60 px-gutter-lg pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl">
            <SidebarContent onClose={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 right-4 left-4 sm:left-auto z-50 flex flex-col gap-gutter-xs items-end pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto max-w-sm w-full sm:w-auto px-gutter-lg py-2.5 rounded-lg border flex items-center justify-between gap-gutter-md font-label text-[13px] font-semibold ${
                t.tone === 'error'
                  ? 'bg-light-error-container text-light-on-error-container border-light-error/30'
                  : t.tone === 'info'
                    ? 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant'
                    : 'bg-light-primary text-light-on-primary border-light-primary'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="বার্তা বন্ধ করুন"
                className="opacity-80 hover:opacity-100 shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
