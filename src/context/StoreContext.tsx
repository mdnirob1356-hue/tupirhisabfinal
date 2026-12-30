import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  generateDocId,
  getCurrentTimeBangla,
  getInitials,
  getTodayISO,
  sanitizeCode,
} from '../constants/assets';
import { auth, db, googleProvider, OperationType } from '../firebase';
import { isNativeCapacitor } from '../utils/platform';
import {
  VALIDATION,
  type PaymentEntry,
  type PaymentType,
  type ProductCodeItem,
  type RouteId,
  type StaffMember,
  type StockTransaction,
  type TransactionType,
} from '../types';

export interface StaffCodeHolding {
  code: string;
  imageKey: string;
  qty: number;
}

export interface StaffAggregate {
  staff: StaffMember;
  heldTotal: number;
  byCode: StaffCodeHolding[];
  paidTotal: number;
}

export interface CodeAggregate {
  code: string;
  name: string;
  imageKey: string;
  defaultPrice: number;
  totalHeld: number;
  holders: { staffId: string; staffName: string; qty: number }[];
  productDoc?: ProductCodeItem;
}

export interface NameSummary {
  name: string;
  initials: string;
  qty: number;
  value: number;
  count: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  route: RouteId;
  setRoute: (route: RouteId) => void;
  dailyEntryTab: number;
  openDailyEntry: (tabIndex?: number) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  isOnline: boolean;
  hasPendingWrites: boolean;
  isFromCache: boolean;
  syncError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string, remember: boolean) => Promise<{ ok: boolean; message?: string }>;
  signUpWithEmail: (email: string, password: string, remember: boolean) => Promise<{ ok: boolean; message?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; message?: string }>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  signOutUser: () => Promise<void>;
  staff: StaffMember[];
  productCodes: ProductCodeItem[];
  transactions: StockTransaction[];
  payments: PaymentEntry[];
  staffAggregates: StaffAggregate[];
  codeAggregates: CodeAggregate[];
  sellSummaries: NameSummary[];
  buySummaries: NameSummary[];
  totalStockInHand: number;
  activeStaffCount: number;
  todayStats: { issued: number; returned: number; sold: number; bought: number };
  financialTotals: {
    issuedValue: number;
    returnedValue: number;
    soldQty: number;
    soldValue: number;
    boughtQty: number;
    boughtValue: number;
    totalPaid: number;
  };
  saveStaff: (input: {
    id?: string;
    name: string;
    address: string;
    photoUrl: string;
    active: boolean;
  }) => Promise<boolean>;
  saveStaffPin: (input: {
    id: string;
    address: string;
    lat: string;
    lng: string;
    pinX: number;
    pinY: number;
  }) => Promise<boolean>;
  deleteStaff: (id: string) => Promise<boolean>;
  saveProductCode: (input: {
    id?: string;
    code: string;
    name: string;
    imageKey: string;
    defaultPrice: number;
  }) => Promise<boolean>;
  deleteProductCode: (id: string) => Promise<boolean>;
  addTransaction: (input: {
    type: TransactionType;
    staffId: string;
    customStaffName?: string;
    code: string;
    imageKey?: string;
    qty: number;
    price: number;
  }) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  savePayment: (input: {
    id?: string;
    staffId: string;
    type: PaymentType;
    amount: number;
    note: string;
    dateISO: string;
  }) => Promise<boolean>;
  deletePayment: (id: string) => Promise<boolean>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(val) ? val : min));
}

function sanitizePhotoUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, VALIDATION.MAX_PHOTO_URL_LEN);
  return trimmed.startsWith('https://') ? trimmed : '';
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [route, setRouteRaw] = useState<RouteId>('home');
  const [dailyEntryTab, setDailyEntryTab] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(
    () => (typeof navigator === 'undefined' ? true : navigator.onLine),
  );
  const [pendingMap, setPendingMap] = useState<Record<string, boolean>>({});
  const [cacheMap, setCacheMap] = useState<Record<string, boolean>>({});
  const [syncError, setSyncError] = useState<string | null>(null);

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [productCodes, setProductCodes] = useState<ProductCodeItem[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const hasPendingWrites = useMemo(
    () => Object.values(pendingMap).some(Boolean),
    [pendingMap],
  );
  const isFromCache = useMemo(
    () => Object.values(cacheMap).some(Boolean),
    [cacheMap],
  );

  // Track browser / WebView connectivity changes
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSyncError(null);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = generateDocId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setRoute = useCallback((next: RouteId) => {
    setRouteRaw(next);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openDailyEntry = useCallback((tabIndex = 0) => {
    setDailyEntryTab(clamp(tabIndex, 0, 3));
    setRouteRaw('daily-entry');
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setStaff([]);
        setProductCodes([]);
        setTransactions([]);
        setPayments([]);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  // Live Firestore subscriptions scoped to authenticated owner (with metadata tracking)
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) {
      setPendingMap({});
      setCacheMap({});
      setSyncError(null);
      return;
    }

    setDataLoading(true);
    setSyncError(null);
    let settled = 0;
    const settledKeys = new Set<string>();
    const markSettled = (key: string) => {
      if (!settledKeys.has(key)) {
        settledKeys.add(key);
        settled += 1;
        if (settled >= 4) setDataLoading(false);
      }
    };

    const updateMeta = (key: string, fromCache: boolean, pending: boolean) => {
      setCacheMap((prev) => (prev[key] === fromCache ? prev : { ...prev, [key]: fromCache }));
      setPendingMap((prev) => (prev[key] === pending ? prev : { ...prev, [key]: pending }));
    };

    const handleListenerError = (key: string, path: string, error: unknown) => {
      console.error('Firestore listener error:', { path, error });
      markSettled(key);
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'permission-denied') {
        setSyncError('ডাটা অ্যাক্সেসের অনুমতি পাওয়া যায়নি।');
        pushToast('ডাটা দেখার অনুমতি নেই। আবার লগইন করুন।', 'error');
      } else {
        setSyncError('সার্ভারের সাথে সংযোগ সমস্যা হয়েছে।');
        pushToast('ডাটা সিংক করা যায়নি। ইন্টারনেট পরীক্ষা করুন।', 'error');
      }
    };

    const staffPath = `users/${uid}/staff`;
    const unsubStaff = onSnapshot(
      query(collection(db, staffPath), where('ownerId', '==', uid)),
      { includeMetadataChanges: true },
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<StaffMember, 'id'>) }))
          .sort((a, b) => a.name.localeCompare(b.name, 'bn'));
        setStaff(rows);
        updateMeta('staff', snap.metadata.fromCache, snap.metadata.hasPendingWrites);
        setSyncError(null);
        markSettled('staff');
      },
      (error) => handleListenerError('staff', staffPath, error),
    );

    const codesPath = `users/${uid}/productCodes`;
    const unsubCodes = onSnapshot(
      query(collection(db, codesPath), where('ownerId', '==', uid)),
      { includeMetadataChanges: true },
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<ProductCodeItem, 'id'>) }))
          .sort((a, b) => a.code.localeCompare(b.code));
        setProductCodes(rows);
        updateMeta('productCodes', snap.metadata.fromCache, snap.metadata.hasPendingWrites);
        setSyncError(null);
        markSettled('productCodes');
      },
      (error) => handleListenerError('productCodes', codesPath, error),
    );

    const txPath = `users/${uid}/transactions`;
    const unsubTx = onSnapshot(
      query(collection(db, txPath), where('ownerId', '==', uid)),
      { includeMetadataChanges: true },
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<StockTransaction, 'id'>) }))
          .sort((a, b) => {
            const cmp = b.dateISO.localeCompare(a.dateISO);
            if (cmp !== 0) return cmp;
            return b.id.localeCompare(a.id);
          });
        setTransactions(rows);
        updateMeta('transactions', snap.metadata.fromCache, snap.metadata.hasPendingWrites);
        setSyncError(null);
        markSettled('transactions');
      },
      (error) => handleListenerError('transactions', txPath, error),
    );

    const payPath = `users/${uid}/payments`;
    const unsubPay = onSnapshot(
      query(collection(db, payPath), where('ownerId', '==', uid)),
      { includeMetadataChanges: true },
      (snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentEntry, 'id'>) }))
          .sort((a, b) => {
            const cmp = b.dateISO.localeCompare(a.dateISO);
            if (cmp !== 0) return cmp;
            return b.id.localeCompare(a.id);
          });
        setPayments(rows);
        updateMeta('payments', snap.metadata.fromCache, snap.metadata.hasPendingWrites);
        setSyncError(null);
        markSettled('payments');
      },
      (error) => handleListenerError('payments', payPath, error),
    );

    return () => {
      unsubStaff();
      unsubCodes();
      unsubTx();
      unsubPay();
    };
  }, [authReady, user?.uid, pushToast]);

  const mapAuthError = (error: unknown): string => {
    const code = (error as { code?: string })?.code ?? '';
    switch (code) {
      case 'auth/invalid-email':
        return 'সঠিক ইমেইল ঠিকানা দিন।';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।';
      case 'auth/email-already-in-use':
        return 'এই ইমেইল দিয়ে ইতিমধ্যেই অ্যাকাউন্ট খোলা আছে।';
      case 'auth/weak-password':
        return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।';
      case 'auth/too-many-requests':
        return 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
      case 'auth/operation-not-allowed':
        return 'ইমেইল লগইন চালু নেই। নিচের Google বাটন দিয়ে লগইন করুন।';
      case 'auth/network-request-failed':
        return 'ইন্টারনেট সংযোগ পরীক্ষা করুন।';
      default:
        return 'লগইন করা যায়নি। আবার চেষ্টা করুন।';
    }
  };

  const signInWithGoogle = useCallback(async () => {
    if (isNativeCapacitor()) {
      pushToast('Android অ্যাপে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।', 'info');
      return;
    }
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('সফলভাবে লগইন হয়েছে');
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        pushToast('পপ-আপ ব্লক হয়েছে। অনুগ্রহ করে ইমেইল দিয়ে লগইন করুন।', 'error');
      } else if (code !== 'auth/popup-closed-by-user') {
        pushToast('লগইন করা যায়নি। আবার চেষ্টা করুন।', 'error');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [pushToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return { ok: false, message: 'ইমেইল ও পাসওয়ার্ড লিখুন।' };
      }
      setAuthLoading(true);
      try {
        await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        pushToast('সফলভাবে লগইন হয়েছে');
        return { ok: true };
      } catch (error) {
        return { ok: false, message: mapAuthError(error) };
      } finally {
        setAuthLoading(false);
      }
    },
    [pushToast],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, remember: boolean) => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return { ok: false, message: 'ইমেইল ও পাসওয়ার্ড লিখুন।' };
      }
      if (password.length < 6) {
        return { ok: false, message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের দিন।' };
      }
      setAuthLoading(true);
      try {
        await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        try {
          await sendEmailVerification(cred.user);
          pushToast('অ্যাকাউন্ট তৈরি হয়েছে। ভেরিফিকেশন ইমেইল পাঠানো হয়েছে!', 'info');
        } catch {
          pushToast('নতুন অ্যাকাউন্ট তৈরি হয়েছে। সেটিংস থেকে ইমেইল ভেরিফাই করুন।', 'info');
        }
        return { ok: true };
      } catch (error) {
        return { ok: false, message: mapAuthError(error) };
      } finally {
        setAuthLoading(false);
      }
    },
    [pushToast],
  );

  const resendVerificationEmail = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    setAuthLoading(true);
    try {
      await sendEmailVerification(current);
      pushToast('ভেরিফিকেশন লিংক আপনার ইমেইলে পাঠানো হয়েছে', 'success');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/too-many-requests') {
        pushToast('একটু অপেক্ষা করে আবার চেষ্টা করুন।', 'error');
      } else {
        pushToast('ইমেইল পাঠানো যায়নি। ইন্টারনেট পরীক্ষা করুন।', 'error');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [pushToast]);

  const refreshAuthUser = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    setAuthLoading(true);
    try {
      await reload(current);
      await current.getIdToken(true);
      // Force React state refresh with updated emailVerified flag
      setUser(auth.currentUser ? Object.assign(Object.create(Object.getPrototypeOf(auth.currentUser)), auth.currentUser) : null);
      if (auth.currentUser?.emailVerified) {
        pushToast('ইমেইল ভেরিফাই হয়েছে! এখন সব ডাটা সেভ হবে।', 'success');
      } else {
        pushToast('ইমেইল এখনো ভেরিফাই হয়নি। ইনবক্স/স্প্যাম ফোল্ডার দেখুন।', 'info');
      }
    } catch {
      pushToast('তথ্য আপডেট করা যায়নি। ইন্টারনেট পরীক্ষা করুন।', 'error');
    } finally {
      setAuthLoading(false);
    }
  }, [pushToast]);

  const resetPassword = useCallback(async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { ok: false, message: 'পাসওয়ার্ড রিসেট করতে ইমেইল লিখুন।' };
    }
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return { ok: true, message: 'পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।' };
    } catch (error) {
      return { ok: false, message: mapAuthError(error) };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      pushToast('লগআউট হয়েছে', 'info');
    } catch {
      pushToast('লগআউট করা যায়নি', 'error');
    }
  }, [pushToast]);

  // ─── Analytics (বেচা ও কিনা completely decoupled from stock) ──────────────
  const analytics = useMemo(() => {
    const today = getTodayISO();

    const paidByStaff = new Map<string, number>();
    let totalPaid = 0;
    for (const p of payments) {
      paidByStaff.set(p.staffId, (paidByStaff.get(p.staffId) ?? 0) + p.amount);
      totalPaid += p.amount;
    }

    const stockByStaffAndCode = new Map<string, Map<string, { qty: number; imageKey: string }>>();
    const stockByCode = new Map<
      string,
      { qty: number; imageKey: string; holders: Map<string, { staffName: string; qty: number }> }
    >();

    let issuedToday = 0;
    let returnedToday = 0;
    let soldToday = 0;
    let boughtToday = 0;
    let issuedValue = 0;
    let returnedValue = 0;
    let soldQty = 0;
    let soldValue = 0;
    let boughtQty = 0;
    let boughtValue = 0;

    const sellMap = new Map<string, NameSummary>();
    const buyMap = new Map<string, NameSummary>();

    for (const tx of transactions) {
      if (tx.type === 'নেয়া') {
        issuedValue += tx.price;
        if (tx.dateISO === today) issuedToday += tx.qty;
      } else if (tx.type === 'জমা') {
        returnedValue += tx.price;
        if (tx.dateISO === today) returnedToday += tx.qty;
      } else if (tx.type === 'বেচা') {
        soldQty += tx.qty;
        soldValue += tx.price;
        if (tx.dateISO === today) soldToday += tx.qty;
        const key = tx.staffName.trim() || 'ক্রেতা';
        const cur = sellMap.get(key) ?? {
          name: key,
          initials: tx.staffInitials || getInitials(key),
          qty: 0,
          value: 0,
          count: 0,
        };
        cur.qty += tx.qty;
        cur.value += tx.price;
        cur.count += 1;
        sellMap.set(key, cur);
        continue;
      } else if (tx.type === 'কিনা') {
        boughtQty += tx.qty;
        boughtValue += tx.price;
        if (tx.dateISO === today) boughtToday += tx.qty;
        const key = tx.staffName.trim() || 'বিক্রেতা';
        const cur = buyMap.get(key) ?? {
          name: key,
          initials: tx.staffInitials || getInitials(key),
          qty: 0,
          value: 0,
          count: 0,
        };
        cur.qty += tx.qty;
        cur.value += tx.price;
        cur.count += 1;
        buyMap.set(key, cur);
        continue;
      }

      // Only নেয়া (+) and জমা (-) affect held stock
      const delta = tx.type === 'নেয়া' ? tx.qty : -tx.qty;
      let staffMap = stockByStaffAndCode.get(tx.staffId);
      if (!staffMap) {
        staffMap = new Map();
        stockByStaffAndCode.set(tx.staffId, staffMap);
      }
      const prevStaffCode = staffMap.get(tx.code);
      staffMap.set(tx.code, {
        qty: (prevStaffCode?.qty ?? 0) + delta,
        imageKey: tx.imageKey || prevStaffCode?.imageKey || 'classic_white',
      });

      let codeEntry = stockByCode.get(tx.code);
      if (!codeEntry) {
        codeEntry = { qty: 0, imageKey: tx.imageKey || 'classic_white', holders: new Map() };
        stockByCode.set(tx.code, codeEntry);
      }
      codeEntry.qty += delta;
      const prevHolder = codeEntry.holders.get(tx.staffId);
      codeEntry.holders.set(tx.staffId, {
        staffName: tx.staffName,
        qty: (prevHolder?.qty ?? 0) + delta,
      });
    }

    const staffAggregates: StaffAggregate[] = staff.map((s) => {
      const codeMap = stockByStaffAndCode.get(s.id);
      const byCode: StaffCodeHolding[] = [];
      let heldTotal = 0;
      if (codeMap) {
        for (const [code, info] of codeMap.entries()) {
          if (info.qty > 0) {
            byCode.push({ code, imageKey: info.imageKey, qty: info.qty });
            heldTotal += info.qty;
          }
        }
      }
      byCode.sort((a, b) => b.qty - a.qty);
      return {
        staff: s,
        heldTotal,
        byCode,
        paidTotal: paidByStaff.get(s.id) ?? 0,
      };
    });

    const allCodesMap = new Map<string, CodeAggregate>();
    for (const pc of productCodes) {
      allCodesMap.set(pc.code, {
        code: pc.code,
        name: pc.name,
        imageKey: pc.imageKey,
        defaultPrice: pc.defaultPrice,
        totalHeld: 0,
        holders: [],
        productDoc: pc,
      });
    }

    for (const [code, entry] of stockByCode.entries()) {
      const existing = allCodesMap.get(code) ?? {
        code,
        name: '',
        imageKey: entry.imageKey,
        defaultPrice: 0,
        totalHeld: 0,
        holders: [],
      };
      const holders = Array.from(entry.holders.entries())
        .filter(([, h]) => h.qty > 0)
        .map(([staffId, h]) => ({ staffId, staffName: h.staffName, qty: h.qty }))
        .sort((a, b) => b.qty - a.qty);
      existing.holders = holders;
      existing.totalHeld = holders.reduce((s, h) => s + h.qty, 0);
      if (!existing.imageKey) existing.imageKey = entry.imageKey;
      allCodesMap.set(code, existing);
    }

    const codeAggregates = Array.from(allCodesMap.values()).sort((a, b) =>
      a.code.localeCompare(b.code),
    );
    const totalStockInHand = staffAggregates.reduce((s, a) => s + a.heldTotal, 0);
    const activeStaffCount = staff.filter((s) => s.active).length;

    return {
      staffAggregates,
      codeAggregates,
      sellSummaries: Array.from(sellMap.values()).sort((a, b) => b.value - a.value),
      buySummaries: Array.from(buyMap.values()).sort((a, b) => b.value - a.value),
      totalStockInHand,
      activeStaffCount,
      todayStats: {
        issued: issuedToday,
        returned: returnedToday,
        sold: soldToday,
        bought: boughtToday,
      },
      financialTotals: {
        issuedValue,
        returnedValue,
        soldQty,
        soldValue,
        boughtQty,
        boughtValue,
        totalPaid,
      },
    };
  }, [staff, productCodes, transactions, payments]);

  // ─── Mutations (offline-friendly with automatic cloud sync) ───────────────
  const mapWriteError = (error: unknown): string => {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'permission-denied') {
      return 'সেভ করার অনুমতি নেই। আপনার ইমেইল ভেরিফাই করা আছে কিনা দেখুন।';
    }
    if (code === 'resource-exhausted') {
      return 'আজকের ডাটাবেজ সীমা শেষ হয়ে গেছে। পরে আবার চেষ্টা করুন।';
    }
    if (code === 'unavailable') {
      return 'সার্ভারের সাথে সংযোগ নেই। নেট পেলে আবার চেষ্টা করুন।';
    }
    return 'সেভ করা যায়নি। আবার চেষ্টা করুন।';
  };

  const canWrite = useCallback((): boolean => {
    if (!user) {
      pushToast('প্রথমে লগইন করুন', 'error');
      return false;
    }
    if (!user.emailVerified) {
      pushToast('ডাটা সেভ করতে প্রথমে আপনার ইমেইল ভেরিফাই করুন।', 'error');
      return false;
    }
    return true;
  }, [user, pushToast]);

  const commitWrite = useCallback(
    async (
      writePromise: Promise<void>,
      op: OperationType,
      path: string,
      successMsg: string,
      tone: ToastMessage['tone'] = 'success',
    ): Promise<boolean> => {
      const offlineNow = typeof navigator !== 'undefined' && !navigator.onLine;
      if (offlineNow) {
        // Firestore already queued the write in IndexedDB and updated local onSnapshot listeners.
        writePromise.catch((error) => {
          console.error('Deferred offline Firestore write failed:', { op, path, error });
          pushToast(mapWriteError(error), 'error');
        });
        pushToast(`${successMsg} (অফলাইনে সেভ হয়েছে)`, tone);
        return true;
      }

      // Guard against flaky/"lie-fi" networks where navigator.onLine is true
      // but server ack stalls: resolve after 3s so the UI never hangs forever.
      const TIMEOUT_SENTINEL = Symbol('write-timeout');
      let timerId: number | undefined;
      const timeoutPromise = new Promise<typeof TIMEOUT_SENTINEL>((resolve) => {
        timerId = window.setTimeout(() => resolve(TIMEOUT_SENTINEL), 3000);
      });

      try {
        const result = await Promise.race([
          writePromise.then(() => 'ok' as const),
          timeoutPromise,
        ]);
        if (timerId !== undefined) window.clearTimeout(timerId);

        if (result === TIMEOUT_SENTINEL) {
          writePromise.catch((error) => {
            console.error('Delayed Firestore write failed:', { op, path, error });
            pushToast(mapWriteError(error), 'error');
          });
          pushToast(`${successMsg} (অফলাইনে সেভ — নেট পেলে সিংক হবে)`, tone);
          return true;
        }

        pushToast(successMsg, tone);
        return true;
      } catch (error) {
        if (timerId !== undefined) window.clearTimeout(timerId);
        console.error('Firestore write failed:', { op, path, error });
        pushToast(mapWriteError(error), 'error');
        return false;
      }
    },
    [pushToast],
  );

  const saveStaff = useCallback(
    async (input: {
      id?: string;
      name: string;
      address: string;
      photoUrl: string;
      active: boolean;
    }): Promise<boolean> => {
      const name = input.name.trim().slice(0, VALIDATION.MAX_NAME_LEN);
      if (!name) return false;
      const initials = getInitials(name).slice(0, VALIDATION.MAX_INITIALS_LEN);
      const address = input.address.trim().slice(0, VALIDATION.MAX_ADDRESS_LEN);
      const photoUrl = sanitizePhotoUrl(input.photoUrl);
      const active = Boolean(input.active);

      if (!canWrite() || !user) return false;

      const uid = user.uid;
      const id = input.id || generateDocId('stf');
      const path = `users/${uid}/staff/${id}`;
      if (input.id) {
        return commitWrite(
          updateDoc(doc(db, path), {
            name,
            initials,
            photoUrl,
            address,
            active,
            updatedAt: serverTimestamp(),
          }),
          OperationType.UPDATE,
          path,
          'কর্মীর তথ্য সেভ হয়েছে',
        );
      }
      return commitWrite(
        setDoc(doc(db, path), {
          ownerId: uid,
          name,
          initials,
          photoUrl,
          address,
          lat: '23.8103',
          lng: '90.4125',
          pinX: 50,
          pinY: 45,
          pinned: false,
          active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        path,
        'নতুন কর্মী যোগ হয়েছে',
      );
    },
    [user, canWrite, commitWrite],
  );

  const saveStaffPin = useCallback(
    async (input: {
      id: string;
      address: string;
      lat: string;
      lng: string;
      pinX: number;
      pinY: number;
    }): Promise<boolean> => {
      const address = input.address.trim().slice(0, VALIDATION.MAX_ADDRESS_LEN);
      const lat = input.lat.trim().slice(0, VALIDATION.MAX_COORD_LEN);
      const lng = input.lng.trim().slice(0, VALIDATION.MAX_COORD_LEN);
      const pinX = clamp(Math.round(input.pinX), 0, 100);
      const pinY = clamp(Math.round(input.pinY), 0, 100);

      if (!canWrite() || !user) return false;

      const path = `users/${user.uid}/staff/${input.id}`;
      return commitWrite(
        updateDoc(doc(db, path), {
          address,
          lat,
          lng,
          pinX,
          pinY,
          pinned: true,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        path,
        'লোকেশন পিন সেভ হয়েছে',
      );
    },
    [user, canWrite, commitWrite],
  );

  const deleteStaff = useCallback(
    async (id: string): Promise<boolean> => {
      if (!canWrite() || !user) return false;
      const path = `users/${user.uid}/staff/${id}`;
      return commitWrite(
        deleteDoc(doc(db, path)),
        OperationType.DELETE,
        path,
        'কর্মী মুছে ফেলা হয়েছে',
        'info',
      );
    },
    [user, canWrite, commitWrite],
  );

  const saveProductCode = useCallback(
    async (input: {
      id?: string;
      code: string;
      name: string;
      imageKey: string;
      defaultPrice: number;
    }): Promise<boolean> => {
      const code = sanitizeCode(input.code);
      const name = input.name.trim().slice(0, VALIDATION.MAX_NAME_LEN);
      const imageKey = (input.imageKey.trim() || 'classic_white').slice(
        0,
        VALIDATION.MAX_IMAGE_KEY_LEN,
      );
      const defaultPrice = clamp(Math.round(input.defaultPrice || 0), 0, VALIDATION.MAX_AMOUNT);

      if (!canWrite() || !user) return false;

      const uid = user.uid;
      const docId = input.id || code;
      const path = `users/${uid}/productCodes/${docId}`;
      if (input.id) {
        return commitWrite(
          updateDoc(doc(db, path), {
            name,
            imageKey,
            defaultPrice,
            updatedAt: serverTimestamp(),
          }),
          OperationType.UPDATE,
          path,
          'প্রোডাক্ট কোড সেভ হয়েছে',
        );
      }
      return commitWrite(
        setDoc(doc(db, path), {
          ownerId: uid,
          code,
          name,
          imageKey,
          defaultPrice,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        path,
        'প্রোডাক্ট কোড সেভ হয়েছে',
      );
    },
    [user, canWrite, commitWrite],
  );

  const deleteProductCode = useCallback(
    async (id: string): Promise<boolean> => {
      if (!canWrite() || !user) return false;
      const path = `users/${user.uid}/productCodes/${id}`;
      return commitWrite(
        deleteDoc(doc(db, path)),
        OperationType.DELETE,
        path,
        'প্রোডাক্ট কোড মুছে ফেলা হয়েছে',
        'info',
      );
    },
    [user, canWrite, commitWrite],
  );

  const addTransaction = useCallback(
    async (input: {
      type: TransactionType;
      staffId: string;
      customStaffName?: string;
      code: string;
      imageKey?: string;
      qty: number;
      price: number;
    }): Promise<boolean> => {
      const isSell = input.type === 'বেচা';
      const isBuy = input.type === 'কিনা';
      const isStandalone = isSell || isBuy;

      const qty = clamp(Math.round(input.qty), 1, VALIDATION.MAX_QTY);
      const price = clamp(Math.round(input.price), 0, VALIDATION.MAX_AMOUNT);
      const dateISO = getTodayISO();
      const timeLabel = getCurrentTimeBangla().slice(0, VALIDATION.MAX_TIME_LABEL_LEN);

      let staffId = input.staffId;
      let staffName = '';
      let staffInitials = '';
      let code = 'GENERAL';
      let imageKey = input.imageKey || 'classic_white';

      if (isStandalone) {
        staffId = isSell ? 'custom_sell' : 'custom_buy';
        staffName = (input.customStaffName || '').trim().slice(0, VALIDATION.MAX_NAME_LEN);
        if (!staffName) {
          pushToast('নাম লিখুন', 'error');
          return false;
        }
        staffInitials = getInitials(staffName).slice(0, VALIDATION.MAX_INITIALS_LEN);
        code = 'GENERAL';
      } else {
        const emp = staff.find((s) => s.id === input.staffId);
        if (!emp) {
          pushToast('একজন কর্মী নির্বাচন করুন', 'error');
          return false;
        }
        staffId = emp.id;
        staffName = emp.name.slice(0, VALIDATION.MAX_NAME_LEN);
        staffInitials = emp.initials.slice(0, VALIDATION.MAX_INITIALS_LEN);
        code = sanitizeCode(input.code);
        const catalog = productCodes.find((c) => c.code === code);
        imageKey = (input.imageKey || catalog?.imageKey || 'classic_white').slice(
          0,
          VALIDATION.MAX_IMAGE_KEY_LEN,
        );
      }

      if (!canWrite() || !user) return false;

      const id = generateDocId('tx');
      const groupId = generateDocId('grp');

      const path = `users/${user.uid}/transactions/${id}`;
      return commitWrite(
        setDoc(doc(db, path), {
          ownerId: user.uid,
          groupId,
          type: input.type,
          staffId,
          staffName,
          staffInitials,
          code,
          imageKey,
          qty,
          price,
          dateISO,
          timeLabel,
          createdAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        path,
        `${input.type} এন্ট্রি সেভ হয়েছে`,
      );
    },
    [user, staff, productCodes, pushToast, canWrite, commitWrite],
  );

  const deleteTransaction = useCallback(
    async (id: string): Promise<boolean> => {
      if (!canWrite() || !user) return false;
      const path = `users/${user.uid}/transactions/${id}`;
      return commitWrite(
        deleteDoc(doc(db, path)),
        OperationType.DELETE,
        path,
        'এন্ট্রি মুছে ফেলা হয়েছে',
        'info',
      );
    },
    [user, canWrite, commitWrite],
  );

  const savePayment = useCallback(
    async (input: {
      id?: string;
      staffId: string;
      type: PaymentType;
      amount: number;
      note: string;
      dateISO: string;
    }): Promise<boolean> => {
      const amount = clamp(Math.round(input.amount), 1, VALIDATION.MAX_AMOUNT);
      const note = input.note.trim().slice(0, VALIDATION.MAX_NOTE_LEN);

      if (input.id) {
        if (!canWrite() || !user) return false;
        const path = `users/${user.uid}/payments/${input.id}`;
        return commitWrite(
          updateDoc(doc(db, path), {
            type: input.type,
            amount,
            note,
            updatedAt: serverTimestamp(),
          }),
          OperationType.UPDATE,
          path,
          'পেমেন্ট আপডেট হয়েছে',
        );
      }

      const emp = staff.find((s) => s.id === input.staffId);
      if (!emp) {
        pushToast('একজন কর্মী নির্বাচন করুন', 'error');
        return false;
      }

      if (!canWrite() || !user) return false;

      const id = generateDocId('pay');
      const dateISO = VALIDATION.DATE_REGEX.test(input.dateISO) ? input.dateISO : getTodayISO();
      const timeLabel = getCurrentTimeBangla().slice(0, VALIDATION.MAX_TIME_LABEL_LEN);

      const path = `users/${user.uid}/payments/${id}`;
      return commitWrite(
        setDoc(doc(db, path), {
          ownerId: user.uid,
          staffId: emp.id,
          staffName: emp.name.slice(0, VALIDATION.MAX_NAME_LEN),
          staffInitials: emp.initials.slice(0, VALIDATION.MAX_INITIALS_LEN),
          type: input.type,
          amount,
          note,
          dateISO,
          timeLabel,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        path,
        'পেমেন্ট সেভ হয়েছে',
      );
    },
    [user, staff, pushToast, canWrite, commitWrite],
  );

  const deletePayment = useCallback(
    async (id: string): Promise<boolean> => {
      if (!canWrite() || !user) return false;
      const path = `users/${user.uid}/payments/${id}`;
      return commitWrite(
        deleteDoc(doc(db, path)),
        OperationType.DELETE,
        path,
        'পেমেন্ট মুছে ফেলা হয়েছে',
        'info',
      );
    },
    [user, canWrite, commitWrite],
  );

  return (
    <StoreContext.Provider
      value={{
        route,
        setRoute,
        dailyEntryTab,
        openDailyEntry,
        menuOpen,
        setMenuOpen,
        user,
        authReady,
        authLoading,
        dataLoading,
        isOnline,
        hasPendingWrites,
        isFromCache,
        syncError,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        resendVerificationEmail,
        refreshAuthUser,
        signOutUser,
        staff,
        productCodes,
        transactions,
        payments,
        staffAggregates: analytics.staffAggregates,
        codeAggregates: analytics.codeAggregates,
        sellSummaries: analytics.sellSummaries,
        buySummaries: analytics.buySummaries,
        totalStockInHand: analytics.totalStockInHand,
        activeStaffCount: analytics.activeStaffCount,
        todayStats: analytics.todayStats,
        financialTotals: analytics.financialTotals,
        saveStaff,
        saveStaffPin,
        deleteStaff,
        saveProductCode,
        deleteProductCode,
        addTransaction,
        deleteTransaction,
        savePayment,
        deletePayment,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
