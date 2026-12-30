import { useMemo, useState, type FormEvent } from 'react';
import { DateTimeStamp } from '../components/DateTimeStamp';
import {
  formatBanglaDate,
  formatBanglaDateShort,
  formatMoney,
  getCurrentTimeBangla,
  getDateGroupLabel,
  getOffsetDateISO,
  getTodayISO,
  toBanglaDigits,
} from '../constants/assets';
import { useStore } from '../context/StoreContext';
import type { PaymentEntry, PaymentType } from '../types';

export function MoneyLedger() {
  const { staff, payments, savePayment, deletePayment, setRoute } = useStore();
  const todayISO = getTodayISO();
  const yesterdayISO = getOffsetDateISO(1);
  const twoDaysAgoISO = getOffsetDateISO(2);

  const [activeDate, setActiveDate] = useState<string>(todayISO);
  const [activeFilter, setActiveFilter] = useState<'all' | PaymentType>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentEntry | null>(null);
  const [payEmp, setPayEmp] = useState('');
  const [staffQuery, setStaffQuery] = useState('');
  const [showStaffList, setShowStaffList] = useState(false);
  const [staffError, setStaffError] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payType, setPayType] = useState<PaymentType>('নগদ দেয়া');
  const [payNote, setPayNote] = useState('');
  const [lockedDateISO, setLockedDateISO] = useState(todayISO);
  const [lockedTimeLabel, setLockedTimeLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const matchedStaff = useMemo(() => {
    const q = staffQuery.trim().toLowerCase();
    if (!q) return staff;
    const prefixMatches = staff.filter((s) => s.name.toLowerCase().startsWith(q));
    const containsMatches = staff.filter(
      (s) => !s.name.toLowerCase().startsWith(q) && s.name.toLowerCase().includes(q),
    );
    return [...prefixMatches, ...containsMatches];
  }, [staff, staffQuery]);

  const selectedStaffObj = useMemo(
    () => staff.find((s) => s.id === payEmp) ?? null,
    [staff, payEmp],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((entry) => {
      if (activeDate !== 'all' && entry.dateISO !== activeDate) return false;
      if (activeFilter !== 'all' && entry.type !== activeFilter) return false;
      if (!q) return true;
      return (
        entry.staffName.toLowerCase().includes(q) ||
        entry.type.toLowerCase().includes(q) ||
        entry.note.toLowerCase().includes(q) ||
        formatBanglaDateShort(entry.dateISO).toLowerCase().includes(q)
      );
    });
  }, [payments, activeDate, activeFilter, search]);

  const summary = useMemo(() => {
    const totalPaid = filtered.reduce((s, p) => s + p.amount, 0);
    const cashTotal = filtered
      .filter((p) => p.type === 'নগদ দেয়া')
      .reduce((s, p) => s + p.amount, 0);
    return {
      totalPaid,
      cashTotal,
      otherTotal: totalPaid - cashTotal,
      uniqueStaff: new Set(filtered.map((p) => p.staffId)).size,
    };
  }, [filtered]);

  const grouped = useMemo(() => {
    const map = new Map<string, { dateLabel: string; items: PaymentEntry[]; sum: number }>();
    for (const p of filtered) {
      let g = map.get(p.dateISO);
      if (!g) {
        g = { dateLabel: getDateGroupLabel(p.dateISO), items: [], sum: 0 };
        map.set(p.dateISO, g);
      }
      g.items.push(p);
      g.sum += p.amount;
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const openNewModal = () => {
    setEditingPayment(null);
    setPayEmp('');
    setStaffQuery('');
    setShowStaffList(false);
    setStaffError('');
    setPayAmount('');
    setPayType('নগদ দেয়া');
    setPayNote('');
    setLockedDateISO(getTodayISO());
    setLockedTimeLabel(getCurrentTimeBangla());
    setModalOpen(true);
  };

  const openEditModal = (entry: PaymentEntry) => {
    setEditingPayment(entry);
    setPayEmp(entry.staffId);
    setStaffQuery(entry.staffName);
    setShowStaffList(false);
    setStaffError('');
    setPayAmount(String(entry.amount));
    setPayType(entry.type);
    setPayNote(entry.note);
    setLockedDateISO(entry.dateISO);
    setLockedTimeLabel(entry.timeLabel);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!editingPayment && !payEmp) {
      setStaffError('তালিকা থেকে একজন কর্মীর নাম নির্বাচন করুন');
      setShowStaffList(true);
      return;
    }
    setStaffError('');
    setSaving(true);
    try {
      const ok = await savePayment({
        id: editingPayment?.id,
        staffId: editingPayment ? editingPayment.staffId : payEmp,
        type: payType,
        amount: Number(payAmount) || 0,
        note: payNote,
        dateISO: editingPayment ? editingPayment.dateISO : getTodayISO(),
      });
      if (ok) {
        setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const getBadgeClass = (type: PaymentType) => {
    if (type === 'অগ্রিম দেয়া')
      return 'bg-light-secondary-container text-light-on-secondary-container border-light-outline-variant';
    if (type === 'বিকাশ')
      return 'bg-light-surface-container text-light-on-surface border-light-outline-variant';
    return 'bg-light-primary/10 text-light-primary border-light-outline-variant';
  };

  const summaryLabel =
    activeDate === todayISO
      ? 'আজকে মোট দেয়া হয়েছে'
      : activeDate === 'all'
        ? 'সব তারিখে মোট দেয়া হয়েছে'
        : `${formatBanglaDate(activeDate)}-এ মোট দেয়া`;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            টাকা লেনদেন
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            কারে কত টাকা দিছি তার সম্পূর্ণ হিসাব
          </span>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          disabled={staff.length === 0}
          className="inline-flex items-center gap-gutter-xs h-9 px-gutter-md rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors shrink-0 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
          <span className="font-label text-[12px] font-semibold">টাকা দিন</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section
          aria-label="নির্বাচিত তারিখের দেয়া টাকার হিসাব"
          className="lg:col-span-6 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
                  payments
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">
                  {summaryLabel}
                </span>
                <span className="font-display text-[28px] font-bold tabular-nums text-light-on-surface leading-none">
                  {formatMoney(summary.totalPaid)}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-gutter-xs shrink-0">
              <span className="px-gutter-sm py-0.5 rounded-tag bg-light-surface-container border border-light-outline-variant font-label text-[12px] font-medium text-light-on-surface tabular-nums">
                {toBanglaDigits(filtered.length)}টি এন্ট্রি
              </span>
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                {toBanglaDigits(summary.uniqueStaff)} জন কর্মী
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <div className="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-0.5">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">নগদ দেয়া</span>
              <span className="font-code text-[13px] font-semibold tabular-nums text-light-primary">
                {formatMoney(summary.cashTotal)}
              </span>
            </div>
            <div className="p-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-0.5">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">অগ্রিম ও বিকাশ</span>
              <span className="font-code text-[13px] font-semibold tabular-nums text-light-secondary">
                {formatMoney(summary.otherTotal)}
              </span>
            </div>
          </div>
        </section>

        <section aria-label="তারিখ ও লেনদেন খুঁজুন" className="lg:col-span-6 flex flex-col gap-gutter-sm">
          <div className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <label htmlFor="ledger-date" className="font-label text-[12px] font-medium text-light-on-surface flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                  calendar_today
                </span>
                <span>তারিখ বাছাই করুন</span>
              </label>
              <button
                type="button"
                onClick={() => setActiveDate('all')}
                className={`px-gutter-sm py-1 rounded-tag border border-light-outline-variant font-label text-[12px] font-semibold transition-colors ${
                  activeDate === 'all' ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-low text-light-on-surface'
                }`}
              >
                সব তারিখ
              </button>
            </div>
            <input
              id="ledger-date"
              type="date"
              value={activeDate === 'all' ? '' : activeDate}
              onChange={(e) => setActiveDate(e.target.value || 'all')}
              className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-low font-code text-[13px] tabular-nums text-light-on-surface focus:border-light-primary outline-none"
            />
            <div className="flex items-center gap-gutter-xs flex-wrap">
              {[
                { val: todayISO, label: 'আজ' },
                { val: yesterdayISO, label: 'গতকাল' },
                { val: twoDaysAgoISO, label: formatBanglaDateShort(twoDaysAgoISO) },
              ].map((d) => (
                <button
                  key={d.val}
                  type="button"
                  onClick={() => setActiveDate(d.val)}
                  className={`px-gutter-md py-1 rounded-tag border border-light-outline-variant font-label text-[12px] font-semibold transition-colors ${
                    activeDate === d.val ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="কর্মীর নাম বা নোট লিখুন..."
              className="w-full h-11 pl-10 pr-3 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary outline-none"
            />
          </div>

          <div className="flex items-center gap-gutter-xs flex-wrap">
            {(['all', 'নগদ দেয়া', 'অগ্রিম দেয়া', 'বিকাশ'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveFilter(t)}
                className={`px-gutter-md py-1.5 rounded-tag border border-light-outline-variant font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
                  activeFilter === t ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                {t === 'all' ? 'সবগুলো' : t}
              </button>
            ))}
          </div>
        </section>
      </div>

      <section aria-label="টাকা দেয়ার তালিকা" className="flex flex-col gap-gutter-lg">
        {staff.length === 0 ? (
          <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
            <span className="font-body text-[14px] text-light-on-surface-variant">
              পেমেন্ট যোগ করার আগে কর্মী যোগ করুন।
            </span>
            <button
              type="button"
              onClick={() => setRoute('staff-manage')}
              className="h-9 px-gutter-md rounded bg-light-primary text-light-on-primary font-label text-[12px] font-semibold"
            >
              কর্মী যোগ করুন
            </button>
          </div>
        ) : grouped.length === 0 ? (
          <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant" aria-hidden="true">
              payments
            </span>
            <span className="font-body text-[14px] text-light-on-surface-variant">
              এই তারিখে কোনো টাকার লেনদেন পাওয়া যায়নি
            </span>
          </div>
        ) : (
          grouped.map(([dateISO, group]) => (
            <div key={dateISO} className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-title text-[16px] font-semibold text-light-on-surface">{group.dateLabel}</h3>
                <span className="font-code text-[12px] font-semibold tabular-nums text-light-primary">{formatMoney(group.sum)}</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-sm">
                {group.items.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant flex-wrap">
                      <DateTimeStamp dateISO={entry.dateISO} timeLabel={entry.timeLabel} />
                      <span className={`px-gutter-sm py-0.5 rounded-tag border font-label text-[12px] font-medium shrink-0 ${getBadgeClass(entry.type)}`}>
                        {entry.type}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[15px] font-semibold shrink-0">
                          {entry.staffInitials}
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-title text-[16px] font-semibold text-light-on-surface truncate">
                            {entry.staffName}
                          </span>
                          <span className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">
                            {entry.note}
                          </span>
                        </div>
                      </div>
                      <span className="font-code text-[14px] font-semibold tabular-nums text-light-primary shrink-0">
                        {formatMoney(entry.amount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant/60">
                      {confirmDeleteId === entry.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void deletePayment(entry.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-gutter-sm py-1 rounded-tag bg-light-error text-light-on-error font-label text-[11px] font-semibold"
                          >
                            মুছে ফেলুন
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-gutter-sm py-1 rounded-tag border border-light-outline-variant bg-light-surface-container-lowest font-label text-[11px]"
                          >
                            না
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(entry)}
                            className="px-gutter-sm py-1 rounded-tag border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-label text-[11px] font-semibold"
                          >
                            এডিট
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(entry.id)}
                            className="px-gutter-sm py-1 rounded-tag bg-light-error-container text-light-on-error-container hover:opacity-90 font-label text-[11px] font-semibold"
                          >
                            মুছুন
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-modal-title"
          className="fixed inset-0 z-50 bg-scrim flex items-end sm:items-center justify-center p-page-margin"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <h3 id="payment-modal-title" className="font-title text-[16px] font-semibold text-light-on-surface">
                {editingPayment ? 'পেমেন্ট এডিট করুন' : 'কর্মীকে টাকা দিন'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs relative">
                <label htmlFor="pay-emp-search" className="font-label text-[12px] font-medium text-light-on-surface">
                  কর্মীর নাম খুঁজুন ও নির্বাচন করুন
                </label>
                {editingPayment ? (
                  <div className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center gap-gutter-sm">
                    <div className="w-7 h-7 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[12px] font-semibold shrink-0">
                      {editingPayment.staffInitials}
                    </div>
                    <span className="font-body text-[14px] font-semibold text-light-on-surface truncate">
                      {editingPayment.staffName}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <span className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
                        person_search
                      </span>
                      <input
                        id="pay-emp-search"
                        type="text"
                        autoComplete="off"
                        value={staffQuery}
                        onFocus={() => setShowStaffList(true)}
                        onChange={(e) => {
                          const val = e.target.value;
                          setStaffQuery(val);
                          setShowStaffList(true);
                          setStaffError('');
                          const exact = staff.find((s) => s.name.toLowerCase() === val.trim().toLowerCase());
                          setPayEmp(exact ? exact.id : '');
                        }}
                        placeholder="যেমন: রা / রাকিব / রহিম..."
                        className={`w-full h-11 pl-10 pr-9 rounded border bg-light-surface-container-lowest font-body text-[14px] text-light-on-surface placeholder:text-light-outline focus:border-light-primary outline-none ${
                          staffError ? 'border-light-error' : 'border-light-outline-variant'
                        }`}
                      />
                      {staffQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setStaffQuery('');
                            setPayEmp('');
                            setShowStaffList(true);
                          }}
                          aria-label="নাম মুছুন"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                        </button>
                      )}
                    </div>
                    {selectedStaffObj && !showStaffList && (
                      <div className="flex items-center gap-gutter-xs px-2 py-1 rounded bg-light-primary/10 border border-light-primary/20">
                        <span className="material-symbols-outlined text-[16px] text-light-primary" aria-hidden="true">
                          check_circle
                        </span>
                        <span className="font-label text-[12px] font-semibold text-light-primary">
                          নির্বাচিত: {selectedStaffObj.name}
                        </span>
                      </div>
                    )}
                    {staffError && (
                      <span className="font-label text-[12px] font-medium text-light-error">{staffError}</span>
                    )}
                    {showStaffList && (
                      <div
                        role="listbox"
                        aria-label="মিল থাকা কর্মীদের তালিকা"
                        className="max-h-52 overflow-y-auto rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col divide-y divide-light-outline-variant/60"
                      >
                        {matchedStaff.length === 0 ? (
                          <div className="px-3 py-3 font-body text-[13px] text-light-on-surface-variant text-center">
                            “{staffQuery}” নামে কোনো কর্মী পাওয়া যায়নি
                          </div>
                        ) : (
                          matchedStaff.map((s) => {
                            const isSelected = s.id === payEmp;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setPayEmp(s.id);
                                  setStaffQuery(s.name);
                                  setStaffError('');
                                  setShowStaffList(false);
                                }}
                                className={`w-full px-3 py-2.5 flex items-center justify-between gap-gutter-sm text-left transition-colors ${
                                  isSelected ? 'bg-light-primary/10 text-light-primary' : 'hover:bg-light-surface-container-low text-light-on-surface'
                                }`}
                              >
                                <div className="flex items-center gap-gutter-sm min-w-0">
                                  <div className="w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center font-title text-[12px] font-semibold shrink-0">
                                    {s.initials}
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <span className="font-title text-[14px] font-semibold truncate">{s.name}</span>
                                    {s.address && (
                                      <span className="font-label text-[11px] text-light-on-surface-variant truncate">{s.address}</span>
                                    )}
                                  </div>
                                </div>
                                {isSelected && (
                                  <span className="material-symbols-outlined text-[18px] text-light-primary shrink-0" aria-hidden="true">
                                    check
                                  </span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="pay-amount" className="font-label text-[12px] font-medium text-light-on-surface">
                    টাকার পরিমাণ (৳)
                  </label>
                  <input
                    id="pay-amount"
                    type="number"
                    min={1}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="যেমন: 2000"
                    className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-lowest font-code text-[13px] font-semibold tabular-nums text-light-on-surface focus:border-light-primary outline-none"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="pay-type" className="font-label text-[12px] font-medium text-light-on-surface">
                    ধরন
                  </label>
                  <select
                    id="pay-type"
                    value={payType}
                    onChange={(e) => setPayType(e.target.value as PaymentType)}
                    className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-[14px] text-light-on-surface focus:border-light-primary outline-none"
                  >
                    <option value="নগদ দেয়া">নগদ দেয়া</option>
                    <option value="অগ্রিম দেয়া">অগ্রিম দেয়া</option>
                    <option value="বিকাশ">বিকাশ</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-[12px] font-medium text-light-on-surface flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px] text-light-on-surface-variant" aria-hidden="true">
                    lock
                  </span>
                  <span>তারিখ ও সময় (পরিবর্তনযোগ্য নয়)</span>
                </span>
                <div className="w-full min-h-[44px] px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-low flex items-center justify-between gap-gutter-sm flex-wrap">
                  <DateTimeStamp dateISO={lockedDateISO} timeLabel={lockedTimeLabel || getCurrentTimeBangla()} />
                  <span className="font-label text-[11px] font-medium text-light-on-surface-variant">
                    {editingPayment ? 'মূল সময়' : 'বর্তমান সময়'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="pay-note" className="font-label text-[12px] font-medium text-light-on-surface">
                  নোট (ঐচ্ছিক)
                </label>
                <textarea
                  id="pay-note"
                  rows={2}
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="যেমন: মাল দিছে ১০টা, নিছে ১০টা, টাকা দিছি ২০০০০"
                  className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-[14px] text-light-on-surface focus:border-light-primary outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-11 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold transition-colors disabled:opacity-60"
              >
                {editingPayment ? 'পরিবর্তন সেভ করুন' : 'এন্ট্রি সেভ করুন'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
