import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Trash2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  Printer,
  Tag,
  PackageCheck,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { QrCodeSvg } from '../shared/QrCodeSvg';
import type { Booking, CollectionMode, PaymentMethod } from '../../types/lab';

export const CartCheckoutDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    clearCart,
    coupons,
    cms,
    paymentConfig,
    currentUser,
    familyMembers,
    createBooking,
    setConsumerTab,
    pushToast,
  } = useLabStore();

  const [step, setStep] = useState<'cart' | 'patient' | 'slot' | 'payment' | 'confirmed'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);

  // Patient form
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>(familyMembers[0]?.id ?? '');
  const [patientName, setPatientName] = useState(familyMembers[0]?.name ?? currentUser?.name ?? 'Rahul Sharma');
  const [patientAge, setPatientAge] = useState(String(familyMembers[0]?.age ?? 34));
  const [patientGender, setPatientGender] = useState<'Male' | 'Female' | 'Other'>(
    familyMembers[0]?.gender ?? 'Male'
  );
  const [patientPhone, setPatientPhone] = useState(familyMembers[0]?.phone ?? currentUser?.phone ?? '+91 98765 43210');
  const [patientEmail, setPatientEmail] = useState(currentUser?.email ?? 'rahul.sharma@example.in');
  const [referringDoctor, setReferringDoctor] = useState('');

  // Collection & Slot form
  const [collectionMode, setCollectionMode] = useState<CollectionMode>('Home Collection');
  const [collectionDate, setCollectionDate] = useState('2026-12-12');
  const [collectionSlot, setCollectionSlot] = useState('06:30 AM - 08:00 AM');
  const [address, setAddress] = useState('Flat 402, Gulmohar Residency, Green Park, New Delhi');
  const [pincode, setPincode] = useState('110016');

  // Payment form
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('rahul.sharma@okicici');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8814');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');

  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price, 0), [cart]);

  const appliedCoupon = useMemo(
    () => coupons.find((c) => c.code === appliedCouponCode && c.active),
    [coupons, appliedCouponCode]
  );

  const discount = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minOrder) return 0;
    if (appliedCoupon.discountType === 'percent') {
      return Math.round((subtotal * appliedCoupon.value) / 100);
    }
    return appliedCoupon.value;
  }, [appliedCoupon, subtotal]);

  const collectionFee = useMemo(() => {
    if (collectionMode === 'Lab Visit' || collectionMode === 'Self-Collection Micro-Kit') return 0;
    if (subtotal === 0) return 0;
    return subtotal >= cms.freeCollectionThreshold ? 0 : cms.homeCollectionFee;
  }, [collectionMode, subtotal, cms]);

  const taxableBase = Math.max(0, subtotal - discount + collectionFee);
  const gstAmount = Math.round((taxableBase * paymentConfig.gstRatePercent) / 100);
  const totalAmount = taxableBase + gstAmount;

  const handleSelectFamilyMember = (memberId: string) => {
    setSelectedFamilyId(memberId);
    const found = familyMembers.find((m) => m.id === memberId);
    if (found) {
      setPatientName(found.name);
      setPatientAge(String(found.age));
      setPatientGender(found.gender);
      setPatientPhone(found.phone);
    }
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const found = coupons.find((c) => c.code === code && c.active);
    if (!found) {
      pushToast({ type: 'error', title: 'Invalid or inactive coupon code' });
      return;
    }
    if (subtotal < found.minOrder) {
      pushToast({ type: 'error', title: `Minimum order ₹${found.minOrder} required for ${found.code}` });
      return;
    }
    setAppliedCouponCode(found.code);
    pushToast({ type: 'success', title: `Applied coupon ${found.code}` });
  };

  const handleCompletePayment = () => {
    if (collectionMode !== 'Lab Visit' && !/^\d{6}$/.test(pincode.trim())) {
      pushToast({ type: 'error', title: 'Please enter a valid 6-digit pincode' });
      return;
    }

    const isPayOnCollection = paymentMethod === 'PayOnCollection';
    const txRef = isPayOnCollection
      ? undefined
      : `${paymentMethod.toUpperCase()}-${Math.floor(100000000 + Math.random() * 899999999)}`;

    const created = createBooking({
      userId: currentUser?.id ?? 'user-consumer-1',
      patient: {
        name: patientName.trim() || 'Patient',
        age: Math.max(1, Number(patientAge) || 30),
        gender: patientGender,
        phone: patientPhone.trim(),
        email: patientEmail.trim(),
        referringDoctor: referringDoctor.trim() || undefined,
        familyMemberId: selectedFamilyId || undefined,
      },
      items: [...cart],
      collectionMode,
      collectionDate,
      collectionSlot:
        collectionMode === 'Self-Collection Micro-Kit'
          ? 'Express Postal Kit + Return Courier'
          : collectionSlot,
      address: collectionMode === 'Lab Visit' ? cms.labAddress : address.trim(),
      pincode: pincode.trim(),
      paymentMethod,
      paymentStatus: isPayOnCollection ? 'Pending Collection' : 'Paid',
      transactionRef: txRef,
      couponCode: appliedCoupon?.code,
      subtotal,
      discount,
      collectionFee,
      gstAmount,
      totalAmount,
    });

    setConfirmedBooking(created);
    clearCart();
    setAppliedCouponCode(null);
    setStep('confirmed');
  };

  const handleClose = () => {
    setIsCartOpen(false);
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedBooking(null);
    }
  };

  const slots = [
    '06:30 AM - 08:00 AM',
    '08:00 AM - 10:00 AM',
    '10:00 AM - 12:00 PM',
    '04:00 PM - 06:00 PM',
  ];

  const isPincodeServiceable = cms.serviceablePincodes.includes(pincode.trim());

  return (
    <AnimatePresence>
      {isCartOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="print-only-container bg-white w-full max-w-lg h-full flex flex-col shadow-2xl border-l border-sky-200"
          >
            {/* Header */}
            <div className="no-print px-6 py-4 bg-gradient-to-r from-[#073B6B] via-[#0B5A8E] to-[#0D9488] text-white flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-amber-300">
                  {step === 'cart' && 'Your Diagnostic Cart'}
                  {step === 'patient' && 'Step 1 of 3 · Patient Details'}
                  {step === 'slot' && 'Step 2 of 3 · Collection Mode & Slot'}
                  {step === 'payment' && 'Step 3 of 3 · Secure Indian Checkout'}
                  {step === 'confirmed' && 'Booking Receipt'}
                </p>
                <h2 className="text-lg font-bold">
                  {step === 'confirmed' ? `Confirmed · ${confirmedBooking?.id}` : `${cart.length} Selected Test(s)`}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close checkout drawer"
                className="p-2 text-white/80 hover:text-white rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  {step === 'cart' && (
            <>
              {cart.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-base font-bold text-slate-900">Your diagnostic cart is empty</p>
                  <p className="text-sm text-slate-600 mt-1">
                    Add blood tests or SwasthFit packages to schedule a home collection or self-collection micro-kit.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-5 px-5 py-2.5 bg-sky-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Browse Tests
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {cart.map((item) => (
                      <div key={item.itemId} className="p-3.5 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {item.parametersCount} parameters · {item.fastingRequired}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <p className="text-sm font-bold font-mono-data text-slate-900">₹{item.price}</p>
                            <p className="text-[11px] font-mono-data text-slate-400 line-through">₹{item.mrp}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.itemId)}
                            aria-label={`Remove ${item.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Box */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                      <Tag className="w-3.5 h-3.5 text-teal-700" />
                      <span>Apply Offer Coupon</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="e.g. SWASTH15 or FIRST200"
                        className="flex-1 px-3 py-2 text-xs font-mono-data uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {coupons
                        .filter((c) => c.active)
                        .map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => setCouponInput(c.code)}
                            className="text-[11px] font-mono-data text-sky-800 hover:underline cursor-pointer"
                          >
                            {c.code} ({c.discountType === 'percent' ? `${c.value}%` : `₹${c.value}`} off)
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Tests Subtotal</span>
                      <span className="font-mono-data font-semibold text-slate-900">₹{subtotal}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-teal-700">
                        <span>Coupon Discount ({appliedCoupon?.code})</span>
                        <span className="font-mono-data font-semibold">-₹{discount}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>Est. Collection Charge</span>
                      <span className="font-mono-data font-semibold text-slate-900">
                        {collectionFee === 0 ? 'FREE' : `₹${collectionFee}`}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex justify-between text-sm font-bold text-slate-900">
                      <span>Payable Total</span>
                      <span className="font-mono-data">₹{totalAmount}</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'patient' && (
            <div className="space-y-4">
              {/* Quick Family Vault Pick */}
              {familyMembers.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-[11px] font-semibold text-slate-600 mb-2">
                    Select from Family Health Vault (Links trends automatically)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {familyMembers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectFamilyMember(m.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          selectedFamilyId === m.id
                            ? 'bg-sky-800 text-white border-sky-800'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {m.name} ({m.relation})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Full Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
                  <input
                    type="number"
                    min={1}
                    max={110}
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={patientGender}
                    onChange={(e) => setPatientGender(e.target.value as 'Male' | 'Female' | 'Other')}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-700"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number (for SMS/WhatsApp Report)</label>
                <input
                  type="tel"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={patientEmail}
                  onChange={(e) => setPatientEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Referring Doctor (Optional)</label>
                <input
                  type="text"
                  value={referringDoctor}
                  onChange={(e) => setReferringDoctor(e.target.value)}
                  placeholder="e.g. Dr. A. K. Verma"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                />
              </div>
            </div>
          )}

          {step === 'slot' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Choose Collection Experience</label>
                <div className="space-y-2">
                  {(
                    [
                      {
                        mode: 'Home Collection' as CollectionMode,
                        desc:
                          subtotal >= cms.freeCollectionThreshold
                            ? 'Certified phlebotomist visit (Free)'
                            : `Certified phlebotomist visit (₹${cms.homeCollectionFee})`,
                      },
                      {
                        mode: 'Self-Collection Micro-Kit' as CollectionMode,
                        desc: 'US/UK-style painless postal capillary micro-sampler + free return courier',
                      },
                      {
                        mode: 'Lab Visit' as CollectionMode,
                        desc: 'Walk-in directly at Central Reference Lab (Free)',
                      },
                    ]
                  ).map((item) => (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => setCollectionMode(item.mode)}
                      className={`w-full p-3 border rounded-xl text-left transition-colors cursor-pointer ${
                        collectionMode === item.mode
                          ? 'border-sky-800 bg-sky-50 text-sky-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold">{item.mode}</p>
                        {item.mode === 'Self-Collection Micro-Kit' && (
                          <span className="text-[11px] font-semibold text-teal-700 inline-flex items-center gap-1">
                            <PackageCheck className="w-3.5 h-3.5" /> Painless Kit
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {collectionMode === 'Self-Collection Micro-Kit' ? 'Kit Dispatch Date' : 'Preferred Date'}
                  </label>
                  <input
                    type="date"
                    value={collectionDate}
                    onChange={(e) => setCollectionDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {collectionMode === 'Home Collection' && (
                <p className={`text-xs font-medium ${isPincodeServiceable ? 'text-teal-700' : 'text-amber-700'}`}>
                  {isPincodeServiceable
                    ? `Serviceable zone: Home collection confirmed for ${pincode}.`
                    : `Note: ${pincode} is outside express zone (active: ${cms.serviceablePincodes.slice(0, 4).join(', ')}).`}
                </p>
              )}

              {collectionMode === 'Self-Collection Micro-Kit' && (
                <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl text-xs text-slate-700">
                  <p className="font-bold text-teal-900">How Self-Collection Micro-Kit Works</p>
                  <p className="mt-1 leading-relaxed">
                    We deliver a sterile painless arm/finger micro-sampler with QR activation barcode. Collect at your convenience, scan to activate in My Reports, and our courier picks it up in temperature-stabilized packaging.
                  </p>
                </div>
              )}

              {collectionMode !== 'Self-Collection Micro-Kit' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Time Slot</label>
                  <div className="grid grid-cols-2 gap-2">
                    {slots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setCollectionSlot(slot)}
                        className={`py-2 px-3 border rounded-lg text-xs font-mono-data font-medium cursor-pointer ${
                          collectionSlot === slot
                            ? 'border-sky-800 bg-sky-800 text-white'
                            : 'border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {collectionMode !== 'Lab Visit' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {collectionMode === 'Self-Collection Micro-Kit' ? 'Kit Delivery Address' : 'Complete Address'}
                  </label>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </div>
              ) : (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Collection Centre Address:</p>
                  <p className="mt-1">{cms.labAddress}</p>
                </div>
              )}
            </div>
          )}

          {step === 'payment' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500">Net Payable Amount</p>
                  <p className="text-2xl font-extrabold font-mono-data text-slate-900">₹{totalAmount}</p>
                </div>
                <span className="text-xs font-mono-data text-slate-500">
                  Merchant: {paymentConfig.upiMerchantName}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'UPI' as PaymentMethod, label: 'UPI / QR Code', icon: <Smartphone className="w-4 h-4" /> },
                  { id: 'Card' as PaymentMethod, label: 'Debit / Credit Card', icon: <CreditCard className="w-4 h-4" /> },
                  { id: 'NetBanking' as PaymentMethod, label: 'Net Banking', icon: <Building2 className="w-4 h-4" /> },
                  { id: 'PayOnCollection' as PaymentMethod, label: 'Pay on Collection', icon: <Banknote className="w-4 h-4" /> },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center gap-2 p-3 border rounded-xl text-xs font-semibold cursor-pointer ${
                      paymentMethod === m.id
                        ? 'border-sky-800 bg-sky-50 text-sky-950'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>

              {paymentMethod === 'UPI' && (
                <div className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4">
                  <QrCodeSvg
                    value={`upi://pay?pa=${paymentConfig.upiMerchantVpa}&am=${totalAmount}&cu=INR`}
                    size={108}
                    label={paymentConfig.upiMerchantVpa}
                  />
                  <div className="flex-1 w-full space-y-2">
                    <p className="text-xs font-semibold text-slate-800">
                      Scan QR with GPay / PhonePe / Paytm or enter UPI ID:
                    </p>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@okaxis"
                      className="w-full px-3 py-2 text-xs font-mono-data border border-slate-300 rounded-lg"
                    />
                    <p className="text-[11px] text-slate-500">
                      Gateway Key: <span className="font-mono-data">{paymentConfig.razorpayKeyId}</span>
                    </p>
                  </div>
                </div>
              )}

              {paymentMethod === 'Card' && (
                <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono-data border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      defaultValue="09/29"
                      placeholder="MM/YY"
                      className="px-3 py-2 text-sm font-mono-data border border-slate-300 rounded-lg"
                    />
                    <input
                      type="password"
                      defaultValue="412"
                      placeholder="CVV"
                      className="px-3 py-2 text-sm font-mono-data border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'NetBanking' && (
                <div className="border border-slate-200 rounded-xl p-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-2">Select Indian Bank</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>State Bank of India (SBI)</option>
                    <option>Axis Bank</option>
                    <option>Kotak Mahindra Bank</option>
                  </select>
                </div>
              )}

              {paymentMethod === 'PayOnCollection' && (
                <div className="border border-teal-200 bg-teal-50/60 rounded-xl p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Pay at Doorstep / Lab Counter</p>
                  <p className="mt-1 leading-relaxed">
                    Pay ₹{totalAmount} via Cash or UPI QR directly after sample collection.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 'confirmed' && confirmedBooking && (
            <div className="space-y-5">
              <div className="flex items-start gap-3 p-4 bg-teal-50 border border-teal-200 rounded-xl">
                <CheckCircle2 className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">Booking Confirmed</h3>
                  <p className="text-xs text-slate-700 mt-0.5">
                    Booking ID: <strong className="font-mono-data">{confirmedBooking.id}</strong> ·{' '}
                    {confirmedBooking.collectionDate} ({confirmedBooking.collectionSlot})
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <p className="font-bold text-sm text-slate-900">{cms.labName}</p>
                    <p className="text-slate-500">Tax Invoice & Booking Receipt · GSTIN {paymentConfig.gstin}</p>
                  </div>
                  <QrCodeSvg value={`BOOKING:${confirmedBooking.id}`} size={64} />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-500 block">Patient</span>
                    <strong className="text-slate-900">
                      {confirmedBooking.patient.name} ({confirmedBooking.patient.age}Y/{confirmedBooking.patient.gender})
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Collection Mode</span>
                    <strong className="text-slate-900">{confirmedBooking.collectionMode}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Payment Method</span>
                    <strong className="text-slate-900">
                      {confirmedBooking.paymentMethod} ({confirmedBooking.paymentStatus})
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Custody / Kit Barcode</span>
                    <strong className="font-mono-data text-slate-900">
                      {confirmedBooking.microKit?.kitBarcode ?? confirmedBooking.custodyTelemetry?.vacutainerBarcode}
                    </strong>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2 space-y-1">
                  {confirmedBooking.items.map((it) => (
                    <div key={it.itemId} className="flex justify-between">
                      <span className="text-slate-700">{it.name}</span>
                      <span className="font-mono-data font-semibold">₹{it.price}</span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-2 border-t border-slate-100 font-bold text-sm text-slate-900">
                    <span>Total Paid / Due</span>
                    <span className="font-mono-data">₹{confirmedBooking.totalAmount}</span>
                  </div>
                </div>
              </div>

              <div className="no-print flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-slate-300 hover:border-slate-400 rounded-lg text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / Save Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    setConsumerTab('bookings');
                  }}
                  className="flex-1 py-2.5 px-4 bg-sky-800 hover:bg-sky-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Track Sample & Kit
                </button>
              </div>
            </div>
          )}
                </motion.div>
              </AnimatePresence>
        </div>

        {/* Footer Actions */}
        {cart.length > 0 && step !== 'confirmed' && (
          <div className="no-print px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            {step !== 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 'patient') setStep('cart');
                  else if (step === 'slot') setStep('patient');
                  else if (step === 'payment') setStep('slot');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 bg-white rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div>
                <p className="text-[11px] text-slate-500">Total Payable</p>
                <p className="text-lg font-extrabold font-mono-data text-slate-900">₹{totalAmount}</p>
              </div>
            )}

            {step === 'cart' && (
              <button
                type="button"
                onClick={() => setStep('patient')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <span>Proceed to Booking</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {step === 'patient' && (
              <button
                type="button"
                onClick={() => setStep('slot')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <span>Select Collection Mode</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {step === 'slot' && (
              <button
                type="button"
                onClick={() => setStep('payment')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <span>Continue to Payment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {step === 'payment' && (
              <button
                type="button"
                onClick={handleCompletePayment}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <span>
                  {paymentMethod === 'PayOnCollection' ? `Confirm Booking (₹${totalAmount})` : `Pay ₹${totalAmount} & Book`}
                </span>
                <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
