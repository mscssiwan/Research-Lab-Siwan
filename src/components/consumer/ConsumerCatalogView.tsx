import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Check,
  Plus,
  Clock,
  Droplets,
  MapPin,
  FileUp,
  ArrowRight,
  SlidersHorizontal,
  X,
  CheckCircle2,
  ShieldCheck,
  HeartPulse,
  Activity,
  FlaskConical,
  Sun,
  Thermometer,
  Zap,
  TrendingUp,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import type { HealthPackage, LabTest } from '../../types/lab';

interface ConsumerCatalogViewProps {
  onOpenPrescriptionModal: () => void;
  onJumpToTools: () => void;
}

interface CategoryTheme {
  gradientBar: string;
  iconBg: string;
  hoverBorder: string;
  accentText: string;
  icon: React.ReactNode;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

const getCategoryTheme = (category: string): CategoryTheme => {
  switch (category) {
    case 'Hematology':
      return {
        gradientBar: 'from-rose-500 to-pink-500',
        iconBg: 'bg-rose-100 text-rose-700',
        hoverBorder: 'hover:border-rose-300',
        accentText: 'text-rose-700',
        icon: <Droplets className="w-4 h-4" />,
      };
    case 'Diabetes':
      return {
        gradientBar: 'from-amber-500 to-orange-500',
        iconBg: 'bg-amber-100 text-amber-700',
        hoverBorder: 'hover:border-amber-300',
        accentText: 'text-amber-700',
        icon: <Activity className="w-4 h-4" />,
      };
    case 'Thyroid':
      return {
        gradientBar: 'from-indigo-500 to-blue-600',
        iconBg: 'bg-indigo-100 text-indigo-700',
        hoverBorder: 'hover:border-indigo-300',
        accentText: 'text-indigo-700',
        icon: <Zap className="w-4 h-4" />,
      };
    case 'Cardiac & Lipid':
      return {
        gradientBar: 'from-sky-500 to-cyan-500',
        iconBg: 'bg-sky-100 text-sky-700',
        hoverBorder: 'hover:border-sky-300',
        accentText: 'text-sky-700',
        icon: <HeartPulse className="w-4 h-4" />,
      };
    case 'Liver & Kidney':
      return {
        gradientBar: 'from-emerald-500 to-teal-600',
        iconBg: 'bg-emerald-100 text-emerald-700',
        hoverBorder: 'hover:border-emerald-300',
        accentText: 'text-emerald-700',
        icon: <ShieldCheck className="w-4 h-4" />,
      };
    case 'Vitamins & Nutrition':
      return {
        gradientBar: 'from-orange-400 to-amber-500',
        iconBg: 'bg-orange-100 text-orange-700',
        hoverBorder: 'hover:border-orange-300',
        accentText: 'text-orange-700',
        icon: <Sun className="w-4 h-4" />,
      };
    case 'Fever & Infection':
      return {
        gradientBar: 'from-red-500 to-orange-500',
        iconBg: 'bg-red-100 text-red-700',
        hoverBorder: 'hover:border-red-300',
        accentText: 'text-red-700',
        icon: <Thermometer className="w-4 h-4" />,
      };
    default:
      return {
        gradientBar: 'from-teal-500 to-cyan-600',
        iconBg: 'bg-teal-100 text-teal-700',
        hoverBorder: 'hover:border-teal-300',
        accentText: 'text-teal-700',
        icon: <FlaskConical className="w-4 h-4" />,
      };
  }
};

const PACKAGE_GRADIENTS = [
  'from-sky-700 via-blue-700 to-cyan-600',
  'from-teal-700 via-emerald-600 to-teal-500',
  'from-indigo-700 via-blue-700 to-sky-600',
  'from-amber-600 via-orange-500 to-amber-500',
];

export const ConsumerCatalogView: React.FC<ConsumerCatalogViewProps> = ({
  onOpenPrescriptionModal,
  onJumpToTools,
}) => {
  const { tests, packages, cart, addToCart, setIsCartOpen, cms, pushToast } = useLabStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showComparison, setShowComparison] = useState(false);
  const [inspectTest, setInspectTest] = useState<LabTest | null>(null);
  const [inspectPkg, setInspectPkg] = useState<HealthPackage | null>(null);
  const [pincodeInput, setPincodeInput] = useState('841226');
  const [pincodeResult, setPincodeResult] = useState<'idle' | 'available' | 'unavailable'>('idle');

  const categories = [
    'All',
    'Hematology',
    'Diabetes',
    'Thyroid',
    'Cardiac & Lipid',
    'Liver & Kidney',
    'Vitamins & Nutrition',
    'Fever & Infection',
    'Urine & Routine',
  ];

  const quickSymptomTerms = ['Fever', 'Diabetes', 'Thyroid', 'Fatigue', 'Cholesterol', 'Full Body'];

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tests.filter((t) => {
      if (!t.available) return false;
      const catMatch = selectedCategory === 'All' || t.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.symptomsKeywords.some((k) => k.toLowerCase().includes(q)) ||
        t.parameters.some((p) => p.name.toLowerCase().includes(q))
      );
    });
  }, [tests, selectedCategory, searchQuery]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const published = packages.filter((p) => p.available);
    if (!q) return published;
    return published.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.highlights.some((h) => h.toLowerCase().includes(q))
    );
  }, [packages, searchQuery]);

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const matchedTests = tests
      .filter(
        (t) =>
          t.available &&
          (t.name.toLowerCase().includes(q) ||
            t.symptomsKeywords.some((k) => k.toLowerCase().includes(q)))
      )
      .slice(0, 4)
      .map((t) => ({
        type: 'test' as const,
        id: t.id,
        name: t.name,
        price: t.price,
        sub: `${t.parameters.length} parameters · ${t.turnaroundTime}`,
        test: t,
      }));

    const matchedPkgs = packages
      .filter((p) => p.available && (p.name.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)))
      .slice(0, 2)
      .map((p) => ({
        type: 'package' as const,
        id: p.id,
        name: p.name,
        price: p.price,
        sub: `${p.totalParametersCount} parameters · Health Package`,
        pkg: p,
      }));

    return [...matchedPkgs, ...matchedTests];
  }, [searchQuery, tests, packages]);

  const isInCart = (id: string) => cart.some((c) => c.itemId === id);

  const handleAddTest = (t: LabTest) => {
    if (!t.available) {
      pushToast({ type: 'error', title: `${t.name} is temporarily unavailable` });
      return;
    }
    addToCart({
      itemId: t.id,
      itemType: 'test',
      name: t.name,
      price: t.price,
      mrp: t.mrp,
      parametersCount: t.parameters.length,
      fastingRequired: t.fastingRequired,
      turnaroundTime: t.turnaroundTime,
    });
  };

  const handleAddPackage = (p: HealthPackage) => {
    if (!p.available) {
      pushToast({ type: 'error', title: `${p.name} is temporarily unavailable` });
      return;
    }
    addToCart({
      itemId: p.id,
      itemType: 'package',
      name: p.name,
      price: p.price,
      mrp: p.mrp,
      parametersCount: p.totalParametersCount,
      fastingRequired: p.fastingRequired,
      turnaroundTime: p.turnaroundTime,
    });
  };

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincodeInput.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      pushToast({ type: 'error', title: 'Enter a valid 6-digit Indian pincode' });
      return;
    }
    if (cms.serviceablePincodes.includes(cleaned)) {
      setPincodeResult('available');
      pushToast({ type: 'success', title: `Home collection available in ${cleaned}` });
    } else {
      setPincodeResult('unavailable');
      pushToast({ type: 'info', title: `Home collection unavailable for ${cleaned}. Lab visit open.` });
    }
  };

  const comparisonTestsList = useMemo(() => {
    const ids = new Set<string>();
    packages.forEach((p) => p.includedTestIds.forEach((id) => ids.add(id)));
    return tests.filter((t) => ids.has(t.id));
  }, [packages, tests]);

  const trustCards = [
    {
      title: '90 Mins',
      desc: 'Certified Home Arrival',
      cardBg: 'from-white to-sky-50 border-sky-200',
      iconBg: 'from-sky-600 to-blue-700',
      titleColor: 'text-sky-950',
      icon: <Clock className="w-5 h-5" />,
    },
    {
      title: '6 Hours',
      desc: 'Express MD Digital Report',
      cardBg: 'from-white to-teal-50 border-teal-200',
      iconBg: 'from-teal-600 to-emerald-600',
      titleColor: 'text-teal-950',
      icon: <Zap className="w-5 h-5" />,
    },
    {
      title: `Free Above ₹${cms.freeCollectionThreshold}`,
      desc: '2°C–8°C Cold-Chain Pickup',
      cardBg: 'from-white to-amber-50 border-amber-200',
      iconBg: 'from-amber-500 to-orange-500',
      titleColor: 'text-amber-950',
      icon: <ShieldCheck className="w-5 h-5" />,
    },
    {
      title: 'Optimal + Std',
      desc: 'Longevity Biomarker Trends',
      cardBg: 'from-white to-indigo-50 border-indigo-200',
      iconBg: 'from-indigo-600 to-sky-600',
      titleColor: 'text-indigo-950',
      icon: <TrendingUp className="w-5 h-5" />,
    },
  ];

  return (
    <div className="bg-[#f4f8fc]">
      {/* 1. Vibrant Clinical Blue & Teal Hero Banner with Ambient Light Drift */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#073763] via-[#0B5A8E] to-[#0D9488] text-white">
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, 26, 0], y: [0, -16, 0], scale: [1, 1.06, 1] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -right-16 w-96 h-96 rounded-full bg-amber-300/15 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, -20, 0], y: [0, 18, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full bg-teal-300/20 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                className="text-xs font-bold text-amber-300 tracking-wide"
              >
                {cms.accreditationText}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.05, ease: EASE_OUT_EXPO }}
                className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white tracking-tight leading-[1.12] text-balance max-w-2xl mt-2.5"
              >
                {cms.heroTitle}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.1, ease: EASE_OUT_EXPO }}
                className="text-[15px] sm:text-base text-sky-100 mt-4 leading-relaxed max-w-xl"
              >
                {cms.heroSubtitle}
              </motion.p>

              {/* High-Contrast Smart Search Bar */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: 0.14, ease: EASE_OUT_EXPO }}
                className="relative mt-7 max-w-xl"
              >
                <div className="flex items-center bg-white rounded-xl shadow-lg ring-1 ring-white/30 focus-within:ring-4 focus-within:ring-amber-300/60 transition-all duration-200">
                  <Search className="w-5 h-5 text-sky-700 ml-4 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tests, packages, or symptoms (e.g. CBC, Thyroid, Fever)..."
                    className="w-full px-3.5 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="p-2.5 text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Live Search Dropdown */}
                <AnimatePresence>
                  {liveSuggestions.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="absolute left-0 right-0 top-full mt-2 bg-white border border-sky-200 rounded-xl shadow-2xl z-30 divide-y divide-slate-100 overflow-hidden text-slate-900"
                    >
                      {liveSuggestions.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-sky-50/70 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (item.type === 'test' && item.test) setInspectTest(item.test);
                              if (item.type === 'package' && item.pkg) setInspectPkg(item.pkg);
                            }}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                          >
                            <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">{item.sub}</p>
                          </button>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-sm font-bold font-mono-data text-sky-900">
                              ₹{item.price}
                            </span>
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              type="button"
                              onClick={() => {
                                if (item.type === 'test' && item.test) handleAddTest(item.test);
                                if (item.type === 'package' && item.pkg) handleAddPackage(item.pkg);
                              }}
                              className="px-3 py-1.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap transition-all"
                            >
                              {isInCart(item.id) ? 'Added' : 'Add'}
                            </motion.button>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Quick Symptom Search Controls */}
                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  <span className="text-xs font-medium text-sky-100 mr-1">Popular searches:</span>
                  {quickSymptomTerms.map((term) => (
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.95 }}
                      key={term}
                      type="button"
                      onClick={() => {
                        setSearchQuery(term);
                        setSelectedCategory('All');
                      }}
                      className="px-2.5 py-1 bg-white/15 hover:bg-amber-400 hover:text-slate-950 text-white border border-white/20 text-xs font-medium rounded-md transition-colors cursor-pointer"
                    >
                      {term}
                    </motion.button>
                  ))}
                </div>
              </motion.div>

              {/* Primary & Secondary Action Row */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: 0.2, ease: EASE_OUT_EXPO }}
                className="flex flex-wrap items-center gap-3 mt-7"
              >
                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  href="#packages-section"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold rounded-xl shadow-md transition-colors whitespace-nowrap"
                >
                  <span>Explore Health Packages</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.a>
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenPrescriptionModal}
                  className="inline-flex items-center gap-2 px-4 py-3 bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileUp className="w-4 h-4 text-amber-300" />
                  <span>Upload Prescription</span>
                </motion.button>
                <button
                  type="button"
                  onClick={onJumpToTools}
                  className="text-sm font-semibold text-amber-200 hover:text-white px-2 py-2.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  AI Test Guide & Calculators →
                </button>
              </motion.div>
            </div>

            {/* Hero Right Clinical Visual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: EASE_OUT_EXPO }}
              className="lg:col-span-5"
            >
              <div className="group h-64 sm:h-80 lg:h-full rounded-2xl overflow-hidden border border-white/25 bg-sky-900 relative shadow-2xl">
                <img
                  src="/src/assets/images/hero_pathology_lab_1797004045660.jpg"
                  alt="Research Pathology, Siwan NABL accredited clinical pathology laboratory"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-5 text-white">
                  <p className="text-xs font-semibold text-amber-300">Central Reference Lab · ISO 15189</p>
                  <p className="text-sm font-semibold mt-0.5 leading-snug">
                    Automated Roche & Siemens Analyzers · Cold-Chain Barcoded Samples
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Full-Width Color-Coded Clinical Trust Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {trustCards.map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35, delay: 0.16 + idx * 0.05, ease: EASE_OUT_EXPO }}
              className={`group bg-gradient-to-br ${card.cardBg} border rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3.5`}
            >
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.iconBg} text-white flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover:scale-110`}
              >
                {card.icon}
              </div>
              <div>
                <p className={`text-base font-extrabold font-mono-data ${card.titleColor}`}>{card.title}</p>
                <p className="text-xs text-slate-600">{card.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 2. Health Packages & Comparison View */}
      <section id="packages-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold text-teal-700">Preventive Care Combos</p>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              SwasthFit Full Body Health Packages
            </h2>
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setShowComparison((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border transition-all duration-200 cursor-pointer whitespace-nowrap self-start sm:self-auto ${
              showComparison
                ? 'bg-gradient-to-r from-sky-700 to-teal-600 text-white border-transparent shadow-sm'
                : 'bg-white text-sky-900 border-sky-200 hover:border-sky-400 hover:bg-sky-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showComparison ? 'Hide Package Comparison' : 'Compare Packages Side-by-Side'}</span>
          </motion.button>
        </div>

        {/* Side-by-Side Package Comparison Table */}
        <AnimatePresence>
          {showComparison && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              className="mb-8 bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-sm"
            >
              <div className="px-5 py-3.5 border-b border-sky-200 flex items-center justify-between bg-gradient-to-r from-sky-800 to-teal-700 text-white">
                <h3 className="text-sm font-bold">Package Comparison Matrix</h3>
                <span className="text-xs text-sky-100">Compare included profiles & savings</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-sky-50/70">
                      <th className="py-3 px-4 font-semibold text-slate-700 min-w-[200px]">Feature / Diagnostic Profile</th>
                      {packages.map((pkg) => (
                        <th key={pkg.id} className="py-3 px-4 font-bold text-slate-900 min-w-[170px]">
                          <div>{pkg.name}</div>
                          <div className="font-mono-data text-teal-700 mt-0.5">
                            ₹{pkg.price}{' '}
                            <span className="text-slate-400 line-through font-normal">₹{pkg.mrp}</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-700">Total Parameters</td>
                      {packages.map((pkg) => (
                        <td key={pkg.id} className="py-2.5 px-4 font-mono-data font-semibold text-sky-900">
                          {pkg.totalParametersCount} Parameters
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-700">Fasting Requirement</td>
                      {packages.map((pkg) => (
                        <td key={pkg.id} className="py-2.5 px-4 text-slate-700">
                          {pkg.fastingRequired}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-700">Report Turnaround</td>
                      {packages.map((pkg) => (
                        <td key={pkg.id} className="py-2.5 px-4 text-slate-700">
                          {pkg.turnaroundTime}
                        </td>
                      ))}
                    </tr>
                    {comparisonTestsList.map((test) => (
                      <tr key={test.id} className="hover:bg-sky-50/40">
                        <td className="py-2.5 px-4 text-slate-700">{test.name}</td>
                        {packages.map((pkg) => {
                          const included = pkg.includedTestIds.includes(test.id);
                          return (
                            <td key={pkg.id} className="py-2.5 px-4">
                              {included ? (
                                <span className="inline-flex items-center gap-1 text-teal-700 font-semibold">
                                  <Check className="w-3.5 h-3.5" /> Included
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr className="bg-sky-50/50">
                      <td className="py-3 px-4 font-semibold text-slate-900">Quick Action</td>
                      {packages.map((pkg) => (
                        <td key={pkg.id} className="py-3 px-4">
                          <motion.button
                            whileTap={{ scale: 0.96 }}
                            type="button"
                            onClick={() => handleAddPackage(pkg)}
                            className="px-3.5 py-1.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap transition-all"
                          >
                            {isInCart(pkg.id) ? 'In Cart' : `Book ₹${pkg.price}`}
                          </motion.button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Colourful Signature SwasthFit Package Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredPackages.map((pkg, idx) => {
            const discountPct = Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100);
            const inCart = isInCart(pkg.id);
            const headerGrad = PACKAGE_GRADIENTS[idx % PACKAGE_GRADIENTS.length];
            return (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.32, delay: idx * 0.05, ease: EASE_OUT_EXPO }}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-xl hover:border-sky-300 transition-shadow"
              >
                <div>
                  {/* Optional Product Cover Photo */}
                  {pkg.imageUrl && (
                    <div className="h-36 w-full overflow-hidden border-b border-slate-100">
                      <img
                        src={pkg.imageUrl}
                        alt={pkg.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                    </div>
                  )}
                  {/* Rich Colored Package Header Band */}
                  <div className={`bg-gradient-to-r ${headerGrad} p-5 text-white`}>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-white/90 font-medium">
                      <span>{pkg.category}</span>
                      <span className="font-mono-data font-semibold text-amber-200">
                        {pkg.totalParametersCount} Parameters
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-white mt-1.5 leading-snug">
                      {pkg.name}
                    </h3>
                  </div>

                  <div className="p-5 pb-0">
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{pkg.subtitle}</p>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>{pkg.fastingRequired}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>Report: {pkg.turnaroundTime}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 mt-4 pt-4 border-t border-slate-100 bg-slate-50/50">
                  <div className="flex items-baseline justify-between mb-3">
                    <div>
                      <span className="text-xl font-extrabold font-mono-data text-slate-900">
                        ₹{pkg.price.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-mono-data text-slate-400 line-through ml-2">
                        ₹{pkg.mrp.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-700 font-mono-data">
                      {discountPct}% OFF
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      disabled={!pkg.available}
                      onClick={() => (inCart ? setIsCartOpen(true) : handleAddPackage(pkg))}
                      className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        !pkg.available
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : inCart
                          ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                          : 'bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white shadow-xs'
                      }`}
                    >
                      {!pkg.available ? 'Unavailable' : inCart ? 'Go to Cart' : 'Add to Cart'}
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setInspectPkg(pkg)}
                      className="py-2.5 px-3 border border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      Details
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 3. Individual Diagnostic Tests Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold text-teal-700">Individual Pathology Tests</p>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Diagnostic Test Catalog ({filteredTests.length})
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:text-sky-900 hover:border-sky-300 hover:bg-sky-50/50'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="catalog-category-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-sky-700 to-teal-600 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredTests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-base font-bold text-slate-900">
              No diagnostic tests matched &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Try searching for CBC, Lipid, Vitamin D, Thyroid, or clear your category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-4 px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Reset Catalog Filters
            </button>
          </div>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTests.map((test) => {
              const discountPct = Math.round(((test.mrp - test.price) / test.mrp) * 100);
              const inCart = isInCart(test.id);
              const theme = getCategoryTheme(test.category);
              return (
                <motion.div
                  layout
                  key={test.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className={`group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-lg transition-shadow ${theme.hoverBorder}`}
                >
                  {/* Subtle Top Color Spectrum Strip */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradientBar}`} />
                  {test.imageUrl && (
                    <div className="h-36 w-full overflow-hidden border-b border-slate-100">
                      <img
                        src={test.imageUrl}
                        alt={test.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110`}
                          >
                            {theme.icon}
                          </div>
                          <div className="text-xs">
                            <p className={`font-semibold ${theme.accentText}`}>{test.category}</p>
                            <p className="font-mono-data text-slate-500">{test.code}</p>
                          </div>
                        </div>
                        <span className={`text-xs font-semibold whitespace-nowrap ${test.available ? 'text-teal-700' : 'text-rose-600'}`}>
                          {test.available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 mt-3 leading-snug">
                        {test.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-2">
                        {test.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-3 text-xs text-slate-600">
                        <span className="font-mono-data font-semibold text-slate-800">
                          {test.parameters.length} Parameters
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{test.sampleType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{test.fastingRequired}</span>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-extrabold font-mono-data text-slate-900">
                            ₹{test.price.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs font-mono-data text-slate-400 line-through">
                            ₹{test.mrp.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[11px] font-extrabold font-mono-data text-emerald-700">
                            {discountPct}% off
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">Report: {test.turnaroundTime}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          type="button"
                          onClick={() => setInspectTest(test)}
                          className="px-3 py-2 border border-slate-200 hover:border-sky-300 hover:bg-sky-50 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
                        >
                          Info
                        </motion.button>
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          disabled={!test.available}
                          onClick={() => (inCart ? setIsCartOpen(true) : handleAddTest(test))}
                          className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            !test.available
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : inCart
                              ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                              : 'bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white shadow-xs'
                          }`}
                        >
                          {inCart ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>In Cart</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </section>

      {/* 4. Colorful Clinical Process & Doorstep Collection Integrity Band */}
      <section className="bg-gradient-to-br from-sky-50 via-white to-teal-50 border-t border-sky-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
          {/* 3-Step Clinical Excellence Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'Book Online or Upload Rx',
                desc: "Select tests, preventive SwasthFit packages, or upload a doctor's slip—choose doorstep phlebotomist pickup, painless micro-kit, or lab visit.",
                border: 'border-sky-200/80',
                badgeGrad: 'from-sky-600 to-blue-700',
              },
              {
                num: '02',
                title: 'Barcoded Cold-Chain Transit',
                desc: 'Every vacutainer is barcoded at your doorstep and transported in 2°C–8°C temperature-monitored kits directly to our NABL reference analyzers.',
                border: 'border-teal-200/80',
                badgeGrad: 'from-teal-600 to-emerald-600',
              },
              {
                num: '03',
                title: 'Optimal-Range MD Reports',
                desc: 'Receive QR-verified PDF reports comparing standard & optimal longevity ranges, AI plain-language explanations, and 1-click GP video reviews.',
                border: 'border-amber-200/80',
                badgeGrad: 'from-amber-500 to-orange-500',
              },
            ].map((step, idx) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.3, delay: idx * 0.07, ease: EASE_OUT_EXPO }}
                className={`bg-white border ${step.border} rounded-2xl p-6 shadow-xs hover:shadow-md transition-shadow`}
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${step.badgeGrad} text-white font-mono-data font-bold text-sm flex items-center justify-center shadow-xs`}
                >
                  {step.num}
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-4">{step.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
            className="bg-white border border-sky-200 rounded-2xl p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
          >
            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="group rounded-2xl overflow-hidden border border-sky-200 h-56 sm:h-64 lg:h-full">
                <img
                  src="/src/assets/images/home_collection_phlebotomist_1797004044975.jpg"
                  alt="Certified Research Pathology, Siwan phlebotomist arriving for home sample collection"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="group rounded-2xl overflow-hidden border border-teal-200 h-56 sm:h-64 lg:h-full">
                <img
                  src="/src/assets/images/nabl_automated_lab_1797004046578.jpg"
                  alt="Automated clinical biochemistry and hematology sample racks"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-bold text-teal-700">Doorstep Diagnostics</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                Safe Home Sample Collection in 90 Minutes
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed max-w-2xl">
                Our certified phlebotomists carry sealed single-use vacutainers and temperature-controlled transport kits. Check home collection availability in your pincode below.
              </p>

              <form onSubmit={handleCheckPincode} className="mt-5 flex flex-wrap items-center gap-3 max-w-md">
                <div className="relative flex-1 min-w-[180px]">
                  <MapPin className="w-4 h-4 text-sky-700 absolute left-3 top-3" />
                  <input
                    type="text"
                    maxLength={6}
                    value={pincodeInput}
                    onChange={(e) => {
                      setPincodeInput(e.target.value.replace(/\D/g, ''));
                      setPincodeResult('idle');
                    }}
                    placeholder="Enter 6-digit Pincode"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono-data border border-sky-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-sm font-semibold rounded-xl shadow-xs cursor-pointer whitespace-nowrap transition-all"
                >
                  Check Availability
                </motion.button>
              </form>

              {pincodeResult === 'available' && (
                <p className="text-xs font-semibold text-teal-700 mt-2.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Home collection active for {pincodeInput} · Morning slots open from 06:30 AM.
                </p>
              )}
              {pincodeResult === 'unavailable' && (
                <p className="text-xs font-semibold text-amber-700 mt-2.5">
                  Home pickup not yet active for {pincodeInput}. Try sample pincodes: {cms.serviceablePincodes.slice(0, 5).join(', ')} or choose Self-Collection Micro-Kit / Lab Visit at checkout.
                </p>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  Barcoded Cold-Chain Transit
                </span>
                <span>Mobile: <strong className="font-mono-data text-sky-900">{cms.helplinePhone}</strong>{cms.contactPerson ? ` (${cms.contactPerson})` : ''}</span>
                <span>Support: <strong className="text-sky-900">{cms.supportEmail}</strong></span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Test Parameter Detail Modal */}
      <AnimatePresence>
        {inspectTest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-sky-800 to-teal-700 text-white flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-amber-300">
                    {inspectTest.category} · <span className="font-mono-data">{inspectTest.code}</span>
                  </p>
                  <h3 className="text-lg font-bold mt-0.5">{inspectTest.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectTest(null)}
                  className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4">
                {inspectTest.imageUrl && (
                  <div className="rounded-xl overflow-hidden border border-sky-200 h-44">
                    <img
                      src={inspectTest.imageUrl}
                      alt={inspectTest.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="text-sm text-slate-600 leading-relaxed">{inspectTest.description}</p>
                <div className="grid grid-cols-3 gap-3 bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 text-xs">
                  <div>
                    <span className="text-slate-500 block">Sample Type</span>
                    <strong className="text-sky-950">{inspectTest.sampleType}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Preparation</span>
                    <strong className="text-sky-950">{inspectTest.fastingRequired}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Report TAT</span>
                    <strong className="text-teal-800">{inspectTest.turnaroundTime}</strong>
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-2">
                    Parameters Included ({inspectTest.parameters.length})
                  </h4>
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                    {inspectTest.parameters.map((p) => (
                      <div key={p.id} className="flex items-center justify-between px-3.5 py-2">
                        <span className="font-medium text-slate-800">{p.name}</span>
                        <span className="font-mono-data text-slate-500">
                          Std: {p.refIntervalLabel} {p.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="text-xl font-extrabold font-mono-data text-slate-900">₹{inspectTest.price}</span>
                  <span className="text-xs font-mono-data text-slate-400 line-through ml-2">₹{inspectTest.mrp}</span>
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  disabled={!inspectTest.available}
                  onClick={() => {
                    handleAddTest(inspectTest);
                    setInspectTest(null);
                  }}
                  className="px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  {isInCart(inspectTest.id) ? 'Already in Cart' : 'Add Test to Cart'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Package Detail Modal */}
      <AnimatePresence>
        {inspectPkg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-sky-800 to-teal-700 text-white flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-amber-300">
                    {inspectPkg.category} · {inspectPkg.totalParametersCount} Parameters
                  </p>
                  <h3 className="text-lg font-bold mt-0.5">{inspectPkg.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectPkg(null)}
                  className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4">
                <div className="rounded-xl overflow-hidden border border-sky-200 h-40">
                  <img
                    src={inspectPkg.imageUrl || '/src/assets/images/swasthfit_health_package_1797004045571.jpg'}
                    alt={inspectPkg.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-sm text-slate-600">{inspectPkg.subtitle}</p>
                <div className="space-y-1.5">
                  {inspectPkg.highlights.map((h) => (
                    <p key={h} className="text-xs font-medium text-slate-700 flex items-center gap-2">
                      <Check className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>{h}</span>
                    </p>
                  ))}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-2">Included Diagnostic Profiles</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {inspectPkg.includedTestIds.map((tid) => {
                      const found = tests.find((t) => t.id === tid);
                      if (!found) return null;
                      return (
                        <div key={tid} className="p-2.5 bg-sky-50/70 border border-sky-200 rounded-lg text-xs">
                          <p className="font-semibold text-slate-900">{found.name}</p>
                          <p className="text-sky-800 mt-0.5">{found.parameters.length} parameters</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  <span className="text-xl font-extrabold font-mono-data text-slate-900">₹{inspectPkg.price}</span>
                  <span className="text-xs font-mono-data text-slate-400 line-through ml-2">₹{inspectPkg.mrp}</span>
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => {
                    handleAddPackage(inspectPkg);
                    setInspectPkg(null);
                  }}
                  className="px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  {isInCart(inspectPkg.id) ? 'Already in Cart' : 'Book Package'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
