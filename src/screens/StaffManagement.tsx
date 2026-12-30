import { useMemo, useState, type MouseEvent } from 'react';
import { getInitials, toBanglaDigits } from '../constants/assets';
import { useStore } from '../context/StoreContext';
import type { StaffMember } from '../types';

export function StaffManagement() {
  const { staff, saveStaff, saveStaffPin, deleteStaff } = useStore();
  const [search, setSearch] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [photoInput, setPhotoInput] = useState('');
  const [activeInput, setActiveInput] = useState(true);
  const [saving, setSaving] = useState(false);

  const [mapEmp, setMapEmp] = useState<StaffMember | null>(null);
  const [mapAddress, setMapAddress] = useState('');
  const [pinX, setPinX] = useState(50);
  const [pinY, setPinY] = useState(45);
  const [lat, setLat] = useState('23.8103');
  const [lng, setLng] = useState('90.4125');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter(
      (s) => s.name.toLowerCase().includes(q) || s.address.toLowerCase().includes(q),
    );
  }, [staff, search]);

  const openNewModal = () => {
    setEditingId(null);
    setNameInput('');
    setAddressInput('');
    setPhotoInput('');
    setActiveInput(true);
    setEditOpen(true);
  };

  const openEditModal = (emp: StaffMember) => {
    setEditingId(emp.id);
    setNameInput(emp.name);
    setAddressInput(emp.address);
    setPhotoInput(emp.photoUrl);
    setActiveInput(emp.active);
    setEditOpen(true);
  };

  const handleSaveStaff = async () => {
    if (saving || !nameInput.trim()) return;
    setSaving(true);
    try {
      const ok = await saveStaff({
        id: editingId ?? undefined,
        name: nameInput,
        address: addressInput,
        photoUrl: photoInput,
        active: activeInput,
      });
      if (ok) {
        setEditOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const openMapModal = (emp: StaffMember) => {
    setMapEmp(emp);
    setMapAddress(emp.address);
    setPinX(emp.pinX);
    setPinY(emp.pinY);
    setLat(emp.lat);
    setLng(emp.lng);
  };

  const placePin = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(6, Math.min(94, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(12, Math.min(94, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    setPinX(xPct);
    setPinY(yPct);
    setLat((23.7 + (100 - yPct) * 0.002).toFixed(4));
    setLng((90.35 + xPct * 0.0012).toFixed(4));
  };

  const handleSavePin = async () => {
    if (!mapEmp || saving) return;
    setSaving(true);
    try {
      const ok = await saveStaffPin({ id: mapEmp.id, address: mapAddress, lat, lng, pinX, pinY });
      if (ok) {
        setMapEmp(null);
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
            সব কর্মীর তালিকা
          </h2>
          <span className="font-label text-[12px] font-medium text-light-on-surface-variant">
            ছবি, নাম, ঠিকানা ও ম্যাপ পিন এডিট করুন
          </span>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <span className="inline-flex items-center px-gutter-sm py-1 rounded-tag bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[12px] font-medium tabular-nums">
            {toBanglaDigits(staff.length)} জন কর্মী
          </span>
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-gutter-xs h-9 px-gutter-md rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors font-label text-[12px] font-semibold whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_add</span>
            <span>নতুন কর্মী</span>
          </button>
        </div>
      </div>

      <label className="relative flex items-center">
        <span className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-[18px] pointer-events-none" aria-hidden="true">
          search
        </span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="কর্মীর নাম বা ঠিকানা খুঁজুন..."
          className="w-full h-11 pl-10 pr-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-[14px] placeholder:text-light-outline focus:border-light-primary outline-none"
        />
      </label>

      {filtered.length === 0 ? (
        <div className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[28px] text-light-on-surface-variant" aria-hidden="true">search_off</span>
          <p className="font-body text-[14px] text-light-on-surface-variant">কোনো কর্মী পাওয়া যায়নি।</p>
        </div>
      ) : (
        <section aria-label="কর্মীদের তালিকা" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {filtered.map((emp) => (
            <article
              key={emp.id}
              className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-gutter-md justify-between"
            >
              <div className="flex items-start justify-between gap-gutter-md">
                <div className="flex items-center gap-gutter-md min-w-0">
                  {emp.photoUrl ? (
                    <img
                      src={emp.photoUrl}
                      alt={emp.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded object-cover border border-light-outline-variant shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 font-title text-[16px] font-semibold">
                      {emp.initials}
                    </div>
                  )}
                  <div className="flex flex-col gap-gutter-xs min-w-0">
                    <div className="flex items-center gap-gutter-sm flex-wrap">
                      <h3 className="font-title text-[16px] font-semibold text-light-on-surface truncate">{emp.name}</h3>
                      <span
                        className={`inline-flex items-center px-gutter-sm py-0.5 rounded-tag border border-light-outline-variant font-label text-[12px] font-medium ${
                          emp.active ? 'bg-light-primary/10 text-light-primary' : 'bg-light-surface-container text-light-on-surface-variant'
                        }`}
                      >
                        {emp.active ? 'সক্রিয়' : 'বিরতি'}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-xs min-w-0">
                      <span className="material-symbols-outlined text-[15px] text-light-primary shrink-0" aria-hidden="true">
                        location_on
                      </span>
                      <p className="font-label text-[12px] font-medium text-light-on-surface-variant truncate">{emp.address}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => openMapModal(emp)}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded-tag bg-light-surface-container-low hover:bg-light-surface-container border border-light-outline-variant text-light-primary transition-colors min-w-0"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    {emp.pinned ? 'pin_drop' : 'add_location_alt'}
                  </span>
                  <span className="font-code text-[12px] font-semibold tabular-nums truncate">
                    {emp.pinned ? `${emp.lat}°N, ${emp.lng}°E` : 'ম্যাপ পিন'}
                  </span>
                </button>
                <div className="flex items-center gap-gutter-xs shrink-0">
                  {confirmDeleteId === emp.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          void deleteStaff(emp.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-gutter-sm py-1.5 rounded-tag bg-light-error text-light-on-error font-label text-[12px] font-semibold"
                      >
                        মুছে ফেলুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-gutter-sm py-1.5 rounded-tag border border-light-outline-variant bg-light-surface-container-lowest font-label text-[12px]"
                      >
                        না
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(emp)}
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-tag bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">edit</span>
                        <span className="font-label text-[12px] font-semibold">এডিট</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(emp.id)}
                        aria-label={`${emp.name} মুছুন`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-tag bg-light-error-container text-light-on-error-container hover:opacity-90"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-emp-modal-title"
          className="fixed inset-0 z-50 bg-scrim flex items-end sm:items-center justify-center p-page-margin"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 id="edit-emp-modal-title" className="font-title text-[16px] font-semibold text-light-on-surface">
                {editingId ? 'কর্মী এডিট করুন' : 'নতুন কর্মী যোগ করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
            <div className="flex items-center gap-gutter-md">
              <div className="w-14 h-14 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0 overflow-hidden border border-light-outline-variant">
                {photoInput ? (
                  <img src={photoInput} alt="কর্মীর ছবি" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <span className="font-title text-[16px] font-semibold">{getInitials(nameInput)}</span>
                )}
              </div>
              <label className="flex-1 flex flex-col gap-1">
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">ছবির লিংক (ঐচ্ছিক HTTPS URL)</span>
                <input
                  type="url"
                  value={photoInput}
                  onChange={(e) => setPhotoInput(e.target.value)}
                  placeholder="ঐচ্ছিক ছবির লিংক"
                  className="w-full h-10 px-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-[13px] focus:border-light-primary outline-none"
                />
              </label>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">কর্মীর নাম</span>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="কর্মীর নাম লিখুন..."
                className="w-full h-11 px-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-[14px] focus:border-light-primary outline-none"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">ঠিকানা (Address)</span>
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="বাসা, রোড, এলাকা লিখুন..."
                className="w-full h-11 px-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-[14px] focus:border-light-primary outline-none"
              />
            </label>
            <label className="flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
              <span className="font-label text-[13px] font-medium text-light-on-surface">কর্মী সক্রিয় (Active)</span>
              <input
                type="checkbox"
                checked={activeInput}
                onChange={(e) => setActiveInput(e.target.checked)}
                className="w-5 h-5 rounded accent-[#2563EB]"
              />
            </label>
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    void deleteStaff(editingId);
                    setEditOpen(false);
                  }}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 rounded bg-light-error-container text-light-on-error-container font-label text-[13px] font-semibold"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                  <span>মুছুন</span>
                </button>
              )}
              <div className="flex items-center gap-gutter-sm ml-auto">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-[14px] font-semibold"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  disabled={saving || !nameInput.trim()}
                  onClick={() => void handleSaveStaff()}
                  className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold disabled:opacity-60"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {mapEmp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="map-modal-title"
          className="fixed inset-0 z-50 bg-scrim flex items-end sm:items-center justify-center p-page-margin"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMapEmp(null);
          }}
        >
          <div className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <h3 id="map-modal-title" className="font-title text-[16px] font-semibold text-light-on-surface">
                  লোকেশন সেট করুন
                </h3>
                <span className="font-label text-[12px] text-light-on-surface-variant">{mapEmp.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setMapEmp(null)}
                aria-label="বন্ধ করুন"
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-[12px] font-medium text-light-on-surface-variant">ঠিকানা (Address)</span>
              <input
                type="text"
                value={mapAddress}
                onChange={(e) => setMapAddress(e.target.value)}
                placeholder="বাসা, রোড, এলাকা লিখুন..."
                className="w-full h-11 px-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-[14px] focus:border-light-primary outline-none"
              />
            </label>
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-[12px] font-medium text-light-on-surface-variant">ম্যাপে ট্যাপ করে পিন বসান</span>
                <span className="font-code text-[12px] font-semibold tabular-nums text-light-primary">
                  {lat}° N, {lng}° E
                </span>
              </div>
              <div
                onClick={placePin}
                className="relative w-full h-48 rounded border border-light-outline-variant bg-light-surface-container-low overflow-hidden cursor-crosshair select-none"
              >
                <svg className="w-full h-full" viewBox="0 0 360 192" preserveAspectRatio="none" aria-hidden="true">
                  <rect x="0" y="0" width="360" height="192" fill="#EEF1F0" />
                  <rect x="16" y="16" width="84" height="52" rx="4" fill="#E0E3E1" />
                  <rect x="120" y="16" width="110" height="52" rx="4" fill="#E0E3E1" />
                  <rect x="250" y="16" width="94" height="52" rx="4" fill="#E0E3E1" />
                  <rect x="16" y="88" width="84" height="84" rx="4" fill="#E0E3E1" />
                  <rect x="120" y="88" width="110" height="40" rx="4" fill="#D9E5E2" />
                  <rect x="120" y="140" width="110" height="32" rx="4" fill="#E0E3E1" />
                  <rect x="250" y="88" width="94" height="84" rx="4" fill="#E0E3E1" />
                  <line x1="0" y1="78" x2="360" y2="78" stroke="#FFFFFF" strokeWidth="8" />
                  <line x1="110" y1="0" x2="110" y2="192" stroke="#FFFFFF" strokeWidth="8" />
                  <line x1="240" y1="0" x2="240" y2="192" stroke="#FFFFFF" strokeWidth="6" />
                  <line x1="0" y1="134" x2="240" y2="134" stroke="#FFFFFF" strokeWidth="5" />
                </svg>
                <div
                  style={{ left: `${pinX}%`, top: `${pinY}%`, transform: 'translate(-50%, -100%)' }}
                  className="absolute pointer-events-none flex flex-col items-center"
                >
                  <span className="material-symbols-outlined text-[32px] text-accent material-symbols-filled" aria-hidden="true">
                    location_on
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setMapEmp(null)}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-[14px] font-semibold"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePin()}
                className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[14px] font-semibold disabled:opacity-60"
              >
                লোকেশন সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
