import { useMemo } from 'react';
import { DateTimeStamp } from '../components/DateTimeStamp';
import { formatMoney, toBanglaDigits } from '../constants/assets';
import { useStore } from '../context/StoreContext';

export function HomeDashboard() {
  const {
    productCodes,
    transactions,
    payments,
    totalStockInHand,
    activeStaffCount,
    todayStats,
    setRoute,
    openDailyEntry,
    dataLoading,
  } = useStore();

  const recentPayments = useMemo(() => payments.slice(0, 3), [payments]);

  const recentTxGroups = useMemo(() => {
    const groups: {
      key: string;
      type: string;
      staffName: string;
      staffInitials: string;
      dateISO: string;
      timeLabel: string;
      codeCount: number;
      totalQty: number;
      totalPrice: number;
      uniformUnit: number | null;
      allHavePrice: boolean;
    }[] = [];

    const map = new Map<string, (typeof groups)[number]>();
    for (const tx of transactions) {
      const txUnit = tx.qty > 0 && tx.price > 0 ? Math.round(tx.price / tx.qty) : 0;
      let existing = map.get(tx.groupId);
      if (!existing) {
        existing = {
          key: tx.groupId,
          type: tx.type,
          staffName: tx.staffName,
          staffInitials: tx.staffInitials,
          dateISO: tx.dateISO,
          timeLabel: tx.timeLabel,
          codeCount: 0,
          totalQty: 0,
          totalPrice: 0,
          uniformUnit: txUnit > 0 ? txUnit : null,
          allHavePrice: txUnit > 0,
        };
        map.set(tx.groupId, existing);
        groups.push(existing);
      } else if (txUnit <= 0 || existing.uniformUnit !== txUnit) {
        existing.allHavePrice = false;
        existing.uniformUnit = null;
      }
      existing.codeCount += 1;
      existing.totalQty += tx.qty;
      existing.totalPrice += tx.price;
    }
    return groups.slice(0, 3);
  }, [transactions]);

  if (dataLoading) {
    return (
      <div className="flex flex-col gap-gutter-lg animate-pulse">
        <div className="h-24 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
        <div className="grid grid-cols-3 gap-gutter-sm">
          <div className="h-20 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
          <div className="h-20 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
          <div className="h-20 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
        </div>
        <div className="h-44 rounded-lg bg-light-surface-container-low border border-light-outline-variant" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <section
          aria-label="মোট হিসাব"
          className="lg:col-span-6 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-lg"
        >
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="w-12 h-12 rounded bg-light-primary/10 border border-light-outline-variant text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                inventory_2
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                কর্মীদের হাতে মোট পণ্য
              </span>
              <div className="flex items-baseline gap-gutter-sm">
                <span className="font-display text-[28px] lg:text-[34px] font-bold leading-tight tracking-tight tabular-nums text-light-on-surface">
                  {totalStockInHand}
                </span>
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                  টি পণ্য
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-gutter-xs shrink-0">
            <span className="inline-flex items-center px-gutter-sm py-1 rounded-tag bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[12px] font-medium tabular-nums">
              {toBanglaDigits(productCodes.length)}টি কোড
            </span>
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
              {toBanglaDigits(activeStaffCount)} জন সক্রিয় কর্মী
            </span>
          </div>
        </section>

        <section
          aria-label="আজকের হিসাব"
          className="lg:col-span-6 grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm items-stretch"
        >
          <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col justify-center gap-gutter-xs">
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
              আজ নেয়া
            </span>
            <span className="font-code text-[14px] lg:text-[16px] font-semibold tabular-nums text-light-primary">
              +{todayStats.issued} টি
            </span>
          </div>
          <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col justify-center gap-gutter-xs">
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
              আজ জমা
            </span>
            <span className="font-code text-[14px] lg:text-[16px] font-semibold tabular-nums text-light-secondary">
              -{todayStats.returned} টি
            </span>
          </div>
          <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col justify-center gap-gutter-xs">
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
              আজ বিক্রি
            </span>
            <span className="font-code text-[14px] lg:text-[16px] font-semibold tabular-nums text-light-on-surface">
              {todayStats.sold} টি
            </span>
          </div>
          <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col justify-center gap-gutter-xs">
            <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
              আজ কিনা
            </span>
            <span className="font-code text-[14px] lg:text-[16px] font-semibold tabular-nums text-warning">
              {todayStats.bought} টি
            </span>
          </div>
        </section>
      </div>

      <section aria-label="দ্রুত কাজ" className="flex flex-col gap-gutter-sm">
        <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
          দ্রুত কাজ (Quick Actions)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <button
            type="button"
            onClick={() => openDailyEntry(0)}
            className="p-gutter-md rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors flex items-center gap-gutter-sm text-left min-h-[64px]"
          >
            <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
              add_box
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[14px] font-semibold truncate">প্রোডাক্ট নেয়া</span>
              <span className="font-label text-[12px] opacity-90 truncate">নতুন এন্ট্রি (+)</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openDailyEntry(1)}
            className="p-gutter-md rounded-lg bg-light-secondary-container text-light-on-secondary-container hover:opacity-90 transition-opacity flex items-center gap-gutter-sm text-left min-h-[64px]"
          >
            <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
              assignment_return
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[14px] font-semibold truncate">প্রোডাক্ট জমা</span>
              <span className="font-label text-[12px] opacity-90 truncate">ফেরত হিসাব (-)</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openDailyEntry(2)}
            className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container transition-colors flex items-center gap-gutter-sm text-left min-h-[64px]"
          >
            <span
              className="material-symbols-outlined text-[22px] text-light-on-surface shrink-0"
              aria-hidden="true"
            >
              point_of_sale
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[14px] font-semibold text-light-on-surface truncate">
                প্রোডাক্ট বেচা
              </span>
              <span className="font-label text-[12px] text-light-on-surface-variant truncate">
                বিক্রি ও টাকা
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openDailyEntry(3)}
            className="p-gutter-md rounded-lg bg-warning/10 border border-warning/30 hover:bg-warning/20 transition-colors flex items-center gap-gutter-sm text-left min-h-[64px]"
          >
            <span
              className="material-symbols-outlined text-[22px] text-warning shrink-0"
              aria-hidden="true"
            >
              shopping_cart
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[14px] font-semibold text-warning truncate">
                প্রোডাক্ট কিনা
              </span>
              <span className="font-label text-[12px] text-light-on-surface-variant truncate">
                ক্রয় ও টাকা
              </span>
            </div>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">
        <section aria-label="কারে কত টাকা দিছি" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              কারে কত টাকা দিছি
            </h2>
            <button
              type="button"
              onClick={() => setRoute('money-ledger')}
              className="font-label text-[12px] font-semibold text-light-primary hover:underline whitespace-nowrap"
            >
              সব দেখুন
            </button>
          </div>

          {recentPayments.length === 0 ? (
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center font-body text-[14px] text-light-on-surface-variant">
              এখনও কোনো টাকা লেনদেন যোগ করা হয়নি।
            </div>
          ) : (
            recentPayments.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setRoute('money-ledger')}
                className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low transition-colors flex flex-col gap-gutter-sm text-left w-full"
              >
                <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant w-full flex-wrap">
                  <DateTimeStamp dateISO={p.dateISO} timeLabel={p.timeLabel} />
                  <span className="font-label text-[12px] font-medium text-light-on-surface-variant shrink-0">
                    {p.type}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm w-full">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[15px] font-semibold shrink-0">
                      {p.staffInitials}
                    </div>
                    <span className="font-title text-[16px] font-semibold text-light-on-surface truncate">
                      {p.staffName}
                    </span>
                  </div>
                  <span className="font-code text-[14px] font-semibold tabular-nums text-light-primary shrink-0">
                    {formatMoney(p.amount)}
                  </span>
                </div>
              </button>
            ))
          )}
        </section>

        <section aria-label="সাম্প্রতিক লেনদেন" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-[16px] font-semibold text-light-on-surface">
              সাম্প্রতিক লেনদেন (হিস্ট্রি)
            </h2>
            <button
              type="button"
              onClick={() => setRoute('history')}
              className="font-label text-[12px] font-semibold text-light-primary hover:underline whitespace-nowrap"
            >
              সব হিস্ট্রি দেখুন
            </button>
          </div>

          {recentTxGroups.length === 0 ? (
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center font-body text-[14px] text-light-on-surface-variant">
              এখনও কোনো পণ্যের লেনদেন এন্ট্রি হয়নি।
            </div>
          ) : (
            recentTxGroups.map((grp) => {
              const badgeClass =
                grp.type === 'নেয়া'
                  ? 'bg-light-primary/10 text-light-primary'
                  : grp.type === 'জমা'
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : grp.type === 'কিনা'
                      ? 'bg-warning/10 text-warning'
                      : 'bg-light-surface-container text-light-on-surface';
              const sign = grp.type === 'নেয়া' ? '+' : grp.type === 'জমা' ? '-' : '';
              return (
                <button
                  key={grp.key}
                  type="button"
                  onClick={() => setRoute('history')}
                  className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low transition-colors flex flex-col gap-gutter-sm text-left w-full"
                >
                  <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant w-full flex-wrap">
                    <DateTimeStamp dateISO={grp.dateISO} timeLabel={grp.timeLabel} />
                    <span
                      className={`px-gutter-sm py-0.5 rounded-tag border border-light-outline-variant font-label text-[12px] font-medium shrink-0 ${badgeClass}`}
                    >
                      {grp.type}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-sm w-full">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[15px] font-semibold shrink-0">
                        {grp.staffInitials}
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-title text-[16px] font-semibold text-light-on-surface truncate">
                          {grp.staffName}
                        </span>
                        <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums truncate">
                          {grp.type === 'বেচা' || grp.type === 'কিনা'
                            ? `${toBanglaDigits(grp.codeCount)}টি এন্ট্রি • ক্লিক করে দেখুন`
                            : `${toBanglaDigits(grp.codeCount)}টি কোড • ক্লিক করে দেখুন`}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <div className="flex flex-col items-end">
                        <div className="flex items-baseline gap-1 flex-wrap justify-end">
                          <span className="font-code text-[13px] font-semibold tabular-nums text-light-on-surface whitespace-nowrap">
                            {sign}
                            {grp.totalQty} টি
                          </span>
                          {grp.allHavePrice && grp.uniformUnit && (
                            <span className="font-label text-[12px] font-medium tabular-nums text-light-on-surface-variant whitespace-nowrap">
                              ({formatMoney(grp.uniformUnit)} করে)
                            </span>
                          )}
                        </div>
                        <span className="font-code text-[12px] font-semibold tabular-nums text-light-primary">
                          মোট {formatMoney(grp.totalPrice)}
                        </span>
                      </div>
                      <span
                        className="material-symbols-outlined text-[18px] text-light-on-surface-variant"
                        aria-hidden="true"
                      >
                        chevron_right
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}
