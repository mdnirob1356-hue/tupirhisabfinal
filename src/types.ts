export type RouteId =
  | 'home'
  | 'staff-stock'
  | 'staff-manage'
  | 'daily-entry'
  | 'money-ledger'
  | 'product-codes'
  | 'stock-summary'
  | 'calculator'
  | 'history'
  | 'settings';

export type TransactionType = 'নেয়া' | 'জমা' | 'বেচা' | 'কিনা';
export type PaymentType = 'নগদ দেয়া' | 'অগ্রিম দেয়া' | 'বিকাশ';

export interface StaffMember {
  id: string;
  ownerId: string;
  name: string;
  initials: string;
  photoUrl: string;
  address: string;
  lat: string;
  lng: string;
  pinX: number;
  pinY: number;
  pinned: boolean;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductCodeItem {
  id: string;
  ownerId: string;
  code: string;
  name: string;
  imageKey: string;
  defaultPrice: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StockTransaction {
  id: string;
  ownerId: string;
  groupId: string;
  type: TransactionType;
  staffId: string;
  staffName: string;
  staffInitials: string;
  code: string;
  imageKey: string;
  qty: number;
  price: number;
  dateISO: string;
  timeLabel: string;
  createdAt?: unknown;
}

export interface PaymentEntry {
  id: string;
  ownerId: string;
  staffId: string;
  staffName: string;
  staffInitials: string;
  type: PaymentType;
  amount: number;
  note: string;
  dateISO: string;
  timeLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Validation constants synchronized with firebase-blueprint.json & firestore.rules
export const VALIDATION = {
  MAX_NAME_LEN: 80,
  MAX_INITIALS_LEN: 8,
  MAX_PHOTO_URL_LEN: 500,
  MAX_ADDRESS_LEN: 200,
  MAX_COORD_LEN: 20,
  MAX_CODE_LEN: 32,
  MAX_IMAGE_KEY_LEN: 40,
  MAX_NOTE_LEN: 240,
  MAX_TIME_LABEL_LEN: 24,
  MAX_QTY: 99999,
  MAX_AMOUNT: 10000000,
  CODE_REGEX: /^[A-Z0-9_\-]+$/,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
} as const;
