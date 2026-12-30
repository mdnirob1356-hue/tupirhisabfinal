import { formatMoney, toBanglaDigits } from '../constants/assets';
import { useStore } from '../context/StoreContext';

export function StockSummary() {
  const {
    totalStockInHand,
    activeStaffCount,
    productCodes,
    financialTotals,
    staffAggregates,
    sellSummaries,
    buySummaries,
    setRoute,
  } = useStore();

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            মোট স্টক ও হিসাব
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            সর্বমোট পণ্য, বিক্রি ও টাকার সারাংশ
          </span>
        </div>
        <span className="inline-flex items-center px-gutter-sm py-1 rounded-tag bg-light-surface-container border border-light-outline-variant font-label text-[12px] font-medium text-light-primary shrink-0">
          আজকের হিসাব
        </span>
      </div>

      <section aria-label="মূল সংখ্যা" className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
        <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">হাতে মোট পণ্য</span>
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-display text-[28px] font-bold tabular-nums text-light-primary">{totalStockInHand}</span>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">টি</span>
          </div>
        </div>
        <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">মোট বিক্রি</span>
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-display text-[28px] font-bold tabular-nums text-light-on-surface">{financialTotals.soldQty}</span>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">টি</span>
          </div>
        </div>
        <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">মোট কিনা</span>
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-display text-[28px] font-bold tabular-nums text-warning">{financialTotals.boughtQty}</span>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">টি</span>
          </div>
        </div>
        <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">মোট প্রোডাক্ট কোড</span>
          <span className="font-headline text-[20px] font-semibold tabular-nums text-light-on-surface">
            {toBanglaDigits(productCodes.length)}টি কোড
          </span>
        </div>
        <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs">
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">সক্রিয় কর্মী</span>
          <span className="font-headline text-[20px] font-semibold tabular-nums text-light-on-surface">
            {toBanglaDigits(activeStaffCount)} জন
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section
          aria-label="টাকার হিসাব"
          className="lg:col-span-5 p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">payments</span>
            <h3 className="font-title text-[16px] font-semibold text-light-on-surface">টাকার হিসাব (৳)</h3>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between py-gutter-xs border-b border-light-outline-variant">
              <span className="font-label text-[14px] font-medium text-light-on-surface-variant">মোট নেয়া (Issue)</span>
              <span className="font-code text-[14px] font-semibold tabular-nums text-light-primary">{formatMoney(financialTotals.issuedValue)}</span>
            </div>
            <div className="flex items-center justify-between py-gutter-xs border-b border-light-outline-variant">
              <span className="font-label text-[14px] font-medium text-light-on-surface-variant">মোট জমা (Return)</span>
              <span className="font-code text-[14px] font-semibold tabular-nums text-light-secondary">{formatMoney(financialTotals.returnedValue)}</span>
            </div>
            <div className="flex items-center justify-between py-gutter-xs border-b border-light-outline-variant">
              <span className="font-label text-[14px] font-medium text-light-on-surface-variant">মোট বিক্রি (Sell)</span>
              <span className="font-code text-[14px] font-semibold tabular-nums text-light-on-surface">{formatMoney(financialTotals.soldValue)}</span>
            </div>
            <div className="flex items-center justify-between py-gutter-xs border-b border-light-outline-variant">
              <span className="font-label text-[14px] font-medium text-light-on-surface-variant">মোট কিনা (Buy)</span>
              <span className="font-code text-[14px] font-semibold tabular-nums text-warning">{formatMoney(financialTotals.boughtValue)}</span>
            </div>
            <div className="flex items-center justify-between pt-gutter-xs">
              <span className="font-title text-[15px] font-semibold text-light-on-surface">কর্মীদের মোট দেয়া টাকা</span>
              <span className="font-code text-[14px] font-semibold tabular-nums text-light-primary">{formatMoney(financialTotals.totalPaid)}</span>
            </div>
          </div>
        </section>

        <section aria-label="কর্মী ভিত্তিক স্টক" className="lg:col-span-7 flex flex-col gap-gutter-sm">
          <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
            কর্মী ভিত্তিক স্টক (নেয়া - জমা)
          </h3>
          {staffAggregates.length === 0 ? (
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center font-body text-[14px] text-light-on-surface-variant">
              এখনও কোনো কর্মী যুক্ত করা হয়নি।
            </div>
          ) : (
            staffAggregates.map((item) => (
              <button
                key={item.staff.id}
                type="button"
                onClick={() => setRoute('staff-stock')}
                className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low transition-colors flex items-center justify-between gap-gutter-sm text-left w-full"
              >
                <div className="flex items-center gap-gutter-md min-w-0">
                  <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[15px] font-semibold shrink-0">
                    {item.staff.initials}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-[16px] font-semibold text-light-on-surface truncate">{item.staff.name}</span>
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums truncate">
                      {toBanglaDigits(item.byCode.length)}টি কোড · পেমেন্ট: {formatMoney(item.paidTotal)}
                    </span>
                  </div>
                </div>
                <span className="px-gutter-md py-1 rounded-tag bg-light-surface-container border border-light-outline-variant font-code text-[13px] font-semibold tabular-nums text-light-primary shrink-0">
                  {item.heldTotal} টি
                </span>
              </button>
            ))
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
        <section aria-label="নামভিত্তিক বিক্রি হিসাব" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h3 className="font-title text-[16px] font-semibold text-light-on-surface">বিক্রি হিসাব (নাম অনুযায়ী)</h3>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">স্টকের সাথে সম্পর্কিত নয়</span>
          </div>
          {sellSummaries.length === 0 ? (
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center font-body text-[14px] text-light-on-surface-variant">
              এখনও কোনো বিক্রির এন্ট্রি হয়নি।
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {sellSummaries.map((s) => (
                <div key={s.name} className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <div className="w-10 h-10 rounded bg-light-surface-container text-light-on-surface flex items-center justify-center font-title text-[14px] font-semibold shrink-0 border border-light-outline-variant">
                      {s.initials}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-[15px] font-semibold text-light-on-surface truncate">{s.name}</span>
                      <span className="font-label text-[12px] text-light-on-surface-variant tabular-nums">
                        {toBanglaDigits(s.qty)} টি · {toBanglaDigits(s.count)}টি এন্ট্রি
                      </span>
                    </div>
                  </div>
                  <span className="px-gutter-md py-1 rounded-tag bg-light-surface-container border border-light-outline-variant font-code text-[13px] font-semibold tabular-nums text-light-on-surface shrink-0">
                    {formatMoney(s.value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-label="নামভিত্তিক কিনা হিসাব" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h3 className="font-title text-[16px] font-semibold text-light-on-surface">কিনা হিসাব (নাম অনুযায়ী)</h3>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">স্টকের সাথে সম্পর্কিত নয়</span>
          </div>
          {buySummaries.length === 0 ? (
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center font-body text-[14px] text-light-on-surface-variant">
              এখনও কোনো কিনার এন্ট্রি হয়নি।
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {buySummaries.map((b) => (
                <div key={b.name} className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <div className="w-10 h-10 rounded bg-warning/10 text-warning flex items-center justify-center font-title text-[14px] font-semibold shrink-0 border border-warning/20">
                      {b.initials}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-[15px] font-semibold text-light-on-surface truncate">{b.name}</span>
                      <span className="font-label text-[12px] text-light-on-surface-variant tabular-nums">
                        {toBanglaDigits(b.qty)} টি · {toBanglaDigits(b.count)}টি এন্ট্রি
                      </span>
                    </div>
                  </div>
                  <span className="px-gutter-md py-1 rounded-tag bg-warning/10 border border-warning/20 font-code text-[13px] font-semibold tabular-nums text-warning shrink-0">
                    {formatMoney(b.value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
