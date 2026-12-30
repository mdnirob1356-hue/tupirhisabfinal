import { useMemo, useState } from 'react';
import { DateTimeStamp } from '../components/DateTimeStamp';
import { ProductThumb } from '../components/ProductThumb';
import {
  formatBanglaDateShort,
  formatMoney,
  getDateGroupLabel,
  toBanglaDigits,
} from '../constants/assets';
import { useStore } from '../context/StoreContext';
import type { StockTransaction, TransactionType } from '../types';

interface HistoryGroup {
  groupId: string;
  dateISO: string;
  dateGroup: string;
  dateShort: string;
  timeLabel: string;
  type: TransactionType;
  staffName: string;
  staffInitials: string;
  items: StockTransaction[];
  totalQty: number;
  totalPrice: number;
}

export function History() {
  const { transactions, deleteTransaction } = useStore();
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState<'all' | TransactionType>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['grp-today-sale']));
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const groupedByDate = useMemo(() => {
    const q = search.trim().toLowerCase();
    const txGroupsMap = new Map<string, HistoryGroup>();
    const orderedGroups: HistoryGroup[] = [];

    for (const tx of transactions) {
      let g = txGroupsMap.get(tx.groupId);
      if (!g) {
        g = {
          groupId: tx.groupId,
          dateISO: tx.dateISO,
          dateGroup: getDateGroupLabel(tx.dateISO),
          dateShort: formatBanglaDateShort(tx.dateISO),
          timeLabel: tx.timeLabel,
          type: tx.type,
          staffName: tx.staffName,
          staffInitials: tx.staffInitials,
          items: [],
          totalQty: 0,
          totalPrice: 0,
        };
        txGroupsMap.set(tx.groupId, g);
        orderedGroups.push(g);
      }
      g.items.push(tx);
      g.totalQty += tx.qty;
      g.totalPrice += tx.price;
    }

    const filtered = orderedGroups.filter((g) => {
      if (activeType !== 'all' && g.type !== activeType) return false;
      if (!q) return true;
      return (
        g.staffName.toLowerCase().includes(q) ||
        g.dateShort.toLowerCase().includes(q) ||
        g.items.some(
          (it) => it.type !== 'বেচা' && it.type !== 'কিনা' && it.code.toLowerCase().includes(q),
        )
      );
    });

    const byDateMap = new Map<string, { dateLabel: string; items: HistoryGroup[] }>();
    for (const g of filtered) {
      let dGroup = byDateMap.get(g.dateISO);
      if (!dGroup) {
        dGroup = { dateLabel: g.dateGroup, items: [] };
        byDateMap.set(g.dateISO, dGroup);
      }
      dGroup.items.push(g);
    }

    return {
      totalCount: filtered.length,
      dates: Array.from(byDateMap.entries()).sort((a, b) => b[0].localeCompare(a[0])),
    };
  }, [transactions, search, activeType]);

  const toggleExpand = (groupId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const filters: { id: 'all' | TransactionType; label: string }[] = [
    { id: 'all', label: 'সবগুলো' },
    { id: 'নেয়া', label: 'নেয়া (+)' },
    { id: 'জমা', label: 'জমা (-)' },
    { id: 'বেচা', label: 'বেচা' },
    { id: 'কিনা', label: 'কিনা' },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            লেনদেন হিস্ট্রি
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            তারিখ, সময় ও প্রোডাক্ট কোডসহ বিস্তারিত রেকর্ড
          </span>
        </div>
        <span className="inline-flex items-center px-gutter-sm py-1 rounded-tag bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[12px] font-medium tabular-nums shrink-0">
          {toBanglaDigits(groupedByDate.totalCount)}টি রেকর্ড
        </span>
      </div>

      <section aria-label="হিস্ট্রি খুঁজুন" className="flex flex-col gap-gutter-sm">
        <div className="relative">
          <span
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="কর্মীর নাম, কোড (PRD-104) বা তারিখ লিখুন..."
            className="w-full h-11 pl-10 pr-3 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary outline-none"
          />
        </div>

        <div className="flex items-center gap-gutter-xs flex-wrap">
          {filters.map((f) => {
            const active = activeType === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveType(f.id)}
                className={`px-gutter-md py-1.5 rounded-tag border border-light-outline-variant font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="বিস্তারিত হিস্ট্রি তালিকা" className="flex flex-col gap-gutter-lg">
        {groupedByDate.dates.length === 0 ? (
          <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant" aria-hidden="true">
              history
            </span>
            <p className="font-body text-[14px] text-light-on-surface-variant">
              এই ফিল্টারে কোনো লেনদেন হিস্ট্রি পাওয়া যায়নি।
            </p>
          </div>
        ) : (
          groupedByDate.dates.map(([dateISO, group]) => (
            <div key={dateISO} className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-[16px] font-semibold text-light-on-surface">
                  {group.dateLabel}
                </span>
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                  {toBanglaDigits(group.items.length)}টি লেনদেন
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {group.items.map((item) => {
                  const isExpanded = expandedIds.has(item.groupId);
                  const badgeClass =
                    item.type === 'নেয়া'
                      ? 'bg-light-primary/10 text-light-primary'
                      : item.type === 'জমা'
                        ? 'bg-light-secondary-container text-light-on-secondary-container'
                        : item.type === 'কিনা'
                          ? 'bg-warning/10 text-warning'
                          : 'bg-light-surface-container text-light-on-surface';
                  const sign = item.type === 'নেয়া' ? '+' : item.type === 'জমা' ? '-' : '';

                  return (
                    <article
                      key={item.groupId}
                      className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm"
                    >
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.groupId)}
                        aria-expanded={isExpanded}
                        className="w-full text-left flex flex-col gap-gutter-sm"
                      >
                        <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant w-full flex-wrap">
                          <DateTimeStamp dateISO={item.dateISO} timeLabel={item.timeLabel} />
                          <span
                            className={`px-gutter-sm py-0.5 rounded-tag border border-light-outline-variant font-label text-[12px] font-medium ${badgeClass}`}
                          >
                            {item.type}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-gutter-md w-full">
                          <div className="flex items-center gap-gutter-sm min-w-0">
                            <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[15px] font-semibold shrink-0">
                              {item.staffInitials}
                            </div>
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="font-title text-[16px] font-semibold text-light-on-surface truncate">
                                {item.staffName}
                              </span>
                              <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums truncate">
                                {item.type === 'বেচা' || item.type === 'কিনা'
                                  ? `${toBanglaDigits(item.items.length)}টি এন্ট্রি • ক্লিক করে দেখুন`
                                  : `${toBanglaDigits(item.items.length)}টি কোড • ক্লিক করে দেখুন`}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <div className="flex flex-col items-end">
                              {(() => {
                                const unitPrices = item.items
                                  .filter((s) => s.qty > 0 && s.price > 0)
                                  .map((s) => Math.round(s.price / s.qty));
                                const uniformUnit =
                                  unitPrices.length === item.items.length &&
                                  unitPrices.length > 0 &&
                                  unitPrices.every((u) => u === unitPrices[0])
                                    ? unitPrices[0]
                                    : 0;
                                return (
                                  <div className="flex items-baseline gap-1 flex-wrap justify-end">
                                    <span className="font-code text-[13px] font-semibold tabular-nums text-light-on-surface whitespace-nowrap">
                                      {sign}
                                      {item.totalQty} টি
                                    </span>
                                    {uniformUnit > 0 && (
                                      <span className="font-label text-[12px] font-medium tabular-nums text-light-on-surface-variant whitespace-nowrap">
                                        ({formatMoney(uniformUnit)} করে)
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                              <span className="font-code text-[12px] font-semibold tabular-nums text-light-primary">
                                মোট {formatMoney(item.totalPrice)}
                              </span>
                            </div>
                            <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant" aria-hidden="true">
                              {isExpanded ? 'expand_less' : 'expand_more'}
                            </span>
                          </div>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant">
                          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
                            {item.type === 'বেচা' || item.type === 'কিনা'
                              ? `বিস্তারিত ${item.type} হিসাব:`
                              : `কোন কোড ও কয়টা ${item.type} হয়েছে:`}
                          </span>
                          {item.items.map((sub) => {
                            const isStandalone = item.type === 'বেচা' || item.type === 'কিনা';
                            return (
                              <div
                                key={sub.id}
                                className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant"
                              >
                                <div className="flex items-center gap-gutter-sm min-w-0">
                                  {isStandalone ? (
                                    <>
                                      <div
                                        className={`w-10 h-10 rounded flex items-center justify-center shrink-0 border ${
                                          item.type === 'কিনা'
                                            ? 'bg-warning/10 border-warning/25 text-warning'
                                            : 'bg-light-surface-container border-light-outline-variant text-light-on-surface'
                                        }`}
                                      >
                                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                          {item.type === 'কিনা' ? 'shopping_cart' : 'point_of_sale'}
                                        </span>
                                      </div>
                                      <span className="font-title text-[14px] font-semibold text-light-on-surface truncate">
                                        {item.type === 'কিনা' ? 'সাধারণ কিনা' : 'সাধারণ বিক্রি'}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <ProductThumb imageKey={sub.imageKey} alt={sub.code} sizeClass="w-10 h-10" />
                                      <span className="px-gutter-sm py-0.5 rounded-tag bg-light-surface-container-lowest border border-light-outline-variant font-code text-[12px] font-semibold text-light-primary">
                                        {sub.code}
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div className="flex items-center gap-gutter-sm shrink-0">
                                  <div className="flex flex-col items-end">
                                    <div className="flex items-baseline gap-1 flex-wrap justify-end">
                                      <span className="font-code text-[13px] font-semibold tabular-nums text-light-on-surface whitespace-nowrap">
                                        {sign}
                                        {sub.qty} টি
                                      </span>
                                      {sub.qty > 0 && sub.price > 0 && (
                                        <span className="font-label text-[12px] font-medium tabular-nums text-light-on-surface-variant whitespace-nowrap">
                                          ({formatMoney(Math.round(sub.price / sub.qty))} করে)
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-code text-[12px] font-semibold tabular-nums text-light-primary">
                                      {formatMoney(sub.price)}
                                    </span>
                                  </div>
                                  {confirmDeleteId === sub.id ? (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          void deleteTransaction(sub.id);
                                          setConfirmDeleteId(null);
                                        }}
                                        className="px-2 py-1 rounded bg-light-error text-light-on-error font-label text-[11px] font-semibold"
                                      >
                                        হ্যাঁ
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-[11px]"
                                      >
                                        না
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(sub.id)}
                                      aria-label={isStandalone ? `${item.type} এন্ট্রি মুছুন` : `${sub.code} মুছুন`}
                                      className="w-7 h-7 rounded bg-light-error-container/70 text-light-on-error-container hover:bg-light-error-container flex items-center justify-center transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                        delete
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
