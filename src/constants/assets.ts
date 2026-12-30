export const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export const BANGLA_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export interface ImagePreset {
  key: string;
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  icon: string;
}

export const IMAGE_PRESETS: ImagePreset[] = [
  {
    key: 'classic_white',
    label: 'সাদা টুপি',
    bgClass: 'bg-light-surface-container-low',
    textClass: 'text-light-primary',
    borderClass: 'border-light-outline-variant',
    icon: 'checkroom',
  },
  {
    key: 'omani_green',
    label: 'ওমানি সবুজ',
    bgClass: 'bg-light-primary/10',
    textClass: 'text-light-primary',
    borderClass: 'border-light-primary/30',
    icon: 'workspace_premium',
  },
  {
    key: 'gold_embroidered',
    label: 'নকশা গোল্ড',
    bgClass: 'bg-warning/10',
    textClass: 'text-warning',
    borderClass: 'border-warning/30',
    icon: 'auto_awesome',
  },
  {
    key: 'black_kufi',
    label: 'কালো কুফি',
    bgClass: 'bg-light-on-surface',
    textClass: 'text-light-surface',
    borderClass: 'border-light-on-surface',
    icon: 'style',
  },
  {
    key: 'knit_beige',
    label: 'নিট বেইজ',
    bgClass: 'bg-light-secondary-container',
    textClass: 'text-light-on-secondary-container',
    borderClass: 'border-light-secondary/25',
    icon: 'texture',
  },
];

export function getImagePreset(key: string): ImagePreset {
  return IMAGE_PRESETS.find((p) => p.key === key) ?? IMAGE_PRESETS[0];
}

export function toBanglaDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

export function formatMoney(amount: number): string {
  const safe = Math.round(Number(amount) || 0);
  const abs = Math.abs(safe).toLocaleString('en-IN');
  return `${safe < 0 ? '-' : ''}৳${abs}`;
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'ক';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`;
  }
  return trimmed.slice(0, 2);
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getOffsetDateISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentTimeBangla(): string {
  const now = new Date();
  const hours24 = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, '0');
  let period = 'সকাল';
  if (hours24 >= 12 && hours24 < 15) period = 'দুপুর';
  else if (hours24 >= 15 && hours24 < 18) period = 'বিকাল';
  else if (hours24 >= 18 && hours24 < 20) period = 'সন্ধ্যা';
  else if (hours24 >= 20 || hours24 < 5) period = 'রাত';
  const hours12 = hours24 % 12 || 12;
  return `${period} ${toBanglaDigits(String(hours12).padStart(2, '0'))}:${toBanglaDigits(mins)}`;
}

export function formatTimeLabel(label: string): string {
  return (label || '').trim() || getCurrentTimeBangla();
}

export function formatBanglaDateShort(dateISO: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO);
  if (!match) return dateISO;
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  const day = Number(match[3]);
  return `${toBanglaDigits(day)} ${BANGLA_MONTHS[monthIdx]}`;
}

export function formatBanglaDate(dateISO: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO);
  if (!match) return dateISO;
  const year = match[1];
  const monthIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
  const day = Number(match[3]);
  return `${toBanglaDigits(day)} ${BANGLA_MONTHS[monthIdx]} ${toBanglaDigits(year)}`;
}

export function getDateGroupLabel(dateISO: string): string {
  const today = getTodayISO();
  const yesterday = getOffsetDateISO(1);
  if (dateISO === today) return `আজ · ${formatBanglaDateShort(dateISO)}`;
  if (dateISO === yesterday) return `গতকাল · ${formatBanglaDateShort(dateISO)}`;
  return formatBanglaDate(dateISO);
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function sanitizeCode(raw: string): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_\-]/g, '-');
  return cleaned.slice(0, 32) || 'ITEM';
}
