import { useState } from 'react';
import { createPortal } from 'react-dom';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card' | 'menu-item';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <section
          aria-label="অ্যাপ ইনস্টল"
          className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center gap-gutter-sm"
        >
          <span
            className="material-symbols-outlined text-[22px] text-success shrink-0"
            aria-hidden="true"
          >
            check_circle
          </span>
          <span className="font-label text-[13px] font-semibold text-light-on-surface">
            অ্যাপটি আপনার ডিভাইসে ইনস্টল করা আছে।
          </span>
        </section>
      );
    }
    return null;
  }

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            className="fixed inset-0 z-50 bg-scrim backdrop-blur-xs flex items-end sm:items-center justify-center p-page-margin"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3
                  id="pwa-install-guide-title"
                  className="font-title text-[16px] font-semibold text-light-on-surface"
                >
                  ফোনে অ্যাপ ইনস্টল করুন
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="বন্ধ করুন"
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              {isIOS ? (
                <ol className="flex flex-col gap-gutter-sm font-body text-[14px] text-light-on-surface list-decimal list-inside">
                  <li>Safari ব্রাউজারে এই পাবলিশড লিংকটি খুলুন।</li>
                  <li>
                    নিচের <strong>Share</strong> আইকনে ট্যাপ করুন।
                  </li>
                  <li>
                    <strong>Add to Home Screen</strong> নির্বাচন করে <strong>Add</strong> দিন।
                  </li>
                </ol>
              ) : (
                <ol className="flex flex-col gap-gutter-sm font-body text-[14px] text-light-on-surface list-decimal list-inside">
                  <li>প্রথমে Publish করে পাওয়া লাইভ লিংকটি Android Chrome ব্রাউজারে খুলুন।</li>
                  <li>
                    উপরের ডানদিকের <strong>⋮ (তিন ডট)</strong> মেনুতে ট্যাপ করুন।
                  </li>
                  <li>
                    <strong>Install app</strong> অথবা <strong>Add to Home screen</strong> ট্যাপ করুন।
                  </li>
                </ol>
              )}

              <p className="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant font-body text-[12px] text-light-on-surface-variant leading-relaxed">
                নোট: ওয়েব অ্যাপ থেকে সরাসরি <strong>.apk</strong> ফাইল তৈরি হয় না—উপরের নিয়মে ইনস্টল
                করলে হুবহু অ্যাপের মতোই আইকন ও অফলাইন সাপোর্ট পাবেন। আলাদা <strong>.apk</strong>{' '}
                ফাইল বানাতে চাইলে পাবলিশড লাইভ লিংকটি <strong>PWABuilder</strong>-এ দিয়ে Android APK
                প্যাকেজ করতে পারবেন।
              </p>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full h-10 rounded bg-light-primary text-light-on-primary transition-colors font-label text-[14px] font-semibold"
              >
                ঠিক আছে
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  if (variant === 'menu-item') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowGuide(true);
            }
          }}
          className="flex items-center gap-gutter-md px-gutter-md py-2.5 rounded text-left font-label text-[14px] font-semibold text-light-primary hover:bg-light-primary/10 transition-colors whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[20px] shrink-0 text-light-primary" aria-hidden="true">
            install_mobile
          </span>
          <span className="truncate">অ্যাপ ডাউনলোড / ইনস্টল</span>
        </button>
        {guideModal}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <>
        <section
          aria-label="ফোনে অ্যাপ ইনস্টল"
          className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-0.5 min-w-0">
            <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
              ফোনে অ্যাপ ইনস্টল করুন
            </h3>
            <span className="font-body text-[13px] text-light-on-surface-variant">
              হোম স্ক্রিনে আইকন যোগ করুন এবং ব্রাউজার বার ছাড়াই সরাসরি অ্যাপ হিসেবে ব্যবহার করুন।
            </span>
          </div>

          {isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-md rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                install_mobile
              </span>
              <span>ইনস্টল করুন</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container transition-colors font-label text-[13px] font-semibold text-light-primary whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                install_mobile
              </span>
              <span>ইনস্টল করার নিয়ম</span>
            </button>
          )}
        </section>
        {guideModal}
      </>
    );
  }

  // Compact sidebar button
  if (!isInstallable && !isIOS) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className="w-full min-h-[38px] px-gutter-md rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors flex items-center justify-center gap-gutter-xs font-label text-[13px] font-semibold"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          install_mobile
        </span>
        <span>অ্যাপ ইনস্টল করুন</span>
      </button>
      {guideModal}
    </>
  );
}
