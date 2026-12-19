import React, { useMemo, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  X,
  CheckCircle2,
  Eye,
  EyeOff,
  Search,
  Image as ImageIcon,
  Sparkles,
  Package,
  FlaskConical,
  Tag,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLabStore } from '../../store/labStore';
import { getFranchisePrice } from '../../utils/pricing';
import type { Coupon, HealthPackage, LabTest } from '../../types/lab';

const TEST_CATEGORIES: LabTest['category'][] = [
  'Hematology',
  'Cardiac & Lipid',
  'Diabetes',
  'Thyroid',
  'Liver & Kidney',
  'Vitamins & Nutrition',
  'Fever & Infection',
  'Urine & Routine',
];

const SAMPLE_TYPES: LabTest['sampleType'][] = [
  'Whole Blood (EDTA)',
  'Serum',
  'Fluoride Plasma',
  'Urine',
  'Blood & Urine',
];

const PACKAGE_CATEGORIES: HealthPackage['category'][] = [
  'Full Body',
  'Senior Care',
  'Fever Panel',
  'Diabetes & Heart',
];

const LAB_PHOTO_PRESETS = [
  {
    label: 'Lab Analyzer',
    url: '/src/assets/images/nabl_automated_lab_1797004046578.jpg',
  },
  {
    label: 'Health Package',
    url: '/src/assets/images/swasthfit_health_package_1797004045571.jpg',
  },
  {
    label: 'Pathology Lab',
    url: '/src/assets/images/hero_pathology_lab_1797004045660.jpg',
  },
  {
    label: 'Home Collection',
    url: '/src/assets/images/home_collection_phlebotomist_1797004044975.jpg',
  },
];

export const AdminCatalogManagerTab: React.FC = () => {
  const {
    tests,
    packages,
    coupons,
    upsertTest,
    deleteTest,
    toggleTestAvailability,
    upsertPackage,
    deletePackage,
    togglePackageAvailability,
    upsertCoupon,
    toggleCoupon,
    pushToast,
  } = useLabStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modal state for Package Add/Edit
  const [editingPkg, setEditingPkg] = useState<HealthPackage | null>(null);
  const [isNewPkg, setIsNewPkg] = useState(false);
  const [pkgHighlightsText, setPkgHighlightsText] = useState('');

  // Modal state for Test Add/Edit
  const [editingTest, setEditingTest] = useState<LabTest | null>(null);
  const [isNewTest, setIsNewTest] = useState(false);

  // Coupon state
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'percent' | 'flat'>('percent');
  const [newValue, setNewValue] = useState('10');

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return packages;
    return packages.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [packages, searchQuery]);

  const filteredTests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tests;
    return tests.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [tests, searchQuery]);

  const openAddNewPackage = () => {
    setIsNewPkg(true);
    setPkgHighlightsText('Free Home Sample Collection\nDoctor Verified Digital Report\nSame Day Reporting');
    setEditingPkg({
      id: `pkg-${Date.now()}`,
      code: `PKG-${Math.floor(100 + Math.random() * 899)}`,
      name: '',
      subtitle: '',
      category: 'Full Body',
      includedTestIds: tests.slice(0, 3).map((t) => t.id),
      totalParametersCount: tests.slice(0, 3).reduce((s, t) => s + t.parameters.length, 0) || 12,
      fastingRequired: '10-12 Hrs Fasting',
      turnaroundTime: 'Same Day (10 hrs)',
      mrp: 1999,
      price: 999,
      franchisePrice: 480,
      available: true,
      imageUrl: '',
      highlights: ['Free Home Sample Collection', 'Doctor Verified Digital Report'],
    });
  };

  const openEditPackage = (pkg: HealthPackage) => {
    setIsNewPkg(false);
    setPkgHighlightsText(pkg.highlights.join('\n'));
    setEditingPkg({ ...pkg, includedTestIds: [...pkg.includedTestIds], highlights: [...pkg.highlights] });
  };

  const openAddNewTest = () => {
    setIsNewTest(true);
    setEditingTest({
      id: `test-${Date.now()}`,
      code: `LAB-${Math.floor(100 + Math.random() * 899)}`,
      name: '',
      category: 'Hematology',
      description: '',
      symptomsKeywords: [],
      sampleType: 'Serum',
      fastingRequired: 'No Fasting Required',
      turnaroundTime: 'Same Day (8 hrs)',
      mrp: 750,
      price: 450,
      franchisePrice: 200,
      available: true,
      imageUrl: '',
      parameters: [
        {
          id: `param-${Date.now()}`,
          name: 'Primary Marker',
          unit: 'mg/dL',
          refMin: 10,
          refMax: 100,
          refIntervalLabel: '10 - 100',
          method: 'Automated Photometry',
        },
      ],
    });
  };

  const openEditTest = (test: LabTest) => {
    setIsNewTest(false);
    setEditingTest({
      ...test,
      symptomsKeywords: [...test.symptomsKeywords],
      parameters: test.parameters.map((p) => ({ ...p })),
    });
  };

  const handlePhotoUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      pushToast({ type: 'error', title: 'Photo too large', description: 'Please choose an image under 3 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const savePackage = (publishLive: boolean) => {
    if (!editingPkg) return;
    if (!editingPkg.name.trim()) {
      pushToast({ type: 'error', title: 'Package name is required' });
      return;
    }
    const highlights = pkgHighlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    upsertPackage({
      ...editingPkg,
      name: editingPkg.name.trim(),
      subtitle: editingPkg.subtitle.trim() || 'Comprehensive preventive diagnostic package at Research Pathology, Siwan.',
      price: Math.max(1, Number(editingPkg.price) || 0),
      mrp: Math.max(Number(editingPkg.price) || 0, Number(editingPkg.mrp) || 0),
      franchisePrice: Math.max(
        1,
        Number(editingPkg.franchisePrice) || getFranchisePrice({ price: Number(editingPkg.price) || 1 })
      ),
      totalParametersCount: Math.max(1, Number(editingPkg.totalParametersCount) || 1),
      imageUrl: editingPkg.imageUrl?.trim() || undefined,
      highlights: highlights.length > 0 ? highlights : ['Doctor Verified Digital Report'],
      available: publishLive,
    });
    setEditingPkg(null);
  };

  const saveTest = (publishLive: boolean) => {
    if (!editingTest) return;
    if (!editingTest.name.trim()) {
      pushToast({ type: 'error', title: 'Test name is required' });
      return;
    }
    upsertTest({
      ...editingTest,
      name: editingTest.name.trim(),
      description:
        editingTest.description.trim() ||
        'Accurate laboratory diagnostic assay with MD Pathologist verification.',
      price: Math.max(1, Number(editingTest.price) || 0),
      mrp: Math.max(Number(editingTest.price) || 0, Number(editingTest.mrp) || 0),
      franchisePrice: Math.max(
        1,
        Number(editingTest.franchisePrice) || getFranchisePrice({ price: Number(editingTest.price) || 1 })
      ),
      imageUrl: editingTest.imageUrl?.trim() || undefined,
      available: publishLive,
    });
    setEditingTest(null);
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;
    const c: Coupon = {
      code: newCode.trim().toUpperCase(),
      description: newDesc.trim() || 'Promotional lab discount',
      discountType: newType,
      value: Math.max(1, Number(newValue) || 10),
      minOrder: 500,
      active: true,
    };
    upsertCoupon(c);
    setNewCode('');
    setNewDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Summary & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Catalog & Product Manager</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Add new products with Name, Photo, Price & Description, edit individual items, or remove items anytime.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tests or packages..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
          />
        </div>
      </div>

      {/* SECTION 1: Health Packages */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-sky-50 to-teal-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-800 text-white flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Health Packages ({filteredPackages.length})
              </h3>
              <p className="text-xs text-slate-600">Full body combos & preventive checkup packages</p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddNewPackage}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add New</span>
          </button>
        </div>

        {filteredPackages.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No packages match your search. Click &ldquo;Add New&rdquo; to publish a new health package.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredPackages.map((pkg) => {
              const isConfirming = confirmDeleteId === pkg.id;
              return (
                <div
                  key={pkg.id}
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {pkg.imageUrl ? (
                      <img
                        src={pkg.imageUrl}
                        alt={pkg.name}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-sky-700 to-teal-600 text-white flex items-center justify-center shrink-0">
                        <Package className="w-6 h-6 opacity-90" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">{pkg.name}</p>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            pkg.available
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {pkg.available ? 'Published' : 'Draft / Paused'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{pkg.subtitle}</p>
                      <p className="text-xs text-slate-500 mt-1 font-mono-data">
                        {pkg.code} · {pkg.category} · {pkg.totalParametersCount} params ·{' '}
                        <span className="line-through text-slate-400">₹{pkg.mrp}</span>{' '}
                        <strong className="text-sky-900">₹{pkg.price}</strong>
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                          Franchisee B2B: ₹{getFranchisePrice(pkg)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                    <button
                      type="button"
                      onClick={() => openEditPackage(pkg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-sky-600 text-slate-800 font-semibold rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-sky-700" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePackageAvailability(pkg.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer border ${
                        pkg.available
                          ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                          : 'bg-sky-700 text-white border-sky-700 hover:bg-sky-800'
                      }`}
                    >
                      {pkg.available ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{pkg.available ? 'Pause' : 'Publish'}</span>
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deletePackage(pkg.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 bg-slate-100 text-slate-700 font-semibold rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(pkg.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: Individual Diagnostic Tests */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-teal-50 to-sky-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Diagnostic Tests ({filteredTests.length})
              </h3>
              <p className="text-xs text-slate-600">Individual pathology tests & blood/urine assays</p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddNewTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-teal-700 to-sky-700 hover:from-teal-800 hover:to-sky-800 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add New</span>
          </button>
        </div>

        {filteredTests.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No diagnostic tests match your search. Click &ldquo;Add New&rdquo; to publish a new test.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTests.map((test) => {
              const isConfirming = confirmDeleteId === test.id;
              return (
                <div
                  key={test.id}
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {test.imageUrl ? (
                      <img
                        src={test.imageUrl}
                        alt={test.name}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-teal-600 to-sky-700 text-white flex items-center justify-center shrink-0">
                        <FlaskConical className="w-6 h-6 opacity-90" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-slate-900">{test.name}</p>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            test.available
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {test.available ? 'Published' : 'Draft / Paused'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{test.description}</p>
                      <p className="text-xs text-slate-500 mt-1 font-mono-data">
                        {test.code} · {test.category} · {test.sampleType} ·{' '}
                        <span className="line-through text-slate-400">₹{test.mrp}</span>{' '}
                        <strong className="text-sky-900">₹{test.price}</strong>
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                          Franchisee B2B: ₹{getFranchisePrice(test)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                    <button
                      type="button"
                      onClick={() => openEditTest(test)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-sky-600 text-slate-800 font-semibold rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-sky-700" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleTestAvailability(test.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer border ${
                        test.available
                          ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                          : 'bg-sky-700 text-white border-sky-700 hover:bg-sky-800'
                      }`}
                    >
                      {test.available ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{test.available ? 'Pause' : 'Publish'}</span>
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteTest(test.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 bg-slate-100 text-slate-700 font-semibold rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(test.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 3: Discount Coupons */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-bold text-slate-900">Discount Coupons</h3>
        </div>
        <form onSubmit={handleAddCoupon} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            placeholder="CODE (e.g. SIWAN15)"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono-data uppercase"
            required
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description"
            className="px-3 py-2 border border-slate-300 rounded-lg sm:col-span-2"
          />
          <div className="flex gap-1.5">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'percent' | 'flat')}
              className="px-2 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="percent">%</option>
              <option value="flat">₹</option>
            </select>
            <input
              type="number"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer"
          >
            Add Coupon
          </button>
        </form>

        <div className="divide-y divide-slate-100 text-xs">
          {coupons.map((c) => (
            <div key={c.code} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono-data font-bold text-slate-900">
                  {c.code} · {c.discountType === 'percent' ? `${c.value}% OFF` : `₹${c.value} OFF`}
                </p>
                <p className="text-slate-500">
                  {c.description} (Min order ₹{c.minOrder})
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleCoupon(c.code)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                  c.active ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {c.active ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ADD NEW / EDIT HEALTH PACKAGE MODAL */}
      <AnimatePresence>
        {editingPkg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-sky-800 to-teal-700 text-white flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                    {isNewPkg ? 'Add New Health Package' : 'Edit Health Package'}
                  </p>
                  <h3 className="text-base font-bold">
                    {editingPkg.name.trim() || 'New Health Package Details'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPkg(null)}
                  className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                {/* Product Name & Code */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Product / Package Name *</label>
                    <input
                      type="text"
                      value={editingPkg.name}
                      onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                      placeholder="e.g. Research Complete Monsoon Checkup"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Package Code</label>
                    <input
                      type="text"
                      value={editingPkg.code}
                      onChange={(e) => setEditingPkg({ ...editingPkg, code: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                    />
                  </div>
                </div>

                {/* Product Photo Upload & URL */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-sky-700" />
                      <span>Product Photo</span>
                    </label>
                    {editingPkg.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setEditingPkg({ ...editingPkg, imageUrl: '' })}
                        className="text-rose-700 hover:underline font-semibold cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-start gap-3">
                    {editingPkg.imageUrl ? (
                      <img
                        src={editingPkg.imageUrl}
                        alt="Preview"
                        className="w-24 h-20 rounded-lg object-cover border border-slate-300 shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-20 rounded-lg border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <ImageIcon className="w-5 h-5" />
                        <span className="text-[10px] mt-1">No Photo</span>
                      </div>
                    )}

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handlePhotoUpload(e, (url) => setEditingPkg({ ...editingPkg, imageUrl: url }))
                            }
                            className="hidden"
                          />
                        </label>
                        {LAB_PHOTO_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setEditingPkg({ ...editingPkg, imageUrl: preset.url })}
                            className="px-2.5 py-1.5 bg-white border border-slate-300 hover:border-sky-600 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={editingPkg.imageUrl ?? ''}
                        onChange={(e) => setEditingPkg({ ...editingPkg, imageUrl: e.target.value })}
                        placeholder="Or paste photo URL (https://...)"
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Price, Franchisee B2B Price, MRP, Category, Parameter Count */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Offer Price (₹) *</label>
                    <input
                      type="number"
                      min={1}
                      value={editingPkg.price}
                      onChange={(e) => setEditingPkg({ ...editingPkg, price: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data font-bold text-sky-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-emerald-800 mb-1">Franchisee B2B (₹)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingPkg.franchisePrice ?? getFranchisePrice(editingPkg)}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, franchisePrice: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-emerald-400 bg-emerald-50/60 rounded-lg font-mono-data font-bold text-emerald-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingPkg.mrp}
                      onChange={(e) => setEditingPkg({ ...editingPkg, mrp: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={editingPkg.category}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, category: e.target.value as HealthPackage['category'] })
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {PACKAGE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Parameters</label>
                    <input
                      type="number"
                      min={1}
                      value={editingPkg.totalParametersCount}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, totalParametersCount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-emerald-800 -mt-2">
                  Note: <strong>Franchisee B2B Price</strong> is completely hidden from general customers and visible only inside the Franchisee Login Panel.
                </p>

                {/* Description */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                  <textarea
                    rows={2}
                    value={editingPkg.subtitle}
                    onChange={(e) => setEditingPkg({ ...editingPkg, subtitle: e.target.value })}
                    placeholder="Explain what this package covers and who should book it..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </div>

                {/* Fasting, TAT, Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Fasting Requirement</label>
                    <input
                      type="text"
                      value={editingPkg.fastingRequired}
                      onChange={(e) => setEditingPkg({ ...editingPkg, fastingRequired: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Report Turnaround</label>
                    <input
                      type="text"
                      value={editingPkg.turnaroundTime}
                      onChange={(e) => setEditingPkg({ ...editingPkg, turnaroundTime: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Key Highlights (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={pkgHighlightsText}
                    onChange={(e) => setPkgHighlightsText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setEditingPkg(null)}
                  className="px-4 py-2 border border-slate-300 bg-white text-slate-700 font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => savePackage(false)}
                    className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-lg cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => savePackage(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-teal-600 to-sky-700 hover:from-teal-700 hover:to-sky-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Publish Live</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD NEW / EDIT DIAGNOSTIC TEST MODAL */}
      <AnimatePresence>
        {editingTest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-sky-800 text-white flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wide">
                    {isNewTest ? 'Add New Diagnostic Test' : 'Edit Diagnostic Test'}
                  </p>
                  <h3 className="text-base font-bold">
                    {editingTest.name.trim() || 'New Diagnostic Test Details'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingTest(null)}
                  className="p-1.5 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                {/* Product Name & Code */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Test / Product Name *</label>
                    <input
                      type="text"
                      value={editingTest.name}
                      onChange={(e) => setEditingTest({ ...editingTest, name: e.target.value })}
                      placeholder="e.g. Complete Blood Count (CBC)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Lab Code</label>
                    <input
                      type="text"
                      value={editingTest.code}
                      onChange={(e) => setEditingTest({ ...editingTest, code: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                    />
                  </div>
                </div>

                {/* Product Photo Upload & URL */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-teal-700" />
                      <span>Product Photo</span>
                    </label>
                    {editingTest.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setEditingTest({ ...editingTest, imageUrl: '' })}
                        className="text-rose-700 hover:underline font-semibold cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row items-start gap-3">
                    {editingTest.imageUrl ? (
                      <img
                        src={editingTest.imageUrl}
                        alt="Preview"
                        className="w-24 h-20 rounded-lg object-cover border border-slate-300 shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-20 rounded-lg border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <ImageIcon className="w-5 h-5" />
                        <span className="text-[10px] mt-1">No Photo</span>
                      </div>
                    )}

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handlePhotoUpload(e, (url) => setEditingTest({ ...editingTest, imageUrl: url }))
                            }
                            className="hidden"
                          />
                        </label>
                        {LAB_PHOTO_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setEditingTest({ ...editingTest, imageUrl: preset.url })}
                            className="px-2.5 py-1.5 bg-white border border-slate-300 hover:border-teal-600 rounded-lg text-[11px] font-medium text-slate-700 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={editingTest.imageUrl ?? ''}
                        onChange={(e) => setEditingTest({ ...editingTest, imageUrl: e.target.value })}
                        placeholder="Or paste photo URL (https://...)"
                        className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Price, Franchisee B2B Price, MRP, Category, Sample Type */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Offer Price (₹) *</label>
                    <input
                      type="number"
                      min={1}
                      value={editingTest.price}
                      onChange={(e) => setEditingTest({ ...editingTest, price: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data font-bold text-sky-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-emerald-800 mb-1">Franchisee B2B (₹)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingTest.franchisePrice ?? getFranchisePrice(editingTest)}
                      onChange={(e) =>
                        setEditingTest({ ...editingTest, franchisePrice: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-emerald-400 bg-emerald-50/60 rounded-lg font-mono-data font-bold text-emerald-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingTest.mrp}
                      onChange={(e) => setEditingTest({ ...editingTest, mrp: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category</label>
                    <select
                      value={editingTest.category}
                      onChange={(e) =>
                        setEditingTest({ ...editingTest, category: e.target.value as LabTest['category'] })
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {TEST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Sample Type</label>
                    <select
                      value={editingTest.sampleType}
                      onChange={(e) =>
                        setEditingTest({ ...editingTest, sampleType: e.target.value as LabTest['sampleType'] })
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                    >
                      {SAMPLE_TYPES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                  <textarea
                    rows={2}
                    value={editingTest.description}
                    onChange={(e) => setEditingTest({ ...editingTest, description: e.target.value })}
                    placeholder="Describe what this test measures and clinical benefits..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  />
                </div>

                {/* Fasting & Turnaround */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Fasting Requirement</label>
                    <input
                      type="text"
                      value={editingTest.fastingRequired}
                      onChange={(e) => setEditingTest({ ...editingTest, fastingRequired: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Report Turnaround</label>
                    <input
                      type="text"
                      value={editingTest.turnaroundTime}
                      onChange={(e) => setEditingTest({ ...editingTest, turnaroundTime: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {/* Parameters Preview / Quick Edit */}
                <div className="border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-sky-700" />
                      <span>Included Lab Parameters ({editingTest.parameters.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTest({
                          ...editingTest,
                          parameters: [
                            ...editingTest.parameters,
                            {
                              id: `param-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              name: 'New Marker',
                              unit: 'mg/dL',
                              refMin: 0,
                              refMax: 100,
                              refIntervalLabel: '0 - 100',
                              method: 'Automated',
                            },
                          ],
                        })
                      }
                      className="text-sky-800 font-semibold hover:underline cursor-pointer"
                    >
                      + Add Parameter
                    </button>
                  </div>
                  <div className="space-y-2">
                    {editingTest.parameters.map((param, idx) => (
                      <div key={param.id} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={param.name}
                          onChange={(e) => {
                            const copy = [...editingTest.parameters];
                            copy[idx] = { ...copy[idx], name: e.target.value };
                            setEditingTest({ ...editingTest, parameters: copy });
                          }}
                          placeholder="Parameter Name"
                          className="col-span-5 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={param.unit}
                          onChange={(e) => {
                            const copy = [...editingTest.parameters];
                            copy[idx] = { ...copy[idx], unit: e.target.value };
                            setEditingTest({ ...editingTest, parameters: copy });
                          }}
                          placeholder="Unit"
                          className="col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-data"
                        />
                        <input
                          type="text"
                          value={param.refIntervalLabel}
                          onChange={(e) => {
                            const copy = [...editingTest.parameters];
                            copy[idx] = { ...copy[idx], refIntervalLabel: e.target.value };
                            setEditingTest({ ...editingTest, parameters: copy });
                          }}
                          placeholder="Ref Range"
                          className="col-span-4 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-data"
                        />
                        {editingTest.parameters.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingTest({
                                ...editingTest,
                                parameters: editingTest.parameters.filter((_, i) => i !== idx),
                              })
                            }
                            className="col-span-1 text-rose-600 hover:text-rose-800 flex justify-center cursor-pointer"
                            title="Remove parameter"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setEditingTest(null)}
                  className="px-4 py-2 border border-slate-300 bg-white text-slate-700 font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveTest(false)}
                    className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-semibold rounded-lg cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => saveTest(true)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-teal-600 to-sky-700 hover:from-teal-700 hover:to-sky-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Publish Live</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
