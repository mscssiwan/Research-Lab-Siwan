import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  SEED_AUDIT_LOGS,
  SEED_BIOMARKER_HISTORY,
  SEED_BOOKINGS,
  SEED_CMS,
  SEED_COUPONS,
  SEED_FAMILY_MEMBERS,
  SEED_PACKAGES,
  SEED_PAYMENT_CONFIG,
  SEED_PHLEBOTOMISTS,
  SEED_PRESCRIPTIONS,
  SEED_TESTS,
  SEED_USERS,
} from '../data/seedData';
import type {
  AuditLog,
  BiomarkerHistorySeries,
  Booking,
  BookingStatus,
  CartItem,
  CmsConfig,
  Coupon,
  FamilyMember,
  HealthPackage,
  LabReport,
  LabTest,
  PaymentConfig,
  PaymentMethod,
  Phlebotomist,
  PrescriptionRequest,
  ToastMessage,
  UserAccount,
  UserRole,
  WhatsAppDispatchLog,
} from '../types/lab';

const STORAGE_KEY = 'swasthpath_lab_state_v11';

interface PersistedState {
  tests: LabTest[];
  packages: HealthPackage[];
  bookings: Booking[];
  prescriptions: PrescriptionRequest[];
  coupons: Coupon[];
  phlebotomists: Phlebotomist[];
  users: UserAccount[];
  familyMembers: FamilyMember[];
  biomarkerHistory: BiomarkerHistorySeries[];
  cms: CmsConfig;
  paymentConfig: PaymentConfig;
  auditLogs: AuditLog[];
  whatsappLogs: WhatsAppDispatchLog[];
}

function getDefaultPersistedState(): PersistedState {
  return {
    tests: SEED_TESTS,
    packages: SEED_PACKAGES,
    bookings: SEED_BOOKINGS,
    prescriptions: SEED_PRESCRIPTIONS,
    coupons: SEED_COUPONS,
    phlebotomists: SEED_PHLEBOTOMISTS,
    users: SEED_USERS,
    familyMembers: SEED_FAMILY_MEMBERS,
    biomarkerHistory: SEED_BIOMARKER_HISTORY,
    cms: SEED_CMS,
    paymentConfig: SEED_PAYMENT_CONFIG,
    auditLogs: SEED_AUDIT_LOGS,
    whatsappLogs: [],
  };
}

const storageAdapter = {
  load(): PersistedState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultPersistedState();
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const defaults = getDefaultPersistedState();
      const rawUsers = parsed.users?.length ? parsed.users : defaults.users;
      const migratedUsers = rawUsers.map((u) => {
        if (
          u.id === 'user-admin-1' ||
          u.id === 'user-dev-1' ||
          u.email.endsWith('@swasthpath.in') ||
          u.name.includes('Kavita Mehta') ||
          u.name.includes('Arjun Malhotra')
        ) {
          return {
            ...u,
            name: defaults.cms.contactPerson || 'Mohammad Golam Sabir',
            email: defaults.cms.supportEmail,
            phone: defaults.cms.helplinePhone,
          };
        }
        return u;
      });
      // Ensure default demo Franchisee Owner exists even on previously cached sessions
      const hasFranchisee = migratedUsers.some((u) => u.role === 'franchisee');
      if (!hasFranchisee) {
        const seedFranchisee = defaults.users.find((u) => u.role === 'franchisee');
        if (seedFranchisee) {
          migratedUsers.push(seedFranchisee);
        }
      }

      const seedTestMap = new Map(defaults.tests.map((t) => [t.id, t]));
      const migratedTests = (parsed.tests?.length ? parsed.tests : defaults.tests).map((t) => ({
        ...t,
        franchisePrice:
          t.franchisePrice ??
          seedTestMap.get(t.id)?.franchisePrice ??
          Math.max(10, Math.round((t.price * 0.48) / 10) * 10),
      }));

      const seedPkgMap = new Map(defaults.packages.map((p) => [p.id, p]));
      const migratedPackages = (parsed.packages?.length ? parsed.packages : defaults.packages).map((p) => ({
        ...p,
        franchisePrice:
          p.franchisePrice ??
          seedPkgMap.get(p.id)?.franchisePrice ??
          Math.max(10, Math.round((p.price * 0.48) / 10) * 10),
      }));

      const migratedAuditLogs = (parsed.auditLogs ?? defaults.auditLogs).map((log) =>
        log.actorName.includes('Kavita Mehta') || log.actorName.includes('Arjun Malhotra')
          ? { ...log, actorName: defaults.cms.contactPerson || 'Mohammad Golam Sabir' }
          : log
      );
      return {
        tests: migratedTests,
        packages: migratedPackages,
        bookings: parsed.bookings?.length ? parsed.bookings : defaults.bookings,
        prescriptions: parsed.prescriptions ?? defaults.prescriptions,
        coupons: parsed.coupons ?? defaults.coupons,
        phlebotomists: parsed.phlebotomists?.length ? parsed.phlebotomists : defaults.phlebotomists,
        users: migratedUsers,
        familyMembers: parsed.familyMembers?.length ? parsed.familyMembers : defaults.familyMembers,
        biomarkerHistory: parsed.biomarkerHistory?.length ? parsed.biomarkerHistory : defaults.biomarkerHistory,
        cms: parsed.cms ? { ...defaults.cms, ...parsed.cms } : defaults.cms,
        paymentConfig: parsed.paymentConfig ? { ...defaults.paymentConfig, ...parsed.paymentConfig } : defaults.paymentConfig,
        auditLogs: migratedAuditLogs,
        whatsappLogs: parsed.whatsappLogs ?? [],
      };
    } catch {
      return getDefaultPersistedState();
    }
  },
  save(state: PersistedState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors cleanly
    }
  },
  reset(): PersistedState {
    const defaults = getDefaultPersistedState();
    this.save(defaults);
    return defaults;
  },
};

export type ConsumerTab = 'catalog' | 'bookings' | 'vault' | 'tools';

function getRoleFromLocation(): UserRole {
  if (typeof window === 'undefined') return 'consumer';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const portal = (new URLSearchParams(window.location.search).get('portal') ?? '').toLowerCase();
  if (path.startsWith('/developer') || hash.startsWith('#/developer') || portal === 'developer') {
    return 'developer';
  }
  if (path.startsWith('/franchisee') || hash.startsWith('#/franchisee') || portal === 'franchisee') {
    return 'franchisee';
  }
  if (path.startsWith('/admin') || hash.startsWith('#/admin') || portal === 'admin') {
    return 'admin';
  }
  return 'consumer';
}

interface LabContextValue {
  activeRole: UserRole;
  loggedInUserByRole: Record<UserRole, UserAccount | null>;
  currentUser: UserAccount | null;
  consumerTab: ConsumerTab;
  setConsumerTab: (tab: ConsumerTab) => void;
  loginModalRole: UserRole | null;
  setLoginModalRole: (role: UserRole | null) => void;
  switchRole: (role: UserRole, bypassAuth?: boolean) => void;
  authenticateUser: (role: UserRole, emailOrPhone: string, password?: string) => { ok: boolean; error?: string };
  registerConsumer: (name: string, email: string, phone: string, password: string) => UserAccount;
  logoutRole: (role: UserRole) => void;

  tests: LabTest[];
  packages: HealthPackage[];
  bookings: Booking[];
  prescriptions: PrescriptionRequest[];
  coupons: Coupon[];
  phlebotomists: Phlebotomist[];
  users: UserAccount[];
  familyMembers: FamilyMember[];
  biomarkerHistory: BiomarkerHistorySeries[];
  cms: CmsConfig;
  paymentConfig: PaymentConfig;
  auditLogs: AuditLog[];
  whatsappLogs: WhatsAppDispatchLog[];

  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  createBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'status'>) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus, phlebotomistId?: string) => void;
  recordBookingPayment: (bookingId: string, amountReceived: number, method: PaymentMethod, txRef?: string) => void;
  sendWhatsappReminders: (bookingIds: string[]) => WhatsAppDispatchLog[];
  activateMicroKit: (bookingId: string, kitBarcode: string, returnSlot: string) => void;
  bookReportVideoConsult: (bookingId: string, doctorName: string, slot: string) => void;
  publishBookingReport: (bookingId: string, report: LabReport) => void;
  submitPrescription: (rx: Omit<PrescriptionRequest, 'id' | 'createdAt' | 'status'>) => PrescriptionRequest;
  markPrescriptionConverted: (rxId: string, bookingId: string) => void;
  addFamilyMember: (member: Omit<FamilyMember, 'id'>) => FamilyMember;

  toggleTestAvailability: (testId: string) => void;
  togglePackageAvailability: (packageId: string) => void;
  upsertTest: (test: LabTest) => void;
  deleteTest: (testId: string) => void;
  upsertPackage: (pkg: HealthPackage) => void;
  deletePackage: (packageId: string) => void;
  upsertCoupon: (coupon: Coupon) => void;
  toggleCoupon: (code: string) => void;

  createAdminUser: (name: string, email: string, phone: string, passwordHint: string) => void;
  createFranchiseeUser: (
    name: string,
    centerName: string,
    email: string,
    phone: string,
    passwordHint: string,
    centerCode?: string
  ) => void;
  updateFranchiseeCredentials: (
    userId: string,
    updates: { name: string; centerName: string; email: string; phone: string; passwordHint: string }
  ) => void;
  toggleUserStatus: (userId: string) => void;
  updateUserPermissions: (userId: string, permissions: UserAccount['permissions']) => void;
  updateCms: (cms: CmsConfig) => void;
  updatePaymentConfig: (config: PaymentConfig) => void;
  resetDemoData: () => void;

  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const LabContext = createContext<LabContextValue | null>(null);

export const LabProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => storageAdapter.load());
  const [activeRole, setActiveRole] = useState<UserRole>(() => getRoleFromLocation());
  const [consumerTab, setConsumerTab] = useState<ConsumerTab>('catalog');
  const [loginModalRole, setLoginModalRole] = useState<UserRole | null>(null);

  const [loggedInUserByRole, setLoggedInUserByRole] = useState<Record<UserRole, UserAccount | null>>(() => ({
    consumer: state.users.find((u) => u.role === 'consumer') ?? null,
    franchisee: null,
    admin: null,
    developer: null,
  }));

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    storageAdapter.save(state);
  }, [state]);

  useEffect(() => {
    const syncFromUrl = () => {
      setActiveRole(getRoleFromLocation());
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const appendLog = (
    prevLogs: AuditLog[],
    actor: UserAccount | null,
    role: UserRole,
    action: string,
    target: string,
    details: string
  ): AuditLog[] => {
    const entry: AuditLog = {
      id: `LOG-${Date.now().toString().slice(-5)}`,
      timestamp: new Date().toISOString(),
      actorName: actor?.name ?? `${role.toUpperCase()} Operator`,
      actorRole: role,
      action,
      target,
      details,
    };
    return [entry, ...prevLogs];
  };

  const currentUser = loggedInUserByRole[activeRole];

  const syncUrlToRole = (role: UserRole) => {
    if (typeof window === 'undefined') return;
    const targetPath =
      role === 'admin'
        ? '/admin'
        : role === 'developer'
        ? '/developer'
        : role === 'franchisee'
        ? '/franchisee'
        : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const switchRole = (role: UserRole, bypassAuth = false) => {
    syncUrlToRole(role);
    if (role === 'consumer') {
      setActiveRole('consumer');
      setLoginModalRole(null);
      return;
    }
    if (loggedInUserByRole[role] || bypassAuth) {
      if (!loggedInUserByRole[role] && bypassAuth) {
        const defaultAcct = state.users.find((u) => u.role === role && u.status === 'Active');
        if (defaultAcct) {
          setLoggedInUserByRole((prev) => ({ ...prev, [role]: defaultAcct }));
        }
      }
      setActiveRole(role);
      setLoginModalRole(null);
      const roleLabel =
        role === 'admin' ? 'Admin' : role === 'franchisee' ? 'Franchisee Partner' : 'Developer';
      pushToast({ type: 'info', title: `Signed in to ${roleLabel} Panel` });
    } else {
      setActiveRole(role);
      setLoginModalRole(null);
    }
  };

  const authenticateUser = (role: UserRole, emailOrPhone: string, password?: string) => {
    const normalized = emailOrPhone.trim().toLowerCase();
    const matched = state.users.find(
      (u) =>
        u.role === role &&
        (u.email.toLowerCase() === normalized ||
          (u.centerCode && u.centerCode.toLowerCase() === normalized) ||
          u.phone.replace(/\s+/g, '') === normalized.replace(/\s+/g, ''))
    );

    if (!matched) {
      return { ok: false, error: `No ${role} account found for "${emailOrPhone}".` };
    }
    if (matched.status === 'Suspended') {
      return { ok: false, error: 'This account is suspended by the System Administrator.' };
    }
    if (password && matched.passwordHint && password !== matched.passwordHint) {
      return { ok: false, error: `Incorrect password. (Demo hint: ${matched.passwordHint})` };
    }

    setLoggedInUserByRole((prev) => ({ ...prev, [role]: matched }));
    setActiveRole(role);
    setLoginModalRole(null);
    pushToast({ type: 'success', title: `Signed in as ${matched.name}` });
    return { ok: true };
  };

  const registerConsumer = (name: string, email: string, phone: string, password: string) => {
    const newUser: UserAccount = {
      id: `user-consumer-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role: 'consumer',
      status: 'Active',
      passwordHint: password || 'patient123',
      permissions: { manageBookings: false, uploadReports: false, toggleCatalog: false, manageCoupons: false },
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    setLoggedInUserByRole((prev) => ({ ...prev, consumer: newUser }));
    setActiveRole('consumer');
    setLoginModalRole(null);
    pushToast({ type: 'success', title: `Welcome, ${newUser.name}!`, description: 'Patient portal account created.' });
    return newUser;
  };

  const logoutRole = (role: UserRole) => {
    setLoggedInUserByRole((prev) => ({ ...prev, [role]: null }));
    pushToast({ type: 'info', title: `Signed out of ${role} session` });
  };

  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      if (prev.some((c) => c.itemId === item.itemId)) {
        pushToast({ type: 'info', title: `${item.name} is already in your cart` });
        return prev;
      }
      pushToast({ type: 'success', title: `Added ${item.name}`, description: `₹${item.price.toLocaleString('en-IN')}` });
      return [...prev, item];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  const clearCart = () => setCart([]);

  const createBooking = (input: Omit<Booking, 'id' | 'createdAt' | 'status'>): Booking => {
    const num = Math.floor(8510 + Math.random() * 1480);
    const id = input.orderType === 'franchisee' ? `FR-2026-${num}` : `SP-2026-${num}`;
    const isMicroKit = input.collectionMode === 'Self-Collection Micro-Kit';

    const newBooking: Booking = {
      ...input,
      id,
      createdAt: new Date().toISOString(),
      status: 'Booked',
      paidAmount: input.paymentStatus === 'Paid' ? input.totalAmount : (input.paidAmount ?? 0),
      paymentDueDate: input.paymentDueDate ?? input.collectionDate,
      custodyTelemetry: input.custodyTelemetry ?? {
        vacutainerBarcode: `SP-VAC-${num}10`,
        coldChainTempC: 4.0,
        coldChainStatus: isMicroKit ? 'Ambient Micro-Kit' : 'Awaiting Pickup',
      },
      microKit: isMicroKit
        ? input.microKit ?? {
            kitBarcode: `KIT-SP-${num}`,
            kitActivated: false,
            kitStage: 'Kit Dispatched',
          }
        : undefined,
    };

    setState((prev) => ({
      ...prev,
      bookings: [newBooking, ...prev.bookings],
      auditLogs: appendLog(
        prev.auditLogs,
        currentUser,
        activeRole,
        'BOOKING_CREATED',
        id,
        `Booked ${input.items.length} item(s) for ${input.patient.name} (${input.collectionMode} · ₹${input.totalAmount})`
      ),
    }));
    pushToast({
      type: 'success',
      title: `Booking Confirmed: ${id}`,
      description: `${input.collectionMode} scheduled for ${input.collectionDate}`,
    });
    return newBooking;
  };

  const updateBookingStatus = (bookingId: string, status: BookingStatus, phlebotomistId?: string) => {
    setState((prev) => {
      const phleb = phlebotomistId ? prev.phlebotomists.find((p) => p.id === phlebotomistId) : undefined;
      const nowLabel = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      const updated = prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        const prevTelemetry = b.custodyTelemetry ?? {
          vacutainerBarcode: `SP-VAC-${b.id.slice(-4)}01`,
          coldChainTempC: 4.1,
          coldChainStatus: 'Awaiting Pickup' as const,
        };
        const nextTelemetry = {
          ...prevTelemetry,
          coldChainStatus:
            status === 'Sample Collected' || status === 'Testing in Lab' || status === 'Report Ready'
              ? ('2°C-8°C Verified' as const)
              : prevTelemetry.coldChainStatus,
          collectedAt:
            status === 'Sample Collected' && !prevTelemetry.collectedAt
              ? `${b.collectionDate} ${nowLabel}`
              : prevTelemetry.collectedAt,
          labAccessionedAt:
            status === 'Testing in Lab' && !prevTelemetry.labAccessionedAt
              ? `${b.collectionDate} ${nowLabel}`
              : prevTelemetry.labAccessionedAt,
          analyzerId:
            status === 'Testing in Lab' && !prevTelemetry.analyzerId
              ? 'Roche Cobas 8000 #1'
              : prevTelemetry.analyzerId,
        };

        return {
          ...b,
          status,
          custodyTelemetry: nextTelemetry,
          ...(phleb
            ? {
                phlebotomistId: phleb.id,
                phlebotomistName: phleb.name,
                phlebotomistPhone: phleb.phone,
              }
            : {}),
        };
      });

      return {
        ...prev,
        bookings: updated,
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'BOOKING_STATUS_UPDATED',
          bookingId,
          `Status changed to ${status}${phleb ? ` · Assigned ${phleb.name}` : ''}`
        ),
      };
    });
    pushToast({ type: 'success', title: `Updated ${bookingId}`, description: `Status: ${status}` });
  };

  const recordBookingPayment = (
    bookingId: string,
    amountReceived: number,
    method: PaymentMethod,
    txRef?: string
  ) => {
    const cleanAmount = Math.max(0, Math.round(amountReceived));
    if (cleanAmount <= 0) {
      pushToast({ type: 'error', title: 'Enter a valid payment amount greater than ₹0' });
      return;
    }

    setState((prev) => {
      const nowIso = new Date().toISOString();
      let settledLabel = '';
      const updated = prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        const alreadyPaid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
        const nextPaid = Math.min(b.totalAmount, alreadyPaid + cleanAmount);
        const isFullyPaid = nextPaid >= b.totalAmount;
        settledLabel = isFullyPaid ? 'Paid in Full' : `Partial ₹${nextPaid}/₹${b.totalAmount}`;
        return {
          ...b,
          paidAmount: nextPaid,
          paymentMethod: method,
          paymentStatus: isFullyPaid ? ('Paid' as const) : ('Pending Collection' as const),
          paymentCollectedAt: nowIso,
          transactionRef: txRef?.trim() || b.transactionRef || `${method.toUpperCase()}-${Date.now().toString().slice(-6)}`,
        };
      });

      return {
        ...prev,
        bookings: updated,
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'PAYMENT_RECORDED',
          bookingId,
          `Recorded ₹${cleanAmount} via ${method} (${settledLabel})`
        ),
      };
    });

    pushToast({
      type: 'success',
      title: `Payment Recorded for ${bookingId}`,
      description: `₹${cleanAmount.toLocaleString('en-IN')} received via ${method}`,
    });
  };

  const sendWhatsappReminders = (bookingIds: string[]): WhatsAppDispatchLog[] => {
    const idSet = new Set(bookingIds);
    const nowIso = new Date().toISOString();
    const createdLogs: WhatsAppDispatchLog[] = [];

    state.bookings.forEach((b) => {
      if (!idSet.has(b.id)) return;
      const paid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
      const dueAmount = Math.max(0, b.totalAmount - paid);
      if (dueAmount <= 0) return;

      const dueDate = b.paymentDueDate ?? b.collectionDate;
      const servicesSummary = b.items.map((i) => i.name).join(', ');
      const messageText = `Namaste ${b.patient.name}, gentle payment reminder from ${state.cms.labName} for Booking ${b.id}. Service: ${servicesSummary} | Date: ${dueDate} | Pending Due: ₹${dueAmount.toLocaleString('en-IN')}. Pay via UPI: ${state.paymentConfig.upiMerchantVpa} or helpline ${state.cms.helplinePhone}. Thank you!`;

      createdLogs.push({
        id: `WA-${Date.now().toString().slice(-5)}-${b.id.slice(-4)}`,
        bookingId: b.id,
        patientName: b.patient.name,
        phone: b.patient.phone,
        dueAmount,
        dueDate,
        servicesSummary,
        messageText,
        sentAt: nowIso,
        triggeredBy: currentUser?.name ?? 'Lab Admin',
      });
    });

    if (createdLogs.length === 0) {
      pushToast({ type: 'info', title: 'No pending due balances selected for WhatsApp reminder' });
      return [];
    }

    const sentBookingIds = new Set(createdLogs.map((l) => l.bookingId));

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        sentBookingIds.has(b.id)
          ? {
              ...b,
              lastWhatsappReminderAt: nowIso,
              reminderCount: (b.reminderCount ?? 0) + 1,
            }
          : b
      ),
      whatsappLogs: [...createdLogs, ...prev.whatsappLogs],
      auditLogs: appendLog(
        prev.auditLogs,
        currentUser,
        activeRole,
        'WHATSAPP_DUE_REMINDER_SENT',
        `${createdLogs.length} Patient(s)`,
        `Dispatched WhatsApp due reminders with amount, date & service for: ${createdLogs
          .map((l) => `${l.patientName} (₹${l.dueAmount})`)
          .join(', ')}`
      ),
    }));

    pushToast({
      type: 'success',
      title: `WhatsApp Reminders Sent (${createdLogs.length})`,
      description: 'Included due amount, service date, test names & UPI ID for all selected dues.',
    });

    return createdLogs;
  };

  const activateMicroKit = (bookingId: string, kitBarcode: string, returnSlot: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId) return b;
        return {
          ...b,
          status: 'Sample Collected',
          microKit: {
            kitBarcode: kitBarcode.trim().toUpperCase(),
            kitActivated: true,
            returnPickupScheduled: returnSlot,
            kitStage: 'Sample Activated',
          },
        };
      }),
      auditLogs: appendLog(
        prev.auditLogs,
        currentUser,
        activeRole,
        'MICRO_KIT_ACTIVATED',
        bookingId,
        `Activated self-collection kit ${kitBarcode.trim().toUpperCase()} for pickup (${returnSlot})`
      ),
    }));
    pushToast({
      type: 'success',
      title: `Micro-Kit ${kitBarcode.trim().toUpperCase()} Activated`,
      description: `Return courier scheduled for ${returnSlot}`,
    });
  };

  const bookReportVideoConsult = (bookingId: string, doctorName: string, slot: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => {
        if (b.id !== bookingId || !b.report) return b;
        const existingPlan = b.report.actionPlan ?? {
          summaryHeadline: 'Clinician Guided Health Optimization',
          dietFocus: ['Balanced whole-food Indian diet with adequate protein and fiber.'],
          lifestyleSteps: ['Maintain 7.5 hours sleep and 30 minutes daily movement.'],
          retestInDays: 90,
        };
        return {
          ...b,
          report: {
            ...b.report,
            actionPlan: {
              ...existingPlan,
              videoConsultBooked: {
                doctorName,
                slot,
                bookedAt: new Date().toISOString(),
              },
            },
          },
        };
      }),
      auditLogs: appendLog(
        prev.auditLogs,
        currentUser,
        activeRole,
        'TELE_CONSULT_BOOKED',
        bookingId,
        `Booked 15-min video review with ${doctorName} (${slot})`
      ),
    }));
    pushToast({
      type: 'success',
      title: 'Video Consult Confirmed',
      description: `${doctorName} · ${slot}`,
    });
  };

  const publishBookingReport = (bookingId: string, report: LabReport) => {
    setState((prev) => {
      const targetBooking = prev.bookings.find((b) => b.id === bookingId);
      const hasAbnormal = report.results.some((r) => r.flag === 'High' || r.flag === 'Low');
      const enrichedReport: LabReport = {
        ...report,
        actionPlan: report.actionPlan ?? {
          summaryHeadline: hasAbnormal
            ? 'Targeted Follow-Up & Lifestyle Action Plan'
            : 'Peak Wellness Maintenance Plan',
          dietFocus: hasAbnormal
            ? [
                'Prioritize home-cooked fiber-rich meals, green vegetables, and lean protein.',
                'Reduce added sugars, refined flour, and trans-fats until follow-up review.',
              ]
            : ['Continue balanced nutrition, hydration (2.5L/day), and micronutrient diversity.'],
          lifestyleSteps: [
            'Schedule 30–40 minutes of daily brisk activity and consistent sleep timing.',
            'Track your biomarker trend in Family Health Vault before your next checkup.',
          ],
          retestInDays: hasAbnormal ? 90 : 180,
        },
      };

      // Also sync numeric values into biomarkerHistory for matching familyMemberId
      let nextHistory = [...prev.biomarkerHistory];
      const memberId = targetBooking?.patient.familyMemberId;
      if (memberId) {
        const today = new Date().toISOString().slice(0, 10);
        enrichedReport.results.forEach((res) => {
          const numVal = Number(res.value);
          if (Number.isNaN(numVal)) return;
          const idx = nextHistory.findIndex(
            (h) => h.memberId === memberId && h.parameterId === res.parameterId
          );
          if (idx >= 0) {
            const existing = nextHistory[idx];
            const filteredPts = existing.points.filter((p) => p.date !== today);
            nextHistory[idx] = {
              ...existing,
              points: [...filteredPts, { date: today, value: numVal }],
            };
          }
        });
      }

      return {
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'Report Ready', report: enrichedReport } : b
        ),
        biomarkerHistory: nextHistory,
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'REPORT_PUBLISHED',
          bookingId,
          `Published lab report ${report.reportNumber} with ${report.results.length} parameters`
        ),
      };
    });
    pushToast({
      type: 'success',
      title: `Report Published for ${bookingId}`,
      description: 'Patient can now view Optimal Ranges, AI Explanation & Action Plan.',
    });
  };

  const submitPrescription = (rx: Omit<PrescriptionRequest, 'id' | 'createdAt' | 'status'>): PrescriptionRequest => {
    const created: PrescriptionRequest = {
      ...rx,
      id: `RX-2026-${Math.floor(310 + Math.random() * 680)}`,
      createdAt: new Date().toISOString(),
      status: 'Pending Review',
    };
    setState((prev) => ({
      ...prev,
      prescriptions: [created, ...prev.prescriptions],
    }));
    pushToast({
      type: 'success',
      title: `Prescription Uploaded (${created.id})`,
      description: 'Our lab desk will review and schedule your booking shortly.',
    });
    return created;
  };

  const markPrescriptionConverted = (rxId: string, bookingId: string) => {
    setState((prev) => ({
      ...prev,
      prescriptions: prev.prescriptions.map((r) =>
        r.id === rxId ? { ...r, status: 'Converted to Booking', convertedBookingId: bookingId } : r
      ),
      auditLogs: appendLog(
        prev.auditLogs,
        currentUser,
        activeRole,
        'PRESCRIPTION_CONVERTED',
        rxId,
        `Converted prescription request into booking ${bookingId}`
      ),
    }));
  };

  const addFamilyMember = (member: Omit<FamilyMember, 'id'>): FamilyMember => {
    const created: FamilyMember = {
      ...member,
      id: `fam-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      familyMembers: [...prev.familyMembers, created],
    }));
    pushToast({ type: 'success', title: `Added ${created.name} to Family Health Vault` });
    return created;
  };

  const toggleTestAvailability = (testId: string) => {
    setState((prev) => {
      const target = prev.tests.find((t) => t.id === testId);
      const nextAvail = !target?.available;
      return {
        ...prev,
        tests: prev.tests.map((t) => (t.id === testId ? { ...t, available: nextAvail } : t)),
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'TEST_AVAILABILITY_TOGGLED',
          target?.name ?? testId,
          `Marked as ${nextAvail ? 'In Stock' : 'Temporarily Unavailable'}`
        ),
      };
    });
    pushToast({ type: 'info', title: 'Test availability updated' });
  };

  const togglePackageAvailability = (packageId: string) => {
    setState((prev) => {
      const target = prev.packages.find((p) => p.id === packageId);
      const nextAvail = !target?.available;
      return {
        ...prev,
        packages: prev.packages.map((p) => (p.id === packageId ? { ...p, available: nextAvail } : p)),
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'PACKAGE_AVAILABILITY_TOGGLED',
          target?.name ?? packageId,
          `Marked as ${nextAvail ? 'In Stock' : 'Temporarily Unavailable'}`
        ),
      };
    });
    pushToast({ type: 'info', title: 'Package availability updated' });
  };

  const upsertTest = (test: LabTest) => {
    setState((prev) => {
      const exists = prev.tests.some((t) => t.id === test.id);
      return {
        ...prev,
        tests: exists ? prev.tests.map((t) => (t.id === test.id ? test : t)) : [test, ...prev.tests],
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          exists ? 'MASTER_TEST_UPDATED' : 'MASTER_TEST_CREATED',
          test.name,
          `${test.code} · ₹${test.price} · ${test.parameters.length} parameters`
        ),
      };
    });
    pushToast({
      type: 'success',
      title: `${test.available ? 'Published test' : 'Saved test (Paused)'}: ${test.name}`,
      description: test.available ? 'Now live on storefront catalog.' : 'Hidden from storefront until published.',
    });
  };

  const deleteTest = (testId: string) => {
    setState((prev) => {
      const target = prev.tests.find((t) => t.id === testId);
      return {
        ...prev,
        tests: prev.tests.filter((t) => t.id !== testId),
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'MASTER_TEST_DELETED',
          target?.name ?? testId,
          'Removed test from master catalog'
        ),
      };
    });
    pushToast({ type: 'info', title: 'Test deleted from master catalog' });
  };

  const upsertPackage = (pkg: HealthPackage) => {
    setState((prev) => {
      const exists = prev.packages.some((p) => p.id === pkg.id);
      return {
        ...prev,
        packages: exists ? prev.packages.map((p) => (p.id === pkg.id ? pkg : p)) : [pkg, ...prev.packages],
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          exists ? 'MASTER_PACKAGE_UPDATED' : 'MASTER_PACKAGE_CREATED',
          pkg.name,
          `${pkg.code} · ₹${pkg.price} · ${pkg.totalParametersCount} parameters`
        ),
      };
    });
    pushToast({
      type: 'success',
      title: `${pkg.available ? 'Published package' : 'Saved package (Paused)'}: ${pkg.name}`,
      description: pkg.available ? 'Now live on storefront catalog.' : 'Hidden from storefront until published.',
    });
  };

  const deletePackage = (packageId: string) => {
    setState((prev) => {
      const target = prev.packages.find((p) => p.id === packageId);
      return {
        ...prev,
        packages: prev.packages.filter((p) => p.id !== packageId),
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'MASTER_PACKAGE_DELETED',
          target?.name ?? packageId,
          'Removed package from master catalog'
        ),
      };
    });
    pushToast({ type: 'info', title: 'Package deleted from master catalog' });
  };

  const upsertCoupon = (coupon: Coupon) => {
    setState((prev) => {
      const exists = prev.coupons.some((c) => c.code === coupon.code);
      return {
        ...prev,
        coupons: exists ? prev.coupons.map((c) => (c.code === coupon.code ? coupon : c)) : [coupon, ...prev.coupons],
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          exists ? 'COUPON_UPDATED' : 'COUPON_CREATED',
          coupon.code,
          `${coupon.discountType === 'percent' ? `${coupon.value}%` : `₹${coupon.value}`} off (min ₹${coupon.minOrder})`
        ),
      };
    });
    pushToast({ type: 'success', title: `Coupon ${coupon.code} saved` });
  };

  const toggleCoupon = (code: string) => {
    setState((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => (c.code === code ? { ...c, active: !c.active } : c)),
      auditLogs: appendLog(prev.auditLogs, currentUser, activeRole, 'COUPON_TOGGLED', code, 'Toggled coupon active state'),
    }));
    pushToast({ type: 'info', title: `Updated coupon ${code}` });
  };

  const createAdminUser = (name: string, email: string, phone: string, passwordHint: string) => {
    const newAdmin: UserAccount = {
      id: `user-admin-${Date.now()}`,
      name,
      email,
      phone,
      role: 'admin',
      status: 'Active',
      passwordHint: passwordHint || 'admin@2026',
      permissions: { manageBookings: true, uploadReports: true, toggleCatalog: true, manageCoupons: true },
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newAdmin],
      auditLogs: appendLog(prev.auditLogs, currentUser, activeRole, 'ADMIN_CREATED', email, `Created Admin account for ${name}`),
    }));
    pushToast({ type: 'success', title: `Created Admin: ${name}` });
  };

  const createFranchiseeUser = (
    name: string,
    centerName: string,
    email: string,
    phone: string,
    passwordHint: string,
    customCenterCode?: string
  ) => {
    const trimmedEmail = email.trim();
    const normalized = trimmedEmail.toLowerCase();
    const duplicate = state.users.some(
      (u) => u.role === 'franchisee' && u.email.toLowerCase() === normalized
    );
    if (duplicate) {
      pushToast({
        type: 'error',
        title: 'User ID already exists',
        description: `A franchisee with "${trimmedEmail}" already exists.`,
      });
      return;
    }
    const centerCode = customCenterCode?.trim().toUpperCase() || `FR-SWN-${Math.floor(100 + Math.random() * 899)}`;
    const newPartner: UserAccount = {
      id: `user-franchisee-${Date.now()}`,
      name: name.trim(),
      centerName: centerName.trim() || `${name.trim()} Collection Centre`,
      centerCode,
      email: trimmedEmail,
      phone: phone.trim(),
      role: 'franchisee',
      status: 'Active',
      passwordHint: passwordHint.trim() || 'partner@2026',
      permissions: { manageBookings: false, uploadReports: false, toggleCatalog: false, manageCoupons: false },
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newPartner],
      auditLogs: appendLog(
        prev.auditLogs,
        currentUser,
        activeRole,
        'FRANCHISEE_CREATED',
        trimmedEmail,
        `Created Franchisee Partner (${centerCode}) for ${newPartner.centerName}`
      ),
    }));
    pushToast({
      type: 'success',
      title: `Created Franchisee: ${newPartner.centerName}`,
      description: `User ID: ${trimmedEmail} · Code: ${centerCode}`,
    });
  };

  const updateFranchiseeCredentials = (
    userId: string,
    updates: { name: string; centerName: string; email: string; phone: string; passwordHint: string }
  ) => {
    const trimmedEmail = updates.email.trim();
    const normalized = trimmedEmail.toLowerCase();
    const duplicate = state.users.some(
      (u) => u.id !== userId && u.role === 'franchisee' && u.email.toLowerCase() === normalized
    );
    if (duplicate) {
      pushToast({
        type: 'error',
        title: 'User ID already taken',
        description: `Another franchisee is already using "${trimmedEmail}".`,
      });
      return;
    }
    setState((prev) => {
      const target = prev.users.find((u) => u.id === userId);
      const updatedUsers = prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              name: updates.name.trim() || u.name,
              centerName: updates.centerName.trim() || u.centerName,
              email: trimmedEmail || u.email,
              phone: updates.phone.trim() || u.phone,
              passwordHint: updates.passwordHint.trim() || u.passwordHint,
            }
          : u
      );
      return {
        ...prev,
        users: updatedUsers,
        auditLogs: appendLog(
          prev.auditLogs,
          currentUser,
          activeRole,
          'FRANCHISEE_CREDENTIALS_UPDATED',
          target?.centerCode ?? userId,
          `Admin updated credentials for ${updates.centerName.trim() || target?.centerName || userId}`
        ),
      };
    });
    // Keep currently signed-in franchisee session in sync if active
    setLoggedInUserByRole((prev) => {
      if (prev.franchisee?.id !== userId) return prev;
      return {
        ...prev,
        franchisee: {
          ...prev.franchisee,
          name: updates.name.trim() || prev.franchisee.name,
          centerName: updates.centerName.trim() || prev.franchisee.centerName,
          email: trimmedEmail || prev.franchisee.email,
          phone: updates.phone.trim() || prev.franchisee.phone,
          passwordHint: updates.passwordHint.trim() || prev.franchisee.passwordHint,
        },
      };
    });
    pushToast({
      type: 'success',
      title: 'Franchisee Credentials Updated',
      description: `User ID: ${trimmedEmail}`,
    });
  };

  const toggleUserStatus = (userId: string) => {
    setState((prev) => {
      const target = prev.users.find((u) => u.id === userId);
      const nextStatus = target?.status === 'Active' ? 'Suspended' : 'Active';
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)),
        auditLogs: appendLog(prev.auditLogs, currentUser, activeRole, 'USER_STATUS_CHANGED', target?.email ?? userId, `Status -> ${nextStatus}`),
      };
    });
    pushToast({ type: 'info', title: 'User status updated' });
  };

  const updateUserPermissions = (userId: string, permissions: UserAccount['permissions']) => {
    setState((prev) => {
      const target = prev.users.find((u) => u.id === userId);
      return {
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, permissions } : u)),
        auditLogs: appendLog(prev.auditLogs, currentUser, activeRole, 'PERMISSIONS_UPDATED', target?.email ?? userId, 'Updated RBAC module permissions'),
      };
    });
    pushToast({ type: 'success', title: 'Permissions saved' });
  };

  const updateCms = (cms: CmsConfig) => {
    setState((prev) => ({
      ...prev,
      cms,
      auditLogs: appendLog(prev.auditLogs, currentUser, activeRole, 'CMS_CONFIG_UPDATED', cms.labName, 'Updated branding, hero copy, and pincodes'),
    }));
    pushToast({ type: 'success', title: 'CMS & Branding updated' });
  };

  const updatePaymentConfig = (paymentConfig: PaymentConfig) => {
    setState((prev) => ({
      ...prev,
      paymentConfig,
      auditLogs: appendLog(prev.auditLogs, currentUser, activeRole, 'PAYMENT_API_UPDATED', paymentConfig.upiMerchantVpa, 'Updated payment gateway & GST settings'),
    }));
    pushToast({ type: 'success', title: 'Payment & Notification settings saved' });
  };

  const resetDemoData = () => {
    const fresh = storageAdapter.reset();
    setState(fresh);
    setCart([]);
    pushToast({ type: 'info', title: 'Demo data restored to factory defaults' });
  };

  const value = useMemo<LabContextValue>(
    () => ({
      activeRole,
      loggedInUserByRole,
      currentUser,
      consumerTab,
      setConsumerTab,
      loginModalRole,
      setLoginModalRole,
      switchRole,
      authenticateUser,
      registerConsumer,
      logoutRole,
      tests: state.tests,
      packages: state.packages,
      bookings: state.bookings,
      prescriptions: state.prescriptions,
      coupons: state.coupons,
      phlebotomists: state.phlebotomists,
      users: state.users,
      familyMembers: state.familyMembers,
      biomarkerHistory: state.biomarkerHistory,
      cms: state.cms,
      paymentConfig: state.paymentConfig,
      auditLogs: state.auditLogs,
      whatsappLogs: state.whatsappLogs,
      cart,
      isCartOpen,
      setIsCartOpen,
      addToCart,
      removeFromCart,
      clearCart,
      createBooking,
      updateBookingStatus,
      recordBookingPayment,
      sendWhatsappReminders,
      activateMicroKit,
      bookReportVideoConsult,
      publishBookingReport,
      submitPrescription,
      markPrescriptionConverted,
      addFamilyMember,
      toggleTestAvailability,
      togglePackageAvailability,
      upsertTest,
      deleteTest,
      upsertPackage,
      deletePackage,
      upsertCoupon,
      toggleCoupon,
      createAdminUser,
      createFranchiseeUser,
      updateFranchiseeCredentials,
      toggleUserStatus,
      updateUserPermissions,
      updateCms,
      updatePaymentConfig,
      resetDemoData,
      toasts,
      pushToast,
      dismissToast,
    }),
    [activeRole, loggedInUserByRole, currentUser, consumerTab, loginModalRole, state, cart, isCartOpen, toasts]
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
};

export function useLabStore(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) throw new Error('useLabStore must be used inside LabProvider');
  return ctx;
}
