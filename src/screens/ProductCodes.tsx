import { useMemo, useState, type FormEvent } from 'react';
import { ProductThumb } from '../components/ProductThumb';
import { formatMoney, IMAGE_PRESETS, toBanglaDigits } from '../constants/assets';
import { useStore, type CodeAggregate } from '../context/StoreContext';

export function ProductCodes() {
  const { codeAggregates, saveProductCode, deleteProductCode } = useStore();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'low' | 'high'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [imageKey, setImageKey] = useState('classic_white');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return codeAggregates.filter((item) => {
      if (activeFilter === 'low' && item.totalHeld > 10) return false;
      if (activeFilter === 'high' && item.totalHeld <= 10) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.holders.some((h) => h.staffName.toLowerCase().includes(q))
      );
    });
  }, [codeAggregates, query, activeFilter]);

  const openNewModal = () => {
    setEditingId(null);
    setCodeInput('');
    setNameInput('');
    setPriceInput('');
    setImageKey('classic_white');
    setModalOpen(true);
  };

  const openEditModal = (agg: CodeAggregate) => {
    setEditingId(agg.productDoc?.id ?? null);
    setCodeInput(agg.code);
    setNameInput(agg.name);
    setPriceInput(agg.defaultPrice > 0 ? String(agg.defaultPrice) : '');
    setImageKey(agg.imageKey || 'classic_white');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !codeInput.trim()) return;
    setSaving(true);
    try {
      const ok = await saveProductCode({
        id: editingId ?? undefined,
        code: codeInput,
        name: nameInput,
        imageKey,
        defaultPrice: Number(priceInput) || 0,
      });
      if (ok) {
        setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-[20px] font-semibold text-light-on-surface">
            সব প্রোডাক্ট কোড
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            কোন কোড কোন কর্মীর কাছে কত পিস আছে
          </span>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <span className="inline-flex items-center px-gutter-sm py-1 rounded-tag bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[12px] font-medium tabular-nums">
            {toBanglaDigits(filtered.length)}টি কোড
          </span>
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-gutter-xs h-9 px-gutter-md rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-[12px] font-semibold whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>নতুন কোড</span>
          </button>
        </div>
      </div>

      <label className="relative flex items-center">
        <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-[18px] pointer-events-none" aria-hidden="true">
          search
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="কোড (PRD-104) বা কর্মীর নাম খুঁজুন..."
          className="w-full h-11 pl-10 pr-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] placeholder:text-light-outline focus:border-light-primary outline-none"
        />
      </label>

      <div className="flex items-center gap-gutter-xs flex-wrap">
        {[
          { id: 'all', label: 'সবগুলো' },
          { id: 'low', label: 'কম স্টক (≤ ১০)' },
          { id: 'high', label: 'বেশি স্টক (> ১০)' },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setActiveFilter(chip.id as 'all' | 'low' | 'high')}
            className={`px-gutter-md py-1.5 rounded-tag border border-light-outline-variant font-label text-[12px] font-semibold transition-colors whitespace-nowrap ${
              activeFilter === chip.id ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant" aria-hidden="true">search_off</span>
          <p className="font-body text-[14px] text-light-on-surface-variant">এই নামে বা কোডে কোনো পণ্য পাওয়া যায়নি।</p>
        </div>
      ) : (
        <section aria-label="প্রোডাক্ট কোড তালিকা" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {filtered.map((item) => (
            <article
              key={item.code}
              className="p-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-gutter-md"
            >
              <button
                type="button"
                onClick={() => openEditModal(item)}
                className="flex items-center gap-gutter-md min-w-0 flex-1 text-left"
              >
                <ProductThumb imageKey={item.imageKey} alt={item.code} sizeClass="w-12 h-12" />
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-gutter-xs flex-wrap">
                    <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-tag bg-light-surface-container border border-light-outline-variant font-code text-[13px] font-semibold tabular-nums text-light-primary">
                      {item.code}
                    </span>
                    {item.totalHeld <= 10 && (
                      <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-tag bg-light-secondary-container text-light-on-secondary-container font-label text-[11px] font-medium">
                        কম স্টক
                      </span>
                    )}
                    {item.defaultPrice > 0 && (
                      <span className="font-code text-[11px] text-light-on-surface-variant tabular-nums">
                        {formatMoney(item.defaultPrice)}/টি
                      </span>
                    )}
                  </div>
                  <p className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">
                    {item.holders.length > 0
                      ? item.holders.map((h) => `${h.staffName} (${toBanglaDigits(h.qty)} টি)`).join(' • ')
                      : item.name || 'কোনো কর্মীর হাতে নেই'}
                  </p>
                </div>
              </button>
              <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-tag border border-light-outline-variant bg-light-surface-container-low shrink-0">
                <span className="font-code text-[13px] font-semibold tabular-nums text-light-primary">{item.totalHeld}</span>
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">টি</span>
              </div>
            </article>
          ))}
        </section>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="code-modal-title"
          className="fixed inset-0 z-50 bg-scrim flex items-end sm:items-center justify-center p-page-margin"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
              <h3 id="code-modal-title" className="font-title text-[16px] font-semibold text-light-on-surface">
                {editingId ? 'প্রোডাক্ট কোড এডিট করুন' : 'নতুন প্রোডাক্ট কোড যোগ করুন'}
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
            <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কোড (ইংরেজি)</span>
                  <input
                    type="text"
                    required
                    disabled={!!editingId}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="PRD-404"
                    className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-low font-code text-[13px] font-semibold uppercase text-light-on-surface focus:border-light-primary outline-none disabled:opacity-70"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-[12px] font-medium text-light-on-surface-variant">একক দাম (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    placeholder="250"
                    className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-low font-code text-[13px] font-semibold tabular-nums text-light-on-surface focus:border-light-primary outline-none"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">পণ্যের নাম / বিবরণ (ঐচ্ছিক)</span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="যেমন: ওমানি সাদা টুপি"
                  className="w-full h-11 px-3 rounded border border-light-outline-variant bg-light-surface-container-low font-body text-[14px] text-light-on-surface focus:border-light-primary outline-none"
                />
              </label>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">ছবি নির্বাচন করুন</span>
                <div className="grid grid-cols-5 gap-gutter-xs">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setImageKey(preset.key)}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded border transition-colors ${
                        imageKey === preset.key ? 'border-light-primary bg-light-primary/5' : 'border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      <ProductThumb imageKey={preset.key} alt={preset.label} sizeClass="w-10 h-10" />
                      <span className="font-label text-[10px] text-light-on-surface-variant truncate w-full text-center">
                        {preset.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      void deleteProductCode(editingId);
                      setModalOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-gutter-md py-2 rounded bg-light-error-container text-light-on-error-container font-label text-[13px] font-semibold"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                    <span>মুছুন</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="ml-auto h-10 px-gutter-lg rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold transition-colors disabled:opacity-60"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
