import React, { useMemo, useState } from 'react';
import {
  Building2,
  Lock,
  ArrowRight,
  ArrowLeft,
  LogOut,
  Search,
  ShoppingCart,
  Package,
  FlaskConical,
  ClipboardList,
  IndianRupee,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Building,
  Clock,
  X,
  Plus,
  Trash2,
  FileText,
  TrendingUp,
  BadgePercent,
  Wallet,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { getFranchisePrice, getPartnerMargin } from '../../utils/pricing';
import { QrCodeSvg } from '../shared/QrCodeSvg';
import { PrintableReportModal } from '../consumer/PrintableReportModal';
import type { Booking, CollectionMode, PaymentMethod } from '../../types/lab';

interface PartnerCartItem {
  itemId: string;
  itemType: 'test' | 'package';
  name: string;
  code: string;
  mrp: number;
  retailPrice: number;
  franchisePrice: number;
  parametersCount: number;
  fastingRequired: string;
  turnaroundTime: string;
}

type FranchiseeTab = 'catalog' | 'orders' | 'ledger';

export const FranchiseePanelView: React.FC = () => {
  const {
    currentUser,
    users,
    cms,
    paymentConfig,
    tests,
    packages,
    bookings,
    authenticateUser,
    logoutRole,
    switchRole,
    createBooking,
    recordBookingPayment,
    pushToast,
  } = useLabStore();

  // Auth Login Window state
  const samplePartner = users.find((u) => u.role === 'franchisee' && u.status === 'Active');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Workspace state
  const [activeTab, setActiveTab] = useState<FranchiseeTab>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogType, setCatalogType] = useState<'all' | 'packages' | 'tests'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Private Franchisee Order Cart (strictly isolated from Consumer cart!)
  const [partnerCart, setPartnerCart] = useState<PartnerCartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'review' | 'patient' | 'pay' | 'done'>('review');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Checkout Form
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('32');
  const [patientGender, setPatientGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [patientPhone, setPatientPhone] = useState('');
  const [refDoctor, setRefDoctor] = useState('');
  const [collectionMode, setCollectionMode] = useState<CollectionMode>('Lab Visit');
  const [collectionDate, setCollectionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [collectionSlot, setCollectionSlot] = useState('08:00 AM - 10:00 AM');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('841226');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [txRef, setTxRef] = useState('');

  // Pay Due modal & Report modal
  const [payDueBooking, setPayDueBooking] = useState<Booking | null>(null);
  const [payDueMethod, setPayDueMethod] = useState<PaymentMethod>('UPI');
  const [payDueRef, setPayDueRef] = useState('');
  const [reportBooking, setReportBooking] = useState<Booking | null>(null);

  const isAuthenticated = currentUser && currentUser.role === 'franchisee';

  // Hooks MUST run unconditionally before early return
  const partnerOrders = useMemo(() => {
    if (!currentUser || currentUser.role !== 'franchisee') return [];
    return bookings.filter(
      (b) => b.orderType === 'franchisee' && (!b.franchiseeId || b.franchiseeId === currentUser.id)
    );
  }, [bookings, currentUser]);

  const metrics = useMemo(() => {
    let totalB2BCost = 0;
    let totalRetailValue = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let totalMargin = 0;

    partnerOrders.forEach((b) => {
      totalB2BCost += b.totalAmount;
      const paid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
      totalPaid += paid;
      totalDue += Math.max(0, b.totalAmount - paid);
      const retail = b.retailTotal ?? b.totalAmount;
      totalRetailValue += retail;
      totalMargin += b.partnerMargin ?? Math.max(0, retail - b.totalAmount);
    });

    return { totalB2BCost, totalRetailValue, totalPaid, totalDue, totalMargin };
  }, [partnerOrders]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    if (catalogType !== 'tests') packages.filter((p) => p.available).forEach((p) => set.add(p.category));
    if (catalogType !== 'packages') tests.filter((t) => t.available).forEach((t) => set.add(t.category));
    return Array.from(set);
  }, [catalogType, packages, tests]);

  const filteredPackages = useMemo(() => {
    if (catalogType === 'tests') return [];
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((p) => {
      if (!p.available) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [packages, catalogType, categoryFilter, searchQuery]);

  const filteredTests = useMemo(() => {
    if (catalogType === 'packages') return [];
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      if (!t.available) return false;
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tests, catalogType, categoryFilter, searchQuery]);

  const cartTotals = useMemo(() => {
    const b2bTotal = partnerCart.reduce((sum, i) => sum + i.franchisePrice, 0);
    const retailTotal = partnerCart.reduce((sum, i) => sum + i.retailPrice, 0);
    const marginTotal = Math.max(0, retailTotal - b2bTotal);
    return { b2bTotal, retailTotal, marginTotal };
  }, [partnerCart]);

  // Dedicated Login Window for Franchisee Owner (/franchisee)
  if (!isAuthenticated) {
    const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      setLoginError('');
      const res = authenticateUser('franchisee', loginIdentifier, loginPassword);
      if (!res.ok && res.error) setLoginError(res.error);
    };

    const handleQuickDemoLogin = () => {
      if (!samplePartner) return;
      setLoginIdentifier(samplePartner.email);
      setLoginPassword(samplePartner.passwordHint);
      setLoginError('');
      authenticateUser('franchisee', samplePartner.email, samplePartner.passwordHint);
    };

    return (
      <div className="min-h-[calc(100vh-36px)] bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 px-6 py-5 text-white flex items-center gap-3.5">
            {cms.logoUrl ? (
              <img
                src={cms.logoUrl}
                alt={cms.labName}
                className="w-12 h-12 rounded-full object-cover border-2 border-amber-300/80 shrink-0"
              />
            ) : (
              <div className="p-2.5 bg-white/10 rounded-xl shrink-0">
                <Building2 className="w-6 h-6 text-amber-300" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-amber-300 uppercase tracking-wide truncate">
                B2B Partner Portal · /franchisee
              </p>
              <h1 className="text-lg font-extrabold tracking-tight leading-snug">
                Franchisee Owner Login
              </h1>
              <p className="text-[11px] text-emerald-100/85 truncate">{cms.labName}</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Private B2B Pricing Zone:</strong> Special franchisee rates are strictly hidden from general customers and unlock only after partner sign-in.
              </p>
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                User ID, Email or Mobile Number
              </label>
              <input
                type="text"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="e.g. franchisee@researchlab.in or FR-SWN-001"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Partner Passcode
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter franchisee passcode"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 pr-9"
                  required
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white text-sm font-bold rounded-lg cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Unlock Franchisee Rates & Panel</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {samplePartner && (
              <div className="pt-3 border-t border-slate-100 bg-slate-50 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-slate-800 truncate">
                    Demo Partner: {samplePartner.centerName ?? samplePartner.name}
                  </p>
                  <p className="font-mono-data text-[11px] text-slate-600 truncate">
                    ID: {samplePartner.email}
                  </p>
                  <p className="font-mono-data text-[11px] text-slate-600 truncate">
                    Mobile: {samplePartner.phone}
                  </p>
                  <p className="font-mono-data text-[10px] text-slate-500 truncate">
                    Passcode: {samplePartner.passwordHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleQuickDemoLogin}
                  className="px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  Demo Login
                </button>
              </div>
            )}

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => switchRole('consumer')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Customer Storefront</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const addPartnerItem = (item: PartnerCartItem) => {
    setPartnerCart((prev) => {
      if (prev.some((c) => c.itemId === item.itemId)) {
        pushToast({ type: 'info', title: `${item.name} is already in your order cart` });
        return prev;
      }
      pushToast({
        type: 'success',
        title: `Added at B2B Rate: ₹${item.franchisePrice}`,
        description: item.name,
      });
      return [...prev, item];
    });
  };

  const removePartnerItem = (itemId: string) => {
    setPartnerCart((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  const openCheckout = () => {
    if (partnerCart.length === 0) {
      pushToast({ type: 'info', title: 'Add at least one test or package first' });
      return;
    }
    setAddress(currentUser.centerName ? `${currentUser.centerName}, Siwan` : '');
    setCheckoutStep('review');
    setConfirmedBooking(null);
    setCheckoutOpen(true);
  };

  const handleConfirmPartnerOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !patientPhone.trim()) {
      pushToast({ type: 'error', title: 'Enter patient name and mobile number' });
      return;
    }
    const isPaidNow = paymentMethod !== 'PayOnCollection';
    const created = createBooking({
      userId: currentUser.id,
      orderType: 'franchisee',
      franchiseeId: currentUser.id,
      franchiseeName: currentUser.centerName ?? currentUser.name,
      retailTotal: cartTotals.retailTotal,
      partnerMargin: cartTotals.marginTotal,
      patient: {
        name: patientName.trim(),
        age: Math.max(1, Number(patientAge) || 30),
        gender: patientGender,
        phone: patientPhone.trim(),
        email: currentUser.email,
        referringDoctor: refDoctor.trim() || `Via ${currentUser.centerName ?? currentUser.name}`,
      },
      items: partnerCart.map((i) => ({
        itemId: i.itemId,
        itemType: i.itemType,
        name: i.name,
        price: i.franchisePrice,
        mrp: i.mrp,
        parametersCount: i.parametersCount,
        fastingRequired: i.fastingRequired,
        turnaroundTime: i.turnaroundTime,
      })),
      collectionMode,
      collectionDate,
      collectionSlot,
      address: address.trim() || (currentUser.centerName ?? cms.labAddress),
      pincode: pincode.trim() || '841226',
      paymentMethod,
      paymentStatus: isPaidNow ? 'Paid' : 'Pending Collection',
      paidAmount: isPaidNow ? cartTotals.b2bTotal : 0,
      paymentDueDate: collectionDate,
      transactionRef: isPaidNow
        ? txRef.trim() || `FR-${paymentMethod.toUpperCase()}-${Date.now().toString().slice(-6)}`
        : undefined,
      subtotal: cartTotals.b2bTotal,
      discount: 0,
      collectionFee: 0,
      gstAmount: 0,
      totalAmount: cartTotals.b2bTotal,
    });

    setConfirmedBooking(created);
    setPartnerCart([]);
    setPatientName('');
    setPatientPhone('');
    setRefDoctor('');
    setTxRef('');
    setCheckoutStep('done');
  };

  const handleSettleDue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payDueBooking) return;
    const paid = payDueBooking.paidAmount ?? (payDueBooking.paymentStatus === 'Paid' ? payDueBooking.totalAmount : 0);
    const due = Math.max(0, payDueBooking.totalAmount - paid);
    if (due <= 0) return;
    recordBookingPayment(
      payDueBooking.id,
      due,
      payDueMethod,
      payDueRef.trim() || `FR-${payDueMethod.toUpperCase()}-${Date.now().toString().slice(-6)}`
    );
    setPayDueBooking(null);
    setPayDueRef('');
  };

  const upiPayUri = `upi://pay?pa=${encodeURIComponent(paymentConfig.upiMerchantVpa)}&pn=${encodeURIComponent(
    cms.labName
  )}&am=${cartTotals.b2bTotal}&cu=INR&tn=${encodeURIComponent(`Franchisee ${currentUser.centerCode ?? 'ORDER'}`)}`;

  const navItems: Array<{ id: FranchiseeTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'catalog', label: 'B2B Rate Card & Order', icon: <BadgePercent className="w-4 h-4" /> },
    {
      id: 'orders',
      label: 'My Orders & Reports',
      icon: <ClipboardList className="w-4 h-4" />,
      badge: partnerOrders.length || undefined,
    },
    { id: 'ledger', label: 'Earnings & Payments', icon: <IndianRupee className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-36px)] flex flex-col lg:flex-row bg-slate-50">
      {/* Persistent Franchisee Sidebar */}
      <aside className="no-print w-full lg:w-64 bg-slate-900 text-slate-200 shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
        <div>
          <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">
            {cms.logoUrl ? (
              <img
                src={cms.logoUrl}
                alt={cms.labName}
                className="w-9 h-9 rounded-full object-cover border border-amber-300/70 shrink-0"
              />
            ) : (
              <Building2 className="w-6 h-6 text-emerald-400 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                Franchisee Partner
              </p>
              <p className="text-xs font-extrabold text-white truncate">
                {currentUser.centerName ?? currentUser.name}
              </p>
              {currentUser.centerCode && (
                <p className="text-[10px] font-mono-data text-emerald-300">{currentUser.centerCode}</p>
              )}
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer text-left ${
                  activeTab === item.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono-data text-[11px] bg-white/15 px-1.5 py-0.5 rounded">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-800 text-xs space-y-2.5">
          <div className="space-y-0.5">
            <p className="font-bold text-white truncate">{currentUser.name}</p>
            <p className="font-mono-data text-slate-400 truncate">Mobile: {currentUser.phone}</p>
            <p className="text-slate-400 truncate">User ID: {currentUser.email}</p>
            <p className="text-[10px] text-amber-300/80 pt-1">
              ID & Password are managed by Lab Admin
            </p>
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => logoutRole('franchisee')}
              className="inline-flex items-center gap-1.5 text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
            <button
              type="button"
              onClick={() => switchRole('consumer')}
              className="text-slate-400 hover:text-white font-semibold cursor-pointer"
            >
              Storefront →
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="flex-1 min-w-0">
        {/* Top Bar */}
        <div className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
              <Lock className="w-3 h-3" /> Private B2B Rate Active
            </span>
            <span className="hidden sm:inline text-slate-500">
              Only visible inside your Franchisee Panel
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => logoutRole('franchisee')}
              className="lg:hidden px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-200 rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={openCheckout}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-700 to-teal-600 hover:from-emerald-800 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                Order Cart ({partnerCart.length}) · ₹{cartTotals.b2bTotal.toLocaleString('en-IN')}
              </span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 max-w-6xl space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                Total Partner Margin
              </p>
              <p className="text-xl font-extrabold font-mono-data text-emerald-700 mt-1">
                ₹{metrics.totalMargin.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Saved vs retail consumer rates</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-sky-700" />
                Paid at B2B Rate
              </p>
              <p className="text-xl font-extrabold font-mono-data text-slate-900 mt-1">
                ₹{metrics.totalPaid.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Retail Value ₹{metrics.totalRetailValue.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="bg-white border border-amber-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-amber-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                Pending Settlement
              </p>
              <p className="text-xl font-extrabold font-mono-data text-amber-700 mt-1">
                ₹{metrics.totalDue.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Credit orders due</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-teal-600" />
                Total Orders
              </p>
              <p className="text-xl font-extrabold font-mono-data text-slate-900 mt-1">
                {partnerOrders.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Active & completed bookings</p>
            </div>
          </div>

          {/* TAB 1: B2B RATE CARD & ORDER */}
          {activeTab === 'catalog' && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search test, package or lab code..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {(
                    [
                      ['all', 'All'],
                      ['packages', 'Packages'],
                      ['tests', 'Single Tests'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setCatalogType(id);
                        setCategoryFilter('All');
                      }}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        catalogType === id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}

                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-medium"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Health Packages B2B Grid */}
              {filteredPackages.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Package className="w-4 h-4 text-emerald-700" />
                    <span>Health Packages — Special Partner Rates ({filteredPackages.length})</span>
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPackages.map((pkg) => {
                      const b2bPrice = getFranchisePrice(pkg);
                      const { marginAmount, discountPercent } = getPartnerMargin(pkg.price, b2bPrice);
                      const inCart = partnerCart.some((c) => c.itemId === pkg.id);

                      return (
                        <div
                          key={pkg.id}
                          className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-emerald-400 transition-colors"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <span className="font-mono-data text-[10px] font-bold text-slate-500">
                                  {pkg.code} · {pkg.category} · {pkg.totalParametersCount} Params
                                </span>
                                <h3 className="text-sm font-extrabold text-slate-900 mt-0.5 leading-snug">
                                  {pkg.name}
                                </h3>
                              </div>
                              <span className="shrink-0 px-2 py-1 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold font-mono-data">
                                {discountPercent}% OFF
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{pkg.subtitle}</p>
                            <p className="text-[11px] text-slate-500 mt-1.5">
                              {pkg.fastingRequired} · {pkg.turnaroundTime}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-end justify-between gap-3">
                            <div>
                              <p className="text-[11px] text-slate-400 line-through font-mono-data">
                                Consumer: ₹{pkg.price} (MRP ₹{pkg.mrp})
                              </p>
                              <div className="flex items-baseline gap-2 mt-0.5">
                                <span className="text-xl font-extrabold font-mono-data text-emerald-700">
                                  ₹{b2bPrice}
                                </span>
                                <span className="text-[11px] font-bold text-teal-700">
                                  Margin: ₹{marginAmount}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                inCart
                                  ? removePartnerItem(pkg.id)
                                  : addPartnerItem({
                                      itemId: pkg.id,
                                      itemType: 'package',
                                      name: pkg.name,
                                      code: pkg.code,
                                      mrp: pkg.mrp,
                                      retailPrice: pkg.price,
                                      franchisePrice: b2bPrice,
                                      parametersCount: pkg.totalParametersCount,
                                      fastingRequired: pkg.fastingRequired,
                                      turnaroundTime: pkg.turnaroundTime,
                                    })
                              }
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                                inCart
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                                  : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                              }`}
                            >
                              {inCart ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Added
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" /> Add to Order
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Diagnostic Tests B2B Table */}
              {filteredTests.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-emerald-700" />
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Diagnostic Tests — Private B2B Rate Card ({filteredTests.length})
                    </h2>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-600 bg-white">
                          <th className="py-3 px-4 font-semibold">Code</th>
                          <th className="py-3 px-4 font-semibold">Test Name</th>
                          <th className="py-3 px-4 font-semibold">Sample / TAT</th>
                          <th className="py-3 px-4 font-semibold text-right">Consumer Rate</th>
                          <th className="py-3 px-4 font-semibold text-right text-emerald-800">
                            Franchisee Rate
                          </th>
                          <th className="py-3 px-4 font-semibold text-right">Your Margin</th>
                          <th className="py-3 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredTests.map((t) => {
                          const b2bPrice = getFranchisePrice(t);
                          const { marginAmount, discountPercent } = getPartnerMargin(t.price, b2bPrice);
                          const inCart = partnerCart.some((c) => c.itemId === t.id);

                          return (
                            <tr key={t.id} className="hover:bg-emerald-50/40 transition-colors">
                              <td className="py-3 px-4 font-mono-data text-slate-600">{t.code}</td>
                              <td className="py-3 px-4">
                                <p className="font-bold text-slate-900">{t.name}</p>
                                <p className="text-[11px] text-slate-500">
                                  {t.category} · {t.parameters.length} params · {t.fastingRequired}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-slate-600">
                                <p>{t.sampleType}</p>
                                <p className="text-[11px] text-slate-500">{t.turnaroundTime}</p>
                              </td>
                              <td className="py-3 px-4 font-mono-data text-right text-slate-400">
                                <span className="line-through">₹{t.price}</span>
                              </td>
                              <td className="py-3 px-4 font-mono-data text-right">
                                <span className="text-sm font-extrabold text-emerald-700">
                                  ₹{b2bPrice}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-mono-data text-right">
                                <span className="text-teal-700 font-bold">
                                  ₹{marginAmount} ({discountPercent}%)
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    inCart
                                      ? removePartnerItem(t.id)
                                      : addPartnerItem({
                                          itemId: t.id,
                                          itemType: 'test',
                                          name: t.name,
                                          code: t.code,
                                          mrp: t.mrp,
                                          retailPrice: t.price,
                                          franchisePrice: b2bPrice,
                                          parametersCount: t.parameters.length,
                                          fastingRequired: t.fastingRequired,
                                          turnaroundTime: t.turnaroundTime,
                                        })
                                  }
                                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                                    inCart
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                                      : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                  }`}
                                >
                                  {inCart ? 'Added ✓' : '+ Add'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {filteredPackages.length === 0 && filteredTests.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  No tests or packages match your search filter.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY ORDERS & REPORTS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {partnerOrders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-900">No franchisee orders yet</p>
                  <p className="text-xs text-slate-500">
                    Select tests from the B2B Rate Card and pay directly to submit your first order.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalog')}
                    className="mt-2 px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Browse B2B Rate Card
                  </button>
                </div>
              ) : (
                partnerOrders.map((b) => {
                  const paid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
                  const due = Math.max(0, b.totalAmount - paid);
                  const retail = b.retailTotal ?? b.totalAmount;
                  const margin = b.partnerMargin ?? Math.max(0, retail - b.totalAmount);

                  return (
                    <div
                      key={b.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono-data font-bold text-slate-900">{b.id}</span>
                          <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
                            {b.status}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              due === 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {due === 0 ? `Paid (${b.paymentMethod})` : `Due ₹${due}`}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900">
                          Patient: {b.patient.name} ({b.patient.age}Y/{b.patient.gender}) ·{' '}
                          <span className="font-mono-data text-slate-600">{b.patient.phone}</span>
                        </p>
                        <p className="text-xs text-slate-600">
                          {b.items.map((i) => i.name).join(', ')}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {b.collectionMode} · {b.collectionDate} ({b.collectionSlot})
                        </p>
                      </div>

                      <div className="flex flex-wrap lg:flex-col items-end justify-between gap-2 shrink-0">
                        <div className="text-right font-mono-data text-xs">
                          <p className="text-slate-400 line-through">Retail: ₹{retail}</p>
                          <p className="text-base font-extrabold text-emerald-700">
                            B2B: ₹{b.totalAmount}
                          </p>
                          <p className="text-[11px] font-bold text-teal-700">
                            Margin: ₹{margin}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {due > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayDueBooking(b);
                                setPayDueMethod('UPI');
                              }}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                            >
                              Pay Due ₹{due}
                            </button>
                          )}
                          {b.report && (
                            <button
                              type="button"
                              onClick={() => setReportBooking(b)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-800 hover:bg-sky-900 text-white text-xs font-bold rounded-lg cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" /> View Report
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: EARNINGS & PAYMENTS LEDGER */}
          {activeTab === 'ledger' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Franchisee Billing & Margin Ledger
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tracks every B2B order, your payment status, and profit margin vs retail consumer pricing.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">Order ID</th>
                      <th className="py-3 px-4 font-semibold">Date</th>
                      <th className="py-3 px-4 font-semibold">Patient</th>
                      <th className="py-3 px-4 font-semibold text-right">Retail Value</th>
                      <th className="py-3 px-4 font-semibold text-right">B2B Rate</th>
                      <th className="py-3 px-4 font-semibold text-right">Your Profit</th>
                      <th className="py-3 px-4 font-semibold text-right">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {partnerOrders.map((b) => {
                      const paid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
                      const due = Math.max(0, b.totalAmount - paid);
                      const retail = b.retailTotal ?? b.totalAmount;
                      const margin = b.partnerMargin ?? Math.max(0, retail - b.totalAmount);
                      return (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono-data font-semibold text-slate-900">{b.id}</td>
                          <td className="py-3 px-4 font-mono-data text-slate-600">{b.collectionDate}</td>
                          <td className="py-3 px-4 text-slate-900 font-medium">{b.patient.name}</td>
                          <td className="py-3 px-4 font-mono-data text-right text-slate-500">
                            ₹{retail.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4 font-mono-data text-right font-bold text-slate-900">
                            ₹{b.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4 font-mono-data text-right font-bold text-emerald-700">
                            ₹{margin.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {due === 0 ? (
                              <span className="text-emerald-700 font-semibold">
                                Paid ({b.paymentMethod})
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayDueBooking(b);
                                  setPayDueMethod('UPI');
                                }}
                                className="text-amber-700 font-bold hover:underline cursor-pointer"
                              >
                                Due ₹{due} · Pay Now
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {partnerOrders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          No payment records yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* FRANCHISEE CHECKOUT & DIRECT PAYMENT DRAWER */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-900 to-teal-800 text-white flex items-center justify-between shrink-0">
              <div>
                <p className="text-[11px] font-bold text-amber-300 uppercase">
                  {checkoutStep === 'review' && 'Step 1 of 3 · B2B Order Summary'}
                  {checkoutStep === 'patient' && 'Step 2 of 3 · Patient & Sample Details'}
                  {checkoutStep === 'pay' && 'Step 3 of 3 · Direct Partner Payment'}
                  {checkoutStep === 'done' && 'Order Confirmed'}
                </p>
                <h2 className="text-base font-extrabold">
                  {checkoutStep === 'done'
                    ? `Order ID: ${confirmedBooking?.id}`
                    : `Franchisee Checkout (${partnerCart.length} items)`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="p-1.5 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              {checkoutStep === 'review' && (
                <>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {partnerCart.map((item) => (
                      <div key={item.itemId} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-[11px] text-slate-500">
                            <span className="line-through mr-1.5">Consumer ₹{item.retailPrice}</span>
                            <span className="font-bold text-emerald-700">B2B ₹{item.franchisePrice}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePartnerItem(item.itemId)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between text-slate-600">
                      <span>Total Consumer Retail Value</span>
                      <span className="font-mono-data line-through">₹{cartTotals.retailTotal}</span>
                    </div>
                    <div className="flex justify-between text-emerald-800 font-bold">
                      <span>Your Partner Margin (Savings)</span>
                      <span className="font-mono-data">+ ₹{cartTotals.marginTotal}</span>
                    </div>
                    <div className="pt-2 border-t border-emerald-200 flex justify-between text-sm font-extrabold text-slate-900">
                      <span>Net Payable (B2B Rate)</span>
                      <span className="font-mono-data text-emerald-800">₹{cartTotals.b2bTotal}</span>
                    </div>
                  </div>
                </>
              )}

              {checkoutStep === 'patient' && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Patient Name *</label>
                      <input
                        type="text"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Patient Mobile *</label>
                      <input
                        type="tel"
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        placeholder="10-digit mobile"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        value={patientAge}
                        onChange={(e) => setPatientAge(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                      <select
                        value={patientGender}
                        onChange={(e) => setPatientGender(e.target.value as 'Male' | 'Female' | 'Other')}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Pincode</label>
                      <input
                        type="text"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Referring Doctor (Optional)</label>
                    <input
                      type="text"
                      value={refDoctor}
                      onChange={(e) => setRefDoctor(e.target.value)}
                      placeholder="Dr. Name"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Sample Mode</label>
                      <select
                        value={collectionMode}
                        onChange={(e) => setCollectionMode(e.target.value as CollectionMode)}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Lab Visit">Sample Drop at Main Lab</option>
                        <option value="Home Collection">Pickup from Centre / Home</option>
                        <option value="Self-Collection Micro-Kit">Micro-Kit Courier</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Date</label>
                      <input
                        type="date"
                        value={collectionDate}
                        onChange={(e) => setCollectionDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Pickup Slot</label>
                    <select
                      value={collectionSlot}
                      onChange={(e) => setCollectionSlot(e.target.value)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      <option>06:30 AM - 08:00 AM</option>
                      <option>08:00 AM - 10:00 AM</option>
                      <option>10:00 AM - 12:00 PM</option>
                      <option>12:00 PM - 04:00 PM</option>
                      <option>04:00 PM - 07:00 PM</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Centre / Pickup Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {checkoutStep === 'pay' && (
                <form id="partner-pay-form" onSubmit={handleConfirmPartnerOrder} className="space-y-4">
                  <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-emerald-300 font-semibold">Payable at Franchisee Rate</p>
                      <p className="text-2xl font-extrabold font-mono-data">
                        ₹{cartTotals.b2bTotal.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-slate-300">
                      <p className="line-through">Retail ₹{cartTotals.retailTotal}</p>
                      <p className="text-amber-300 font-bold">Profit ₹{cartTotals.marginTotal}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'UPI' as PaymentMethod, label: 'UPI / QR Pay', icon: <Smartphone className="w-4 h-4" /> },
                        { id: 'Card' as PaymentMethod, label: 'Card', icon: <CreditCard className="w-4 h-4" /> },
                        { id: 'NetBanking' as PaymentMethod, label: 'Net Banking', icon: <Building className="w-4 h-4" /> },
                        { id: 'PayOnCollection' as PaymentMethod, label: 'Credit / Pay Later', icon: <Clock className="w-4 h-4" /> },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-2 font-bold cursor-pointer ${
                          paymentMethod === m.id
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {m.icon}
                        <span>{m.label}</span>
                      </button>
                    ))}
                  </div>

                  {paymentMethod === 'UPI' && (
                    <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex items-center gap-4">
                      <QrCodeSvg value={upiPayUri} size={96} />
                      <div className="space-y-1">
                        <p className="font-bold text-slate-900">Scan to Pay Lab UPI</p>
                        <p className="font-mono-data text-[11px] text-emerald-800 font-bold">
                          {paymentConfig.upiMerchantVpa}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Amount pre-filled: <strong>₹{cartTotals.b2bTotal}</strong>
                        </p>
                      </div>
                    </div>
                  )}

                  {paymentMethod !== 'PayOnCollection' && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        UTR / Transaction Ref (Optional)
                      </label>
                      <input
                        type="text"
                        value={txRef}
                        onChange={(e) => setTxRef(e.target.value)}
                        placeholder="e.g. UPI-4321987654"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                      />
                    </div>
                  )}
                </form>
              )}

              {checkoutStep === 'done' && confirmedBooking && (
                <div className="text-center py-6 space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Franchisee Order Placed!
                    </h3>
                    <p className="text-slate-600 mt-1">
                      Booking ID: <strong className="font-mono-data">{confirmedBooking.id}</strong>
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-1.5">
                    <p>
                      Patient: <strong>{confirmedBooking.patient.name}</strong>
                    </p>
                    <p>
                      B2B Payable: <strong className="font-mono-data text-emerald-700">₹{confirmedBooking.totalAmount}</strong>
                    </p>
                    <p>
                      Your Margin: <strong className="font-mono-data text-teal-700">₹{confirmedBooking.partnerMargin ?? 0}</strong>
                    </p>
                    <p>
                      Payment Status: <strong>{confirmedBooking.paymentStatus}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setActiveTab('orders');
                    }}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer"
                  >
                    View My Orders
                  </button>
                </div>
              )}
            </div>

            {checkoutStep !== 'done' && (
              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
                {checkoutStep === 'review' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPartnerCart([])}
                      className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                    >
                      Clear Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('patient')}
                      className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Enter Patient Details →
                    </button>
                  </>
                ) : checkoutStep === 'patient' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('review')}
                      className="px-4 py-2 border border-slate-300 bg-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!patientName.trim() || !patientPhone.trim()) {
                          pushToast({ type: 'error', title: 'Enter patient name and phone' });
                          return;
                        }
                        setCheckoutStep('pay');
                      }}
                      className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Proceed to Pay ₹{cartTotals.b2bTotal} →
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('patient')}
                      className="px-4 py-2 border border-slate-300 bg-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      form="partner-pay-form"
                      className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      {paymentMethod === 'PayOnCollection'
                        ? `Confirm Order (Due ₹${cartTotals.b2bTotal})`
                        : `Pay ₹${cartTotals.b2bTotal} & Place Order`}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pay Due Modal */}
      {payDueBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSettleDue}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden text-xs"
          >
            <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-amber-300 uppercase">Settle Partner Due</p>
                <h3 className="text-sm font-extrabold">{payDueBooking.id}</h3>
              </div>
              <button type="button" onClick={() => setPayDueBooking(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex justify-between items-center">
                <span className="font-semibold text-emerald-900">Pending Amount</span>
                <span className="text-lg font-extrabold font-mono-data text-emerald-800">
                  ₹{Math.max(0, payDueBooking.totalAmount - (payDueBooking.paidAmount ?? 0))}
                </span>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={payDueMethod}
                  onChange={(e) => setPayDueMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="UPI">UPI / QR Code</option>
                  <option value="Card">Debit / Credit Card</option>
                  <option value="NetBanking">Net Banking</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reference / UTR (Optional)</label>
                <input
                  type="text"
                  value={payDueRef}
                  onChange={(e) => setPayDueRef(e.target.value)}
                  placeholder="Transaction ref"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer"
              >
                Confirm Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Report Modal */}
      {reportBooking && (
        <PrintableReportModal
          booking={reportBooking}
          onClose={() => setReportBooking(null)}
        />
      )}
    </div>
  );
};
