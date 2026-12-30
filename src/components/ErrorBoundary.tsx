import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'অপ্রত্যাশিত একটি ত্রুটি ঘটেছে।',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = 'কোনো একটি সমস্যা হয়েছে। অনুগ্রহ করে পেজটি আবার লোড করুন।';
      if (this.state.message.includes('permission')) {
        friendly = 'এই তথ্য দেখার বা পরিবর্তনের অনুমতি পাওয়া যায়নি।';
      } else if (this.state.message.includes('Quota')) {
        friendly = 'আজকের ডাটাবেজ সীমা শেষ হয়ে গেছে। আগামীকাল আবার চেষ্টা করুন।';
      }

      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-gutter-lg">
          <div className="max-w-md w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <div className="w-12 h-12 rounded-lg bg-light-error-container text-light-on-error-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                error
              </span>
            </div>
            <h1 className="font-headline text-[20px] font-semibold text-light-on-surface">
              দুঃখিত, সমস্যা হয়েছে
            </h1>
            <p className="font-body text-[14px] text-light-on-surface-variant">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-gutter-lg rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-[14px] font-semibold"
            >
              আবার লোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
