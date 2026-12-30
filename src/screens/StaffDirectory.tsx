import { useMemo, useState } from 'react';
import { ProductThumb } from '../components/ProductThumb';
import { formatMoney, toBanglaDigits } from '../constants/assets';
import { useStore } from '../context/StoreContext';

export function StaffDirectory() {
  const { staffAggregates, openDailyEntry, setRoute } = useStore();
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(
    staffAggregates[0]?.staff.id ?? null,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staffAggregates;
    return staffAggregates.filter(
      (s) =>
        s.staff.name.toLowerCase().includes(q) ||
        s.staff.address.toLowerCase().includes(q) ||
        s.byCode.some((c) => c.code.toLowerCase().includes(q)),
    );
  }, [staffAggregates, search]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            কর্মী তালিকা (স্টক)
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            কার হাতে কোন কোডের কত পিস পণ্য আছে
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRoute('staff-manage')}
          className="inline-flex items-center gap-gutter-xs h-9 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low transition-colors font-label text-[12px] font-semibold whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">manage_accounts</span>
          <span>ম্যানেজমেন্ট</span>
        </button>
      </div>

      <label className="relative flex items-center">
        <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-[18px] pointer-events-none" aria-hidden="true">
          search
        </span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="কর্মীর নাম বা প্রোডাক্ট কোড খুঁজুন..."
          className="w-full h-11 pl-10 pr-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] placeholder:text-light-outline focus:border-light-primary outline-none"
        />
      </label>

      {filtered.length === 0 ? (
        <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant" aria-hidden="true">search_off</span>
          <p className="font-body text-[14px] text-light-on-surface-variant">কোনো কর্মী পাওয়া যায়নি।</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-start">
          {filtered.map((item) => {
            const isOpen = expandedId === item.staff.id;
            return (
              <article
                key={item.staff.id}
                className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : item.staff.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-gutter-md text-left"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    {item.staff.photoUrl ? (
                      <img
                        src={item.staff.photoUrl}
                        alt={item.staff.name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded object-cover border border-light-outline-variant shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[16px] font-semibold shrink-0">
                        {item.staff.initials}
                      </div>
                    )}
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-center gap-gutter-xs flex-wrap">
                        <span className="font-title text-[16px] font-semibold text-light-on-surface truncate">
                          {item.staff.name}
                        </span>
                        <span
                          className={`px-gutter-sm py-0.5 rounded-tag border border-light-outline-variant font-label text-[11px] font-medium ${
                            item.staff.active ? 'bg-light-primary/10 text-light-primary' : 'bg-light-surface-container text-light-on-surface-variant'
                          }`}
                        >
                          {item.staff.active ? 'সক্রিয়' : 'বিরতি'}
                        </span>
                      </div>
                      <span className="font-label text-[12px] text-light-on-surface-variant tabular-nums">
                        {toBanglaDigits(item.byCode.length)}টি কোড · দেয়া {formatMoney(item.paidTotal)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <span className="px-gutter-md py-1 rounded-tag bg-light-surface-container border border-light-outline-variant font-code text-[13px] font-semibold tabular-nums text-light-primary">
                      {item.heldTotal} টি
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant" aria-hidden="true">
                      {isOpen ? 'expand_less' : 'expand_more'}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                    {item.byCode.length === 0 ? (
                      <p className="font-body text-[13px] text-light-on-surface-variant py-2">
                        এই কর্মীর হাতে বর্তমানে কোনো কোড-ভিত্তিক পণ্য নেই।
                      </p>
                    ) : (
                      item.byCode.map((c) => (
                        <div
                          key={c.code}
                          className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant"
                        >
                          <div className="flex items-center gap-gutter-sm min-w-0">
                            <ProductThumb imageKey={c.imageKey} alt={c.code} sizeClass="w-9 h-9" />
                            <span className="font-code text-[12px] font-semibold text-light-primary">{c.code}</span>
                          </div>
                          <span className="font-code text-[13px] font-semibold tabular-nums text-light-on-surface">
                            {c.qty} টি
                          </span>
                        </div>
                      ))
                    )}
                    <div className="flex items-center gap-gutter-xs pt-gutter-xs">
                      <button
                        type="button"
                        onClick={() => openDailyEntry(0)}
                        className="flex-1 h-9 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-[12px] font-semibold"
                      >
                        পণ্য দিন (+)
                      </button>
                      <button
                        type="button"
                        onClick={() => openDailyEntry(1)}
                        className="flex-1 h-9 rounded bg-light-secondary-container text-light-on-secondary-container hover:opacity-90 transition-opacity font-label text-[12px] font-semibold"
                      >
                        জমা নিন (-)
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
