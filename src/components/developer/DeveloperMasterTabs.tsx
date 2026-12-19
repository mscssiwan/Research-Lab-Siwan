import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  UserPlus,
  RotateCcw,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { getFranchisePrice } from '../../utils/pricing';
import type { CmsConfig, LabTest, PaymentConfig, TestParameter } from '../../types/lab';

export const DeveloperMasterCatalogTab: React.FC = () => {
  const { tests, packages, upsertTest, deleteTest, upsertPackage, deletePackage, pushToast } = useLabStore();
  const [editingTest, setEditingTest] = useState<LabTest | null>(null);

  const openNewTest = () => {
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
      mrp: 800,
      price: 499,
      franchisePrice: 230,
      available: true,
      parameters: [
        {
          id: `p-${Date.now()}`,
          name: 'Primary Marker',
          unit: 'mg/dL',
          refMin: 10,
          refMax: 100,
          refIntervalLabel: '10 - 100',
          method: 'Automated',
        },
      ],
    });
  };

  const handleSaveTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTest || !editingTest.name.trim()) {
      pushToast({ type: 'error', title: 'Test name is required' });
      return;
    }
    upsertTest(editingTest);
    setEditingTest(null);
  };

  const addParameterRow = () => {
    if (!editingTest) return;
    const next: TestParameter = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: 'New Parameter',
      unit: 'U/L',
      refMin: 0,
      refMax: 50,
      refIntervalLabel: '0 - 50',
      method: 'Photometry',
    };
    setEditingTest({ ...editingTest, parameters: [...editingTest.parameters, next] });
  };

  return (
    <div className="space-y-6">
      {/* Master Tests */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Master Test Catalog CRUD ({tests.length})</h3>
            <p className="text-xs text-slate-500">Add, edit, or delete tests, parameters, reference ranges, and pricing</p>
          </div>
          <button
            type="button"
            onClick={openNewTest}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-800 hover:bg-sky-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Test</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-white">
                <th className="py-2.5 px-4 font-semibold">Code</th>
                <th className="py-2.5 px-4 font-semibold">Test Name</th>
                <th className="py-2.5 px-4 font-semibold">Category / Sample</th>
                <th className="py-2.5 px-4 font-semibold">Params</th>
                <th className="py-2.5 px-4 font-semibold text-right">MRP / Retail / B2B</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tests.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-data text-slate-700">{t.code}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{t.name}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {t.category} · {t.sampleType}
                  </td>
                  <td className="py-2.5 px-4 font-mono-data">{t.parameters.length}</td>
                  <td className="py-2.5 px-4 font-mono-data text-right">
                    <span className="text-slate-400 line-through mr-1.5">₹{t.mrp}</span>
                    <strong className="text-slate-900 mr-1.5">₹{t.price}</strong>
                    <span className="text-emerald-700 font-bold">(B2B ₹{getFranchisePrice(t)})</span>
                  </td>
                  <td className="py-2.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditingTest({ ...t, parameters: [...t.parameters] })}
                      className="inline-flex items-center gap-1 text-sky-800 hover:underline font-semibold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTest(t.id)}
                      className="inline-flex items-center gap-1 text-rose-700 hover:underline font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Master Packages */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Health Packages ({packages.length})</h3>
            <p className="text-xs text-slate-500">Manage SwasthFit preventive combo pricing and availability</p>
          </div>
          <button
            type="button"
            onClick={() =>
              upsertPackage({
                id: `pkg-${Date.now()}`,
                code: `PKG-${Math.floor(10 + Math.random() * 89)}`,
                name: 'SwasthFit Custom Wellness Panel',
                subtitle: 'Custom preventive diagnostic combo',
                category: 'Full Body',
                includedTestIds: ['test-cbc', 'test-lipid', 'test-thyroid'],
                totalParametersCount: 17,
                fastingRequired: '10-12 Hrs Fasting',
                turnaroundTime: 'Same Day (10 hrs)',
                mrp: 2200,
                price: 1199,
                available: true,
                highlights: ['Free Home Collection', 'Doctor Verified Report'],
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-800 hover:bg-sky-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Quick Add Package</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {packages.map((p) => (
            <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900">{p.name}</p>
                <p className="text-slate-500">
                  <span className="font-mono-data">{p.code}</span> · {p.totalParametersCount} params · MRP ₹{p.mrp} →{' '}
                  <strong className="text-slate-900">₹{p.price}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => deletePackage(p.id)}
                className="text-rose-700 hover:underline font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Test Modal */}
      {editingTest && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Master Test Editor</h3>
              <button type="button" onClick={() => setEditingTest(null)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTest} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Test Name</label>
                  <input
                    type="text"
                    value={editingTest.name}
                    onChange={(e) => setEditingTest({ ...editingTest, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    required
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

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    value={editingTest.mrp}
                    onChange={(e) => setEditingTest({ ...editingTest, mrp: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Retail Price (₹)</label>
                  <input
                    type="number"
                    value={editingTest.price}
                    onChange={(e) => setEditingTest({ ...editingTest, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-emerald-800 mb-1">Franchisee B2B (₹)</label>
                  <input
                    type="number"
                    value={editingTest.franchisePrice ?? getFranchisePrice(editingTest)}
                    onChange={(e) =>
                      setEditingTest({ ...editingTest, franchisePrice: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-emerald-400 bg-emerald-50/60 rounded-lg font-mono-data font-bold text-emerald-900"
                  />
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
                    <option value="Whole Blood (EDTA)">Whole Blood (EDTA)</option>
                    <option value="Serum">Serum</option>
                    <option value="Fluoride Plasma">Fluoride Plasma</option>
                    <option value="Urine">Urine</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Turnaround Time</label>
                  <input
                    type="text"
                    value={editingTest.turnaroundTime}
                    onChange={(e) => setEditingTest({ ...editingTest, turnaroundTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="font-semibold text-slate-700">
                    Parameters & Biological Reference Intervals ({editingTest.parameters.length})
                  </label>
                  <button
                    type="button"
                    onClick={addParameterRow}
                    className="text-sky-800 font-semibold hover:underline cursor-pointer"
                  >
                    + Add Parameter
                  </button>
                </div>
                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                  {editingTest.parameters.map((param, idx) => (
                    <div key={param.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={param.name}
                        onChange={(e) => {
                          const next = [...editingTest.parameters];
                          next[idx] = { ...param, name: e.target.value };
                          setEditingTest({ ...editingTest, parameters: next });
                        }}
                        placeholder="Parameter"
                        className="col-span-4 px-2 py-1.5 bg-white border border-slate-300 rounded"
                      />
                      <input
                        type="text"
                        value={param.unit}
                        onChange={(e) => {
                          const next = [...editingTest.parameters];
                          next[idx] = { ...param, unit: e.target.value };
                          setEditingTest({ ...editingTest, parameters: next });
                        }}
                        placeholder="Unit"
                        className="col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded font-mono-data"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={param.refMin ?? 0}
                        onChange={(e) => {
                          const next = [...editingTest.parameters];
                          next[idx] = { ...param, refMin: Number(e.target.value) };
                          setEditingTest({ ...editingTest, parameters: next });
                        }}
                        placeholder="Min"
                        className="col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded font-mono-data"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={param.refMax ?? 100}
                        onChange={(e) => {
                          const next = [...editingTest.parameters];
                          next[idx] = { ...param, refMax: Number(e.target.value) };
                          setEditingTest({ ...editingTest, parameters: next });
                        }}
                        placeholder="Max"
                        className="col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded font-mono-data"
                      />
                      <input
                        type="text"
                        value={param.refIntervalLabel}
                        onChange={(e) => {
                          const next = [...editingTest.parameters];
                          next[idx] = { ...param, refIntervalLabel: e.target.value };
                          setEditingTest({ ...editingTest, parameters: next });
                        }}
                        placeholder="Label"
                        className="col-span-2 px-2 py-1.5 bg-white border border-slate-300 rounded font-mono-data"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTest(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Save Master Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const DeveloperUsersTab: React.FC = () => {
  const { users, createAdminUser, createFranchiseeUser, toggleUserStatus, updateUserPermissions } = useLabStore();
  const [accountRole, setAccountRole] = useState<'admin' | 'franchisee'>('franchisee');
  const [name, setName] = useState('');
  const [centerName, setCenterName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [passcode, setPasscode] = useState('partner@2026');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (accountRole === 'franchisee') {
      createFranchiseeUser(name.trim(), centerName.trim(), email.trim(), phone.trim(), passcode.trim());
    } else {
      createAdminUser(name.trim(), email.trim(), phone.trim(), passcode.trim());
    }
    setName('');
    setCenterName('');
    setEmail('');
    setPhone('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-sky-800" />
            <span>Create New {accountRole === 'franchisee' ? 'Franchisee Partner' : 'Lab Admin'} Account</span>
          </h3>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setAccountRole('franchisee');
                setPasscode('partner@2026');
              }}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                accountRole === 'franchisee' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Franchisee Partner
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountRole('admin');
                setPasscode('admin@2026');
              }}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                accountRole === 'admin' ? 'bg-sky-800 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Lab Admin
            </button>
          </div>
        </div>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={accountRole === 'franchisee' ? 'Owner Full Name' : 'Staff Full Name'}
            className="px-3 py-2 border border-slate-300 rounded-lg"
            required
          />
          {accountRole === 'franchisee' && (
            <input
              type="text"
              value={centerName}
              onChange={(e) => setCenterName(e.target.value)}
              placeholder="Collection Centre Name"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
          )}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="px-3 py-2 border border-slate-300 rounded-lg"
            required
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile Number"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
          />
          <input
            type="text"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Initial Passcode"
            className="px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
          />
          <button
            type="submit"
            className={`px-4 py-2 text-white font-semibold rounded-lg cursor-pointer ${
              accountRole === 'franchisee'
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-sky-800 hover:bg-sky-900'
            }`}
          >
            {accountRole === 'franchisee' ? 'Create Partner' : 'Create Admin'}
          </button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900">
            All Registered Users & RBAC Permissions ({users.length})
          </h3>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {users.map((u) => (
            <div key={u.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900">
                  {u.name}{' '}
                  <span
                    className={`font-mono-data uppercase ml-1 ${
                      u.role === 'franchisee' ? 'text-emerald-700' : 'text-sky-800'
                    }`}
                  >
                    [{u.role}]
                  </span>
                  {u.centerName && (
                    <span className="ml-2 text-slate-600 font-medium">
                      · {u.centerName} ({u.centerCode})
                    </span>
                  )}
                </p>
                <div className="text-slate-500 font-mono-data mt-1 space-y-0.5">
                  <p>Mobile: {u.phone}</p>
                  <p>Mail: {u.email}</p>
                </div>
              </div>

              {u.role === 'admin' && (
                <div className="flex flex-wrap items-center gap-3">
                  {(
                    [
                      ['manageBookings', 'Bookings'],
                      ['uploadReports', 'Reports'],
                      ['toggleCatalog', 'Availability'],
                      ['manageCoupons', 'Coupons'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={u.permissions[key]}
                        onChange={(e) =>
                          updateUserPermissions(u.id, {
                            ...u.permissions,
                            [key]: e.target.checked,
                          })
                        }
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-3 shrink-0">
                <span className={`font-semibold ${u.status === 'Active' ? 'text-teal-700' : 'text-rose-700'}`}>
                  {u.status}
                </span>
                {u.role !== 'developer' && (
                  <button
                    type="button"
                    onClick={() => toggleUserStatus(u.id)}
                    className="px-3 py-1.5 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    {u.status === 'Active' ? 'Suspend' : 'Activate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DeveloperCmsAndPaymentTab: React.FC = () => {
  const { cms, paymentConfig, updateCms, updatePaymentConfig, resetDemoData } = useLabStore();
  const [cmsDraft, setCmsDraft] = useState<CmsConfig>(cms);
  const [pincodeInput, setPincodeInput] = useState('');
  const [payDraft, setPayDraft] = useState<PaymentConfig>(paymentConfig);

  const addPincode = () => {
    const cleaned = pincodeInput.trim();
    if (!/^\d{6}$/.test(cleaned)) return;
    if (!cmsDraft.serviceablePincodes.includes(cleaned)) {
      setCmsDraft({ ...cmsDraft, serviceablePincodes: [...cmsDraft.serviceablePincodes, cleaned] });
    }
    setPincodeInput('');
  };

  return (
    <div className="space-y-6">
      {/* CMS & Branding Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateCms(cmsDraft);
        }}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">CMS, Branding & Pincode Serviceability</h3>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save CMS
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lab Brand Name</label>
            <input
              type="text"
              value={cmsDraft.labName}
              onChange={(e) => setCmsDraft({ ...cmsDraft, labName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Mobile / Helpline Phone</label>
            <input
              type="text"
              value={cmsDraft.helplinePhone}
              onChange={(e) => setCmsDraft({ ...cmsDraft, helplinePhone: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Owner Name</label>
            <input
              type="text"
              value={cmsDraft.contactPerson ?? ''}
              onChange={(e) => setCmsDraft({ ...cmsDraft, contactPerson: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lab Email</label>
            <input
              type="email"
              value={cmsDraft.supportEmail}
              onChange={(e) => setCmsDraft({ ...cmsDraft, supportEmail: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lab Address</label>
            <input
              type="text"
              value={cmsDraft.labAddress}
              onChange={(e) => setCmsDraft({ ...cmsDraft, labAddress: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Lab Logo Path / URL</label>
            <input
              type="text"
              value={cmsDraft.logoUrl ?? ''}
              onChange={(e) => setCmsDraft({ ...cmsDraft, logoUrl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Hero Headline</label>
            <input
              type="text"
              value={cmsDraft.heroTitle}
              onChange={(e) => setCmsDraft({ ...cmsDraft, heroTitle: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Home Collection Fee (₹)</label>
            <input
              type="number"
              value={cmsDraft.homeCollectionFee}
              onChange={(e) => setCmsDraft({ ...cmsDraft, homeCollectionFee: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Free Collection Threshold (₹)</label>
            <input
              type="number"
              value={cmsDraft.freeCollectionThreshold}
              onChange={(e) => setCmsDraft({ ...cmsDraft, freeCollectionThreshold: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1.5">Serviceable Pincodes</label>
          <div className="flex gap-2 mb-2.5 max-w-xs">
            <input
              type="text"
              maxLength={6}
              value={pincodeInput}
              onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
              placeholder="Add 6-digit pincode"
              className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg font-mono-data"
            />
            <button
              type="button"
              onClick={addPincode}
              className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-lg cursor-pointer"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {cmsDraft.serviceablePincodes.map((pin) => (
              <span
                key={pin}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-md font-mono-data"
              >
                {pin}
                <button
                  type="button"
                  onClick={() =>
                    setCmsDraft({
                      ...cmsDraft,
                      serviceablePincodes: cmsDraft.serviceablePincodes.filter((p) => p !== pin),
                    })
                  }
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </form>

      {/* Payment & API Config */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updatePaymentConfig(payDraft);
        }}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Payment Gateway, GST & Notification APIs</h3>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save Gateway Config
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Razorpay Key ID</label>
            <input
              type="text"
              value={payDraft.razorpayKeyId}
              onChange={(e) => setPayDraft({ ...payDraft, razorpayKeyId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">UPI Merchant VPA</label>
            <input
              type="text"
              value={payDraft.upiMerchantVpa}
              onChange={(e) => setPayDraft({ ...payDraft, upiMerchantVpa: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">GSTIN</label>
            <input
              type="text"
              value={payDraft.gstin}
              onChange={(e) => setPayDraft({ ...payDraft, gstin: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={payDraft.smsNotifications}
              onChange={(e) => setPayDraft({ ...payDraft, smsNotifications: e.target.checked })}
            />
            <span className="font-semibold text-slate-800">Enable Automated SMS Report Alerts</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={payDraft.whatsappNotifications}
              onChange={(e) => setPayDraft({ ...payDraft, whatsappNotifications: e.target.checked })}
            />
            <span className="font-semibold text-slate-800">Enable WhatsApp Report Delivery</span>
          </label>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4 text-xs">
        <div>
          <p className="font-bold text-slate-900">Restore Seed Pathology Data</p>
          <p className="text-slate-500 mt-0.5">Resets local storage catalog, bookings, and audit logs to initial state.</p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 hover:border-rose-300 text-slate-800 font-semibold rounded-lg cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Demo State
        </button>
      </div>
    </div>
  );
};

export const DeveloperAnalyticsAndLogsTab: React.FC = () => {
  const { bookings, auditLogs } = useLabStore();

  const analytics = useMemo(() => {
    const byItem = new Map<string, { name: string; revenue: number; count: number }>();
    let paidTotal = 0;
    let pendingTotal = 0;

    bookings.forEach((b) => {
      if (b.paymentStatus === 'Paid') paidTotal += b.totalAmount;
      else pendingTotal += b.totalAmount;
      b.items.forEach((it) => {
        const cur = byItem.get(it.name) ?? { name: it.name, revenue: 0, count: 0 };
        cur.revenue += it.price;
        cur.count += 1;
        byItem.set(it.name, cur);
      });
    });

    const topItems = Array.from(byItem.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6);
    const maxRev = Math.max(1, ...topItems.map((i) => i.revenue));
    return { paidTotal, pendingTotal, topItems, maxRev };
  }, [bookings]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Collected Online Revenue</p>
          <p className="text-2xl font-extrabold font-mono-data text-teal-700 mt-1">
            ₹{analytics.paidTotal.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Pending Pay-on-Collection</p>
          <p className="text-2xl font-extrabold font-mono-data text-amber-700 mt-1">
            ₹{analytics.pendingTotal.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Recorded Audit Events</p>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-1">
            {auditLogs.length}
          </p>
        </div>
      </div>

      {/* Test-Wise Revenue Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Test & Package Revenue Breakdown</h3>
        <div className="space-y-3">
          {analytics.topItems.map((item) => {
            const pct = Math.round((item.revenue / analytics.maxRev) * 100);
            return (
              <div key={item.name} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-800">
                    {item.name} ({item.count} orders)
                  </span>
                  <span className="font-mono-data font-bold text-slate-900">
                    ₹{item.revenue.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-800 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Immutable Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900">System Audit Logs (Immutable)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-slate-600">
                <th className="py-2.5 px-4 font-semibold">Timestamp</th>
                <th className="py-2.5 px-4 font-semibold">Actor</th>
                <th className="py-2.5 px-4 font-semibold">Action</th>
                <th className="py-2.5 px-4 font-semibold">Target</th>
                <th className="py-2.5 px-4 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-data text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">
                    {log.actorName}{' '}
                    <span className="font-mono-data text-[11px] text-slate-500">({log.actorRole})</span>
                  </td>
                  <td className="py-2.5 px-4 font-mono-data font-semibold text-sky-900">{log.action}</td>
                  <td className="py-2.5 px-4 font-mono-data text-slate-700">{log.target}</td>
                  <td className="py-2.5 px-4 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
