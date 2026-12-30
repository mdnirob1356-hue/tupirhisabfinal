import { useEffect, useMemo, useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { DateTimeStamp } from '../components/DateTimeStamp';
import { ProductThumb } from '../components/ProductThumb';
import { formatMoney, getTodayISO, IMAGE_PRESETS, toBanglaDigits } from '../constants/assets';
import { useStore } from '../context/StoreContext';
import type { TransactionType } from '../types';

export function DailyEntry() {
  const { staff, productCodes, transactions, dailyEntryTab, addTransaction, setRoute } = useStore();

  const [currentSlide, setCurrentSlide] = useState<number>(dailyEntryTab);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setCurrentSlide(dailyEntryTab);
  }, [dailyEntryTab]);

  const defaultStaffId = staff[0]?.id ?? '';

  const [issueEmp, setIssueEmp] = useState(defaultStaffId);
  const [issueCode, setIssueCode] = useState('');
  const [issueQty, setIssueQty] = useState('10');
  const [issuePrice, setIssuePrice] = useState('');
  const [issueImageKey, setIssueImageKey] = useState('classic_white');

  const [returnEmp, setReturnEmp] = useState(defaultStaffId);
  const [returnCode, setReturnCode] = useState('');
  const [returnQty, setReturnQty] = useState('4');
  const [returnPrice, setReturnPrice] = useState('');

  const [sellName, setSellName] = useState('');
  const [sellQty, setSellQty] = useState('5');
  const [sellPrice, setSellPrice] = useState('');

  const [buyName, setBuyName] = useState('');
  const [buyQty, setBuyQty] = useState('5');
  const [buyPrice, setBuyPrice] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);

  useEffect(() => {
    if (!staff.some((s) => s.id === issueEmp) && staff[0]) setIssueEmp(staff[0].id);
    if (!staff.some((s) => s.id === returnEmp) && staff[0]) setReturnEmp(staff[0].id);
  }, [staff, issueEmp, returnEmp]);

  const todayISO = getTodayISO();
  const todayLogs = useMemo(
    () => transactions.filter((t) => t.dateISO === todayISO),
    [transactions, todayISO],
  );

  const goToSlide = (idx: number) => setCurrentSlide((idx + 4) % 4);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goToSlide(currentSlide + 1);
      else goToSlide(currentSlide - 1);
    }
  };

  const calcTotal = (qtyRaw: string, unitPriceRaw: string) =>
    Math.round(Math.max(0, Number(qtyRaw) || 0) * Math.max(0, Number(unitPriceRaw) || 0));

  const handleSubmit = async (e: FormEvent, type: TransactionType) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (type === 'নেয়া') {
        const qty = Math.max(1, Number(issueQty) || 1);
        const unitPrice = Math.max(0, Number(issuePrice) || 0);
        const ok = await addTransaction({
          type,
          staffId: issueEmp,
          code: issueCode,
          imageKey: issueImageKey,
          qty,
          price: Math.round(qty * unitPrice),
        });
        if (ok) {
          setIssueCode('');
          setIssuePrice('');
        }
      } else if (type === 'জমা') {
        const qty = Math.max(1, Number(returnQty) || 1);
        const unitPrice = Math.max(0, Number(returnPrice) || 0);
        const ok = await addTransaction({
          type,
          staffId: returnEmp,
          code: returnCode,
          qty,
          price: Math.round(qty * unitPrice),
        });
        if (ok) {
          setReturnCode('');
          setReturnPrice('');
        }
      } else if (type === 'বেচা') {
        const qty = Math.max(1, Number(sellQty) || 1);
        const unitPrice = Math.max(0, Number(sellPrice) || 0);
        const ok = await addTransaction({
          type,
          staffId: 'custom_sell',
          customStaffName: sellName,
          code: 'GENERAL',
          qty,
          price: Math.round(qty * unitPrice),
        });
        if (ok) {
          setSellName('');
          setSellPrice('');
        }
      } else {
        const qty = Math.max(1, Number(buyQty) || 1);
        const unitPrice = Math.max(0, Number(buyPrice) || 0);
        const ok = await addTransaction({
          type,
          staffId: 'custom_buy',
          customStaffName: buyName,
          code: 'GENERAL',
          qty,
          price: Math.round(qty * unitPrice),
        });
        if (ok) {
          setBuyName('');
          setBuyPrice('');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickFillPrice = (codeRaw: string, setter: (v: string) => void) => {
    const found = productCodes.find((c) => c.code === codeRaw.trim().toUpperCase());
    if (found && found.defaultPrice > 0) setter(String(found.defaultPrice));
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            দৈনিক এন্ট্রি
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            প্রোডাক্ট নেয়া, জমা, বেচা ও কিনার হিসাব
          </span>
        </div>
        <span className="inline-flex items-center px-gutter-sm py-1 rounded-tag bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[12px] font-medium tabular-nums shrink-0">
          {toBanglaDigits(todayLogs.length)}টি এন্ট্রি
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section
          aria-label="প্রোডাক্ট এন্ট্রি স্লাইডার"
          className="lg:col-span-7 rounded-lg bg-light-surface-container-low border border-light-outline-variant overflow-hidden flex flex-col"
        >
          <div
            className="p-gutter-sm bg-light-surface-container border-b border-light-outline-variant grid grid-cols-2 sm:grid-cols-4 gap-gutter-xs"
            role="tablist"
            aria-label="এন্ট্রির ধরন বাছুন"
          >
            {[
              { idx: 0, label: 'নেয়া (+)', icon: 'add_box', activeClass: 'bg-light-primary text-light-on-primary' },
              { idx: 1, label: 'জমা (-)', icon: 'assignment_return', activeClass: 'bg-light-secondary text-light-on-secondary' },
              { idx: 2, label: 'বেচা', icon: 'point_of_sale', activeClass: 'bg-light-on-surface text-light-surface' },
              { idx: 3, label: 'কিনা', icon: 'shopping_cart', activeClass: 'bg-warning text-white' },
            ].map((t) => (
              <button
                key={t.idx}
                type="button"
                role="tab"
                aria-selected={currentSlide === t.idx}
                onClick={() => goToSlide(t.idx)}
                className={`flex items-center justify-center gap-gutter-xs py-2 px-gutter-xs rounded transition-colors font-label text-[12px] sm:text-[13px] font-semibold whitespace-nowrap ${
                  currentSlide === t.idx
                    ? t.activeClass
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {t.icon}
                </span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div
            className="w-full overflow-hidden"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              className="flex transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {/* Slide 1: নেয়া */}
              <div className="w-full shrink-0 p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                      add_box
                    </span>
                    <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
                      প্রোডাক্ট নেয়া (Issue / +)
                    </h3>
                  </div>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-tag bg-light-primary/10 border border-light-outline-variant text-light-primary font-label text-[12px] font-medium">
                    নেয়া (+)
                  </span>
                </div>

                {staff.length === 0 ? (
                  <div className="p-gutter-lg rounded bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
                    <p className="font-body text-[13px] text-light-on-surface-variant">
                      নেয়া এন্ট্রির আগে কমপক্ষে একজন কর্মী যোগ করুন।
                    </p>
                    <button
                      type="button"
                      onClick={() => setRoute('staff-manage')}
                      className="h-9 px-gutter-md rounded bg-light-primary text-light-on-primary font-label text-[12px] font-semibold"
                    >
                      কর্মী ম্যানেজমেন্টে যান
                    </button>
                  </div>
                ) : (
                  <form className="grid grid-cols-12 gap-gutter-sm items-end" onSubmit={(e) => void handleSubmit(e, 'নেয়া')}>
                    <label className="col-span-12 sm:col-span-6 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কর্মী বাছুন</span>
                      <select
                        value={issueEmp}
                        onChange={(e) => setIssueEmp(e.target.value)}
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] focus:border-light-primary outline-none"
                      >
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="col-span-12 sm:col-span-6 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কোড (Code)</span>
                      <input
                        type="text"
                        required
                        list="product-codes-list"
                        value={issueCode}
                        onChange={(e) => {
                          setIssueCode(e.target.value);
                          const match = productCodes.find((c) => c.code === e.target.value.trim().toUpperCase());
                          if (match) setIssueImageKey(match.imageKey);
                        }}
                        onBlur={() => handleQuickFillPrice(issueCode, setIssuePrice)}
                        placeholder="PRD-312"
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold uppercase placeholder:text-light-outline focus:border-light-primary outline-none"
                      />
                    </label>
                    <label className="col-span-5 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">সংখ্যা</span>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        required
                        value={issueQty}
                        onChange={(e) => setIssueQty(e.target.value)}
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums text-center focus:border-light-primary outline-none"
                      />
                    </label>
                    <label className="col-span-7 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">প্রতি পিসের দাম (৳)</span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={issuePrice}
                        onChange={(e) => setIssuePrice(e.target.value)}
                        placeholder="250"
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums placeholder:text-light-outline focus:border-light-primary outline-none"
                      />
                    </label>
                    {calcTotal(issueQty, issuePrice) > 0 && (
                      <div className="col-span-12 px-gutter-sm py-2 rounded bg-light-surface-container border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                        <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                          মোট হিসাব ({toBanglaDigits(Math.max(1, Number(issueQty) || 0))} × {formatMoney(Number(issuePrice) || 0)})
                        </span>
                        <span className="font-code text-[14px] font-bold tabular-nums text-light-primary">
                          {formatMoney(calcTotal(issueQty, issuePrice))}
                        </span>
                      </div>
                    )}
                    <div className="col-span-12 flex flex-col gap-gutter-sm pt-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                        <button
                          type="button"
                          onClick={() => setShowPhotoPicker((v) => !v)}
                          className="inline-flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container transition-colors"
                        >
                          <ProductThumb imageKey={issueImageKey} alt="নির্বাচিত টুপি" sizeClass="w-7 h-7" />
                          <span className="font-label text-[12px] font-medium text-light-on-surface">পণ্যের ছবি বাছুন</span>
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-lg rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors shrink-0 disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add_task</span>
                          <span className="font-label text-[14px] font-semibold">নেয়া যোগ করুন</span>
                        </button>
                      </div>
                      {showPhotoPicker && (
                        <div className="grid grid-cols-5 gap-gutter-xs p-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant">
                          {IMAGE_PRESETS.map((preset) => (
                            <button
                              key={preset.key}
                              type="button"
                              onClick={() => {
                                setIssueImageKey(preset.key);
                                setShowPhotoPicker(false);
                              }}
                              className={`flex flex-col items-center gap-1 p-1 rounded border transition-colors ${
                                issueImageKey === preset.key ? 'border-light-primary bg-light-primary/5' : 'border-transparent hover:bg-light-surface-container-low'
                              }`}
                            >
                              <ProductThumb imageKey={preset.key} alt={preset.label} sizeClass="w-10 h-10" />
                              <span className="font-label text-[10px] text-light-on-surface-variant truncate w-full text-center">
                                {preset.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </form>
                )}
              </div>

              {/* Slide 2: জমা */}
              <div className="w-full shrink-0 p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-[18px] text-light-secondary" aria-hidden="true">
                      assignment_return
                    </span>
                    <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
                      প্রোডাক্ট জমা (Return / -)
                    </h3>
                  </div>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-tag bg-light-secondary-container text-light-on-secondary-container font-label text-[12px] font-medium">
                    জমা (-)
                  </span>
                </div>
                {staff.length === 0 ? (
                  <div className="p-gutter-lg rounded bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
                    <p className="font-body text-[13px] text-light-on-surface-variant">
                      জমা এন্ট্রির আগে কমপক্ষে একজন কর্মী যোগ করুন।
                    </p>
                    <button
                      type="button"
                      onClick={() => setRoute('staff-manage')}
                      className="h-9 px-gutter-md rounded bg-light-primary text-light-on-primary font-label text-[12px] font-semibold"
                    >
                      কর্মী ম্যানেজমেন্টে যান
                    </button>
                  </div>
                ) : (
                  <form className="grid grid-cols-12 gap-gutter-sm items-end" onSubmit={(e) => void handleSubmit(e, 'জমা')}>
                    <label className="col-span-12 sm:col-span-6 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কর্মী বাছুন</span>
                      <select
                        value={returnEmp}
                        onChange={(e) => setReturnEmp(e.target.value)}
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] focus:border-light-primary outline-none"
                      >
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="col-span-12 sm:col-span-6 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কোড (Code)</span>
                      <input
                        type="text"
                        required
                        list="product-codes-list"
                        value={returnCode}
                        onChange={(e) => setReturnCode(e.target.value)}
                        onBlur={() => handleQuickFillPrice(returnCode, setReturnPrice)}
                        placeholder="PRD-104"
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold uppercase placeholder:text-light-outline focus:border-light-primary outline-none"
                      />
                    </label>
                    <label className="col-span-5 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">সংখ্যা</span>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        required
                        value={returnQty}
                        onChange={(e) => setReturnQty(e.target.value)}
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums text-center focus:border-light-primary outline-none"
                      />
                    </label>
                    <label className="col-span-7 flex flex-col gap-gutter-xs">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant">প্রতি পিসের দাম (৳)</span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={returnPrice}
                        onChange={(e) => setReturnPrice(e.target.value)}
                        placeholder="300"
                        className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums placeholder:text-light-outline focus:border-light-primary outline-none"
                      />
                    </label>
                    {calcTotal(returnQty, returnPrice) > 0 && (
                      <div className="col-span-12 px-gutter-sm py-2 rounded bg-light-surface-container border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                        <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                          মোট হিসাব ({toBanglaDigits(Math.max(1, Number(returnQty) || 0))} × {formatMoney(Number(returnPrice) || 0)})
                        </span>
                        <span className="font-code text-[14px] font-bold tabular-nums text-light-secondary">
                          {formatMoney(calcTotal(returnQty, returnPrice))}
                        </span>
                      </div>
                    )}
                    <div className="col-span-12 flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-lg rounded bg-light-secondary text-light-on-secondary hover:opacity-90 transition-opacity shrink-0 disabled:opacity-60"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">remove_circle_outline</span>
                        <span className="font-label text-[14px] font-semibold">জমা হিসাব করুন</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Slide 3: বেচা */}
              <div className="w-full shrink-0 p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-[18px] text-light-on-surface" aria-hidden="true">
                      point_of_sale
                    </span>
                    <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
                      প্রোডাক্ট বেচা (Sell)
                    </h3>
                  </div>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-tag bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[12px] font-medium">
                    বেচা
                  </span>
                </div>
                <p className="font-label text-[12px] text-light-on-surface-variant bg-light-surface-container border border-light-outline-variant rounded px-gutter-sm py-2">
                  শুধু বিক্রির হিসাব হিসেবে থাকবে — নেয়া বা জমার স্টকে কোনো প্রভাব পড়বে না।
                </p>
                <form className="grid grid-cols-12 gap-gutter-sm items-end" onSubmit={(e) => void handleSubmit(e, 'বেচা')}>
                  <label className="col-span-12 flex flex-col gap-gutter-xs">
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কর্মী / ক্রেতার নাম</span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      list="staff-names-list"
                      value={sellName}
                      onChange={(e) => setSellName(e.target.value)}
                      placeholder="যেমন: রহিম ভাই / ক্রেতার নাম"
                      className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] placeholder:text-light-outline focus:border-light-primary outline-none"
                    />
                  </label>
                  <label className="col-span-5 flex flex-col gap-gutter-xs">
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">সংখ্যা</span>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      required
                      value={sellQty}
                      onChange={(e) => setSellQty(e.target.value)}
                      className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums text-center focus:border-light-primary outline-none"
                    />
                  </label>
                  <label className="col-span-7 flex flex-col gap-gutter-xs">
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">প্রতি পিসের দাম (৳)</span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={sellPrice}
                      onChange={(e) => setSellPrice(e.target.value)}
                      placeholder="300"
                      className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums placeholder:text-light-outline focus:border-light-primary outline-none"
                    />
                  </label>
                  {calcTotal(sellQty, sellPrice) > 0 && (
                    <div className="col-span-12 px-gutter-sm py-2 rounded bg-light-surface-container border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                        মোট হিসাব ({toBanglaDigits(Math.max(1, Number(sellQty) || 0))} × {formatMoney(Number(sellPrice) || 0)})
                      </span>
                      <span className="font-code text-[14px] font-bold tabular-nums text-light-on-surface">
                        {formatMoney(calcTotal(sellQty, sellPrice))}
                      </span>
                    </div>
                  )}
                  <div className="col-span-12 flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-lg rounded bg-light-on-surface text-light-surface hover:opacity-90 transition-opacity shrink-0 disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">shopping_bag</span>
                      <span className="font-label text-[14px] font-semibold">বিক্রি হিসাব করুন</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Slide 4: কিনা */}
              <div className="w-full shrink-0 p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">
                      shopping_cart
                    </span>
                    <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
                      প্রোডাক্ট কিনা (Buy)
                    </h3>
                  </div>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-tag bg-warning/10 border border-warning/25 text-warning font-label text-[12px] font-medium">
                    কিনা
                  </span>
                </div>
                <p className="font-label text-[12px] text-light-on-surface-variant bg-light-surface-container border border-light-outline-variant rounded px-gutter-sm py-2">
                  শুধু কিনার হিসাব হিসেবে থাকবে — নেয়া বা জমার স্টকে কোনো প্রভাব পড়বে না।
                </p>
                <form className="grid grid-cols-12 gap-gutter-sm items-end" onSubmit={(e) => void handleSubmit(e, 'কিনা')}>
                  <label className="col-span-12 flex flex-col gap-gutter-xs">
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কর্মী / বিক্রেতার নাম</span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      list="staff-names-list"
                      value={buyName}
                      onChange={(e) => setBuyName(e.target.value)}
                      placeholder="যেমন: কারখানা / বিক্রেতার নাম"
                      className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] placeholder:text-light-outline focus:border-light-primary outline-none"
                    />
                  </label>
                  <label className="col-span-5 flex flex-col gap-gutter-xs">
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">সংখ্যা</span>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      required
                      value={buyQty}
                      onChange={(e) => setBuyQty(e.target.value)}
                      className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums text-center focus:border-light-primary outline-none"
                    />
                  </label>
                  <label className="col-span-7 flex flex-col gap-gutter-xs">
                    <span className="font-label text-[12px] font-medium text-light-on-surface-variant">প্রতি পিসের দাম (৳)</span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={buyPrice}
                      onChange={(e) => setBuyPrice(e.target.value)}
                      placeholder="250"
                      className="w-full h-11 px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-code text-[13px] font-semibold tabular-nums placeholder:text-light-outline focus:border-light-primary outline-none"
                    />
                  </label>
                  {calcTotal(buyQty, buyPrice) > 0 && (
                    <div className="col-span-12 px-gutter-sm py-2 rounded bg-light-surface-container border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-[12px] font-medium text-light-on-surface-variant tabular-nums">
                        মোট হিসাব ({toBanglaDigits(Math.max(1, Number(buyQty) || 0))} × {formatMoney(Number(buyPrice) || 0)})
                      </span>
                      <span className="font-code text-[14px] font-bold tabular-nums text-warning">
                        {formatMoney(calcTotal(buyQty, buyPrice))}
                      </span>
                    </div>
                  )}
                  <div className="col-span-12 flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-gutter-xs h-10 px-gutter-lg rounded bg-warning text-white hover:opacity-90 transition-opacity shrink-0 disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add_shopping_cart</span>
                      <span className="font-label text-[14px] font-semibold">কিনা হিসাব করুন</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="px-gutter-lg py-gutter-sm bg-light-surface-container border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => goToSlide(currentSlide - 1)}
              aria-label="আগের স্লাইড"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
              <span className="font-label text-[12px] font-medium">আগের</span>
            </button>
            <div className="flex items-center gap-gutter-sm" aria-label="স্লাইড নির্দেশক">
              {[0, 1, 2, 3].map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goToSlide(i)}
                  aria-label={`স্লাইড ${i + 1}`}
                  className={`h-2 rounded-full transition-all duration-200 ${currentSlide === i ? 'w-5 bg-light-primary' : 'w-2 bg-light-outline-variant'}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => goToSlide(currentSlide + 1)}
              aria-label="পরের স্লাইড"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors"
            >
              <span className="font-label text-[12px] font-medium">পরের</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
            </button>
          </div>
        </section>

        <datalist id="product-codes-list">
          {productCodes.map((c) => (
            <option key={c.id} value={c.code}>{c.name}</option>
          ))}
        </datalist>

        <datalist id="staff-names-list">
          {staff.map((s) => (
            <option key={s.id} value={s.name} />
          ))}
        </datalist>

        <section aria-label="সাম্প্রতিক এন্ট্রি" className="lg:col-span-5 flex flex-col gap-gutter-sm">
          <h3 className="font-title text-[16px] font-semibold text-light-on-surface">
            আজকের সাম্প্রতিক এন্ট্রি
          </h3>
          {todayLogs.length === 0 ? (
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center font-body text-[14px] text-light-on-surface-variant">
              আজ এখনও কোনো এন্ট্রি হয়নি।
            </div>
          ) : (
            todayLogs.map((item) => {
              const isStandalone = item.type === 'বেচা' || item.type === 'কিনা' || item.code === 'GENERAL';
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
                  key={item.id}
                  className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant flex-wrap">
                    <DateTimeStamp dateISO={item.dateISO} timeLabel={item.timeLabel} />
                    <span className={`px-gutter-sm py-0.5 rounded-tag border border-light-outline-variant font-label text-[11px] font-medium ${badgeClass}`}>
                      {item.type}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-xs min-w-0">
                      <span className="font-title text-[14px] font-semibold text-light-on-surface truncate">
                        {item.staffName}
                      </span>
                      {!isStandalone && (
                        <span className="px-1.5 py-0.5 rounded-tag bg-light-surface-container border border-light-outline-variant font-code text-[11px] font-semibold text-light-primary shrink-0">
                          {item.code}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <div className="flex items-baseline gap-1 flex-wrap justify-end">
                        <span className="font-code text-[13px] font-semibold tabular-nums text-light-on-surface whitespace-nowrap">
                          {sign}{item.qty} টি
                        </span>
                        {item.qty > 0 && item.price > 0 && (
                          <span className="font-label text-[11px] font-medium tabular-nums text-light-on-surface-variant whitespace-nowrap">
                            ({formatMoney(Math.round(item.price / item.qty))} করে)
                          </span>
                        )}
                      </div>
                      <span className="font-code text-[12px] font-semibold tabular-nums text-light-primary">
                        মোট {formatMoney(item.price)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}
