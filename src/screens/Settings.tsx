import { useState } from 'react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { formatBanglaDate, getTodayISO, toBanglaDigits } from '../constants/assets';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../hooks/useTheme';
import type { RouteId } from '../types';

const CALC_HISTORY_KEY = 'tupir-hisab-calc-history';

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const QUICK_LINKS: { id: RouteId; icon: string; title: string; subtitle: string }[] = [
  {
    id: 'staff-manage',
    icon: 'manage_accounts',
    title: 'কর্মী ম্যানেজমেন্ট',
    subtitle: 'কর্মীর নাম, ঠিকানা ও ম্যাপ পিন',
  },
  {
    id: 'product-codes',
    icon: 'qr_code_2',
    title: 'প্রোডাক্ট কোড',
    subtitle: 'টুপির কোড, ছবি ও দর',
  },
  {
    id: 'money-ledger',
    icon: 'payments',
    title: 'টাকা লেনদেন',
    subtitle: 'নগদ, অগ্রিম ও বিকাশ হিসাব',
  },
  {
    id: 'stock-summary',
    icon: 'inventory_2',
    title: 'মোট স্টক ও টাকার হিসাব',
    subtitle: 'সম্পূর্ণ ব্যবসার সারাংশ',
  },
];

export function Settings() {
  const { user, signOutUser, staff, productCodes, transactions, payments, setRoute } = useStore();
  const { theme, setTheme } = useTheme();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmClearCalc, setConfirmClearCalc] = useState(false);

  const handleSelectTheme = (mode: 'light' | 'dark') => {
    setTheme(mode);
    showNotice(mode === 'dark' ? 'ডার্ক মোড চালু হয়েছে' : 'হোয়াইট মোড চালু হয়েছে');
  };

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3000);
  };

  const today = getTodayISO();

  const handleExportTransactions = () => {
    downloadCsv(
      `tupir-hisab-transactions-${today}.csv`,
      ['তারিখ', 'সময়', 'ধরন', 'নাম', 'কোড', 'পরিমাণ', 'মোট টাকা'],
      transactions.map((tx) => [
        tx.dateISO,
        tx.timeLabel,
        tx.type,
        tx.staffName,
        tx.type === 'বেচা' ? 'সাধারণ বিক্রি' : tx.type === 'কিনা' ? 'সাধারণ কিনা' : tx.code,
        tx.qty,
        tx.price,
      ]),
    );
    showNotice('লেনদেনের CSV ফাইল ডাউনলোড হয়েছে');
  };

  const handleExportPayments = () => {
    downloadCsv(
      `tupir-hisab-payments-${today}.csv`,
      ['তারিখ', 'সময়', 'কর্মীর নাম', 'মাধ্যম', 'টাকা', 'মন্তব্য'],
      payments.map((p) => [p.dateISO, p.timeLabel, p.staffName, p.type, p.amount, p.note]),
    );
    showNotice('টাকা লেনদেনের CSV ফাইল ডাউনলোড হয়েছে');
  };

  const handleExportStaff = () => {
    downloadCsv(
      `tupir-hisab-staff-${today}.csv`,
      ['নাম', 'ঠিকানা', 'অবস্থা', 'অক্ষাংশ', 'দ্রাঘিমাংশ'],
      staff.map((s) => [s.name, s.address, s.active ? 'সক্রিয়' : 'বিরতি', s.lat, s.lng]),
    );
    showNotice('কর্মী তালিকার CSV ফাইল ডাউনলোড হয়েছে');
  };

  const handleExportCodes = () => {
    downloadCsv(
      `tupir-hisab-codes-${today}.csv`,
      ['কোড', 'নাম', 'নির্ধারিত দর'],
      productCodes.map((c) => [c.code, c.name, c.defaultPrice]),
    );
    showNotice('প্রোডাক্ট কোডের CSV ফাইল ডাউনলোড হয়েছে');
  };

  const handleClearCalcHistory = () => {
    try {
      localStorage.removeItem(CALC_HISTORY_KEY);
      setConfirmClearCalc(false);
      showNotice('ক্যালকুলেটর হিস্ট্রি মুছে ফেলা হয়েছে');
    } catch {
      setConfirmClearCalc(false);
      showNotice('ক্যালকুলেটর হিস্ট্রি মোছা যায়নি');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-gutter-sm flex-wrap">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            সেটিংস
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            অ্যাকাউন্ট, ডেটা ব্যাকআপ ও অ্যাপ ব্যবস্থাপনা
          </span>
        </div>
        {notice && (
          <div
            role="status"
            className="px-gutter-md py-1.5 rounded bg-light-primary text-light-on-primary font-label text-[12px] font-semibold"
          >
            {notice}
          </div>
        )}
      </div>

      {/* Account Card */}
      <section
        aria-label="অ্যাকাউন্ট তথ্য"
        className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <div className="flex items-center gap-gutter-md min-w-0">
          <div className="w-12 h-12 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[18px] font-semibold shrink-0">
            {(user?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <h3 className="font-title text-[16px] font-semibold text-light-on-surface truncate">
              {user?.displayName || 'ব্যবহারকারী'}
            </h3>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">
              {user?.email}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors font-label text-[13px] font-semibold whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            logout
          </span>
          <span>লগআউট করুন</span>
        </button>
      </section>

      {/* Theme Mode Selector */}
      <section
        aria-label="থিম মোড"
        className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
            থিম ও ডিসপ্লে মোড
          </h3>
          <span className="font-body text-[13px] text-light-on-surface-variant">
            আপনার সুবিধামতো হোয়াইট (লাইট) অথবা ডার্ক মোড নির্বাচন করুন।
          </span>
        </div>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            aria-pressed={theme === 'light'}
            onClick={() => handleSelectTheme('light')}
            className={`min-h-[48px] px-gutter-md rounded border flex items-center justify-center gap-gutter-sm font-label text-[14px] font-semibold transition-colors ${
              theme === 'light'
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              light_mode
            </span>
            <span>হোয়াইট মোড</span>
          </button>

          <button
            type="button"
            aria-pressed={theme === 'dark'}
            onClick={() => handleSelectTheme('dark')}
            className={`min-h-[48px] px-gutter-md rounded border flex items-center justify-center gap-gutter-sm font-label text-[14px] font-semibold transition-colors ${
              theme === 'dark'
                ? 'bg-light-primary text-light-on-primary border-light-primary'
                : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              dark_mode
            </span>
            <span>ডার্ক মোড</span>
          </button>
        </div>
      </section>

      {/* Install App Card */}
      <PWAInstallButton variant="card" />

      {/* Data Counts Summary */}
      <section aria-label="হিসাবের সারাংশ" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            মোট কর্মী
          </span>
          <span className="font-code text-[18px] font-semibold tabular-nums text-light-on-surface">
            {toBanglaDigits(staff.length)} জন
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            প্রোডাক্ট কোড
          </span>
          <span className="font-code text-[18px] font-semibold tabular-nums text-light-on-surface">
            {toBanglaDigits(productCodes.length)} টি
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            লেনদেন হিস্ট্রি
          </span>
          <span className="font-code text-[18px] font-semibold tabular-nums text-light-primary">
            {toBanglaDigits(transactions.length)} টি
          </span>
        </div>
        <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            টাকা লেনদেন
          </span>
          <span className="font-code text-[18px] font-semibold tabular-nums text-light-primary">
            {toBanglaDigits(payments.length)} টি
          </span>
        </div>
      </section>

      {/* Quick Management Links */}
      <section aria-label="ব্যবস্থাপনা" className="flex flex-col gap-gutter-sm">
        <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
          দ্রুত ব্যবস্থাপনা
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          {QUICK_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low transition-colors flex items-center justify-between gap-gutter-md text-left"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-10 h-10 rounded bg-light-primary/10 text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {item.icon}
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="font-title text-[15px] font-semibold text-light-on-surface truncate">
                    {item.title}
                  </span>
                  <span className="font-label text-[12px] text-light-on-surface-variant truncate">
                    {item.subtitle}
                  </span>
                </div>
              </div>
              <span
                className="material-symbols-outlined text-[18px] text-light-on-surface-variant shrink-0"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* CSV Backup & Export */}
      <section
        aria-label="ডেটা ব্যাকআপ"
        className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md"
      >
        <div className="flex flex-col gap-gutter-xs">
          <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
            ডেটা ব্যাকআপ (CSV ডাউনলোড)
          </h3>
          <p className="font-body text-[13px] text-light-on-surface-variant">
            আপনার হিসাবের ফাইল Excel বা Google Sheets-এ দেখার জন্য ডাউনলোড করুন।
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            disabled={transactions.length === 0}
            onClick={handleExportTransactions}
            className="h-11 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-gutter-sm font-label text-[13px] font-semibold text-light-on-surface disabled:opacity-50"
          >
            <span className="flex items-center gap-gutter-xs truncate">
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                download
              </span>
              <span>লেনদেন হিস্ট্রি</span>
            </span>
            <span className="font-code text-[12px] tabular-nums text-light-on-surface-variant">
              {toBanglaDigits(transactions.length)}
            </span>
          </button>

          <button
            type="button"
            disabled={payments.length === 0}
            onClick={handleExportPayments}
            className="h-11 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-gutter-sm font-label text-[13px] font-semibold text-light-on-surface disabled:opacity-50"
          >
            <span className="flex items-center gap-gutter-xs truncate">
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                download
              </span>
              <span>টাকা লেনদেন</span>
            </span>
            <span className="font-code text-[12px] tabular-nums text-light-on-surface-variant">
              {toBanglaDigits(payments.length)}
            </span>
          </button>

          <button
            type="button"
            disabled={staff.length === 0}
            onClick={handleExportStaff}
            className="h-11 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-gutter-sm font-label text-[13px] font-semibold text-light-on-surface disabled:opacity-50"
          >
            <span className="flex items-center gap-gutter-xs truncate">
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                download
              </span>
              <span>কর্মী তালিকা</span>
            </span>
            <span className="font-code text-[12px] tabular-nums text-light-on-surface-variant">
              {toBanglaDigits(staff.length)}
            </span>
          </button>

          <button
            type="button"
            disabled={productCodes.length === 0}
            onClick={handleExportCodes}
            className="h-11 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container transition-colors flex items-center justify-between gap-gutter-sm font-label text-[13px] font-semibold text-light-on-surface disabled:opacity-50"
          >
            <span className="flex items-center gap-gutter-xs truncate">
              <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                download
              </span>
              <span>প্রোডাক্ট কোড</span>
            </span>
            <span className="font-code text-[12px] tabular-nums text-light-on-surface-variant">
              {toBanglaDigits(productCodes.length)}
            </span>
          </button>
        </div>
      </section>

      {/* Local Preferences */}
      <section
        aria-label="অ্যাপ পছন্দ"
        className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
      >
        <div className="flex flex-col gap-0.5 min-w-0">
          <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
            ক্যালকুলেটর হিস্ট্রি
          </h3>
          <span className="font-body text-[13px] text-light-on-surface-variant">
            শুধু এই ফোনে/ব্রাউজারে সংরক্ষিত ক্যালকুলেটরের পুরনো হিসাব মুছে ফেলুন।
          </span>
        </div>

        {confirmClearCalc ? (
          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={handleClearCalcHistory}
              className="h-9 px-gutter-md rounded bg-light-error text-light-on-error font-label text-[12px] font-semibold whitespace-nowrap"
            >
              মুছে ফেলুন
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearCalc(false)}
              className="h-9 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-[12px] font-medium whitespace-nowrap"
            >
              বাতিল
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClearCalc(true)}
            className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-md rounded bg-light-error-container text-light-on-error-container hover:opacity-90 transition-opacity font-label text-[13px] font-semibold whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              delete_sweep
            </span>
            <span>হিস্ট্রি মুছুন</span>
          </button>
        )}
      </section>

      {/* About App */}
      <section
        aria-label="অ্যাপ সম্পর্কে"
        className="p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-md flex-wrap"
      >
        <div className="flex flex-col gap-0.5">
          <span className="font-title text-[15px] font-semibold text-light-on-surface">
            টুপির হিসাব
          </span>
          <span className="font-label text-[12px] text-light-on-surface-variant">
            কর্মী ও প্রোডাক্ট কোড ভিত্তিক স্টক ও টাকার হিসাব · {formatBanglaDate(today)}
          </span>
        </div>
        <span className="font-code text-[12px] font-semibold text-light-on-surface-variant">
          v1.0
        </span>
      </section>
    </div>
  );
}
