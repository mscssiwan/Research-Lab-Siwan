import React, { useMemo, useState } from 'react';
import {
  Building2,
  UserPlus,
  Eye,
  EyeOff,
  Edit3,
  KeyRound,
  IndianRupee,
  TrendingUp,
  ClipboardList,
  Search,
  X,
  RefreshCw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import type { UserAccount } from '../../types/lab';

export const AdminFranchiseesTab: React.FC = () => {
  const {
    users,
    bookings,
    createFranchiseeUser,
    updateFranchiseeCredentials,
    toggleUserStatus,
    pushToast,
  } = useLabStore();

  // Add New Franchisee form state
  const [showAddForm, setShowAddForm] = useState(true);
  const [ownerName, setOwnerName] = useState('');
  const [centerName, setCenterName] = useState('');
  const [centerCode, setCenterCode] = useState('');
  const [userIdInput, setUserIdInput] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Visibility & filter states
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [selectedFranchiseeId, setSelectedFranchiseeId] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState('');

  // Edit Credentials Modal
  const [editingPartner, setEditingPartner] = useState<UserAccount | null>(null);
  const [editName, setEditName] = useState('');
  const [editCenterName, setEditCenterName] = useState('');
  const [editUserId, setEditUserId] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPassword, setEditPassword] = useState('');

  const franchisees = useMemo(
    () => users.filter((u) => u.role === 'franchisee'),
    [users]
  );

  const franchiseeBookings = useMemo(
    () => bookings.filter((b) => b.orderType === 'franchisee'),
    [bookings]
  );

  const salesByFranchisee = useMemo(() => {
    const map = new Map<
      string,
      {
        partner: UserAccount;
        orderCount: number;
        b2bSales: number;
        retailValue: number;
        partnerMargin: number;
        paidAmount: number;
        dueAmount: number;
      }
    >();

    franchisees.forEach((f) => {
      map.set(f.id, {
        partner: f,
        orderCount: 0,
        b2bSales: 0,
        retailValue: 0,
        partnerMargin: 0,
        paidAmount: 0,
        dueAmount: 0,
      });
    });

    franchiseeBookings.forEach((b) => {
      const fid = b.franchiseeId ?? b.userId;
      let row = map.get(fid);
      if (!row) {
        // Fallback row if franchisee account was later removed/unmatched
        const fallbackPartner: UserAccount = {
          id: fid,
          name: b.franchiseeName ?? b.patient.referringDoctor ?? 'Partner Centre',
          centerName: b.franchiseeName ?? 'Unknown Centre',
          centerCode: 'FR-LEGACY',
          email: b.patient.email,
          phone: b.patient.phone,
          role: 'franchisee',
          status: 'Active',
          passwordHint: '',
          permissions: { manageBookings: false, uploadReports: false, toggleCatalog: false, manageCoupons: false },
          createdAt: b.createdAt,
        };
        row = {
          partner: fallbackPartner,
          orderCount: 0,
          b2bSales: 0,
          retailValue: 0,
          partnerMargin: 0,
          paidAmount: 0,
          dueAmount: 0,
        };
        map.set(fid, row);
      }

      const paid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
      const due = Math.max(0, b.totalAmount - paid);
      const retail = b.retailTotal ?? b.totalAmount;
      const margin = b.partnerMargin ?? Math.max(0, retail - b.totalAmount);

      row.orderCount += 1;
      row.b2bSales += b.totalAmount;
      row.retailValue += retail;
      row.partnerMargin += margin;
      row.paidAmount += paid;
      row.dueAmount += due;
    });

    return Array.from(map.values()).sort((a, b) => b.b2bSales - a.b2bSales);
  }, [franchisees, franchiseeBookings]);

  const totals = useMemo(() => {
    let totalOrders = 0;
    let totalB2BSales = 0;
    let totalRetail = 0;
    let totalPaid = 0;
    let totalDue = 0;
    salesByFranchisee.forEach((s) => {
      totalOrders += s.orderCount;
      totalB2BSales += s.b2bSales;
      totalRetail += s.retailValue;
      totalPaid += s.paidAmount;
      totalDue += s.dueAmount;
    });
    const activeCount = franchisees.filter((f) => f.status === 'Active').length;
    return { totalOrders, totalB2BSales, totalRetail, totalPaid, totalDue, activeCount };
  }, [salesByFranchisee, franchisees]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return franchiseeBookings.filter((b) => {
      const fid = b.franchiseeId ?? b.userId;
      if (selectedFranchiseeId !== 'all' && fid !== selectedFranchiseeId) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        (b.franchiseeName ?? '').toLowerCase().includes(q) ||
        b.patient.name.toLowerCase().includes(q) ||
        b.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [franchiseeBookings, selectedFranchiseeId, orderSearch]);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#';
    let out = '';
    for (let i = 0; i < 8; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const handleCreateFranchisee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !userIdInput.trim() || !password.trim()) {
      pushToast({
        type: 'error',
        title: 'Required fields missing',
        description: 'Enter Owner Name, User ID, and Password.',
      });
      return;
    }
    createFranchiseeUser(
      ownerName.trim(),
      centerName.trim() || `${ownerName.trim()} Collection Centre`,
      userIdInput.trim(),
      phone.trim(),
      password.trim(),
      centerCode.trim() || undefined
    );
    setOwnerName('');
    setCenterName('');
    setCenterCode('');
    setUserIdInput('');
    setPhone('');
    setPassword('');
  };

  const openEditCredentials = (partner: UserAccount) => {
    setEditingPartner(partner);
    setEditName(partner.name);
    setEditCenterName(partner.centerName ?? '');
    setEditUserId(partner.email);
    setEditPhone(partner.phone);
    setEditPassword(partner.passwordHint);
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPartner || !editUserId.trim() || !editPassword.trim()) {
      pushToast({ type: 'error', title: 'User ID and Password cannot be empty' });
      return;
    }
    updateFranchiseeCredentials(editingPartner.id, {
      name: editName.trim(),
      centerName: editCenterName.trim(),
      email: editUserId.trim(),
      phone: editPhone.trim(),
      passwordHint: editPassword.trim(),
    });
    setEditingPartner(null);
  };

  const maxSale = Math.max(1, ...salesByFranchisee.map((s) => s.b2bSales));

  return (
    <div className="space-y-6">
      {/* 1. Overall Franchisee Sales KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Total Franchisees</span>
            <Building2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-1.5">
            {franchisees.length}
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-0.5">
            {totals.activeCount} Active · {franchisees.length - totals.activeCount} Suspended
          </p>
        </div>

        <div className="bg-white border border-emerald-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-emerald-800">
            <span className="font-semibold">Total B2B Sale</span>
            <IndianRupee className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-emerald-800 mt-1.5">
            ₹{totals.totalB2BSales.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {totals.totalOrders} total partner order(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Paid vs Due (Franchisees)</span>
            <TrendingUp className="w-4 h-4 text-sky-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-sky-900 mt-1.5">
            ₹{totals.totalPaid.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-amber-700 font-semibold mt-0.5">
            Pending Due: ₹{totals.totalDue.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Total Retail Value</span>
            <ClipboardList className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-1.5">
            ₹{totals.totalRetail.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Partner Margin: ₹{Math.max(0, totals.totalRetail - totals.totalB2BSales).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* 2. Add New Franchisee & Set User ID / Password */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Add New Franchisee Partner (Create User ID & Password)
              </h2>
              <p className="text-xs text-slate-600">
                Franchisees cannot change their own User ID or Password — managed strictly by Lab Admin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
          >
            {showAddForm ? 'Hide Form' : '+ Add Franchisee'}
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleCreateFranchisee} className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Owner Full Name *</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Suresh Prasad"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Collection Centre Name *</label>
              <input
                type="text"
                value={centerName}
                onChange={(e) => setCenterName(e.target.value)}
                placeholder="e.g. Gopalganj Blood Collection Point"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Centre Code (Optional)</label>
              <input
                type="text"
                value={centerCode}
                onChange={(e) => setCenterCode(e.target.value)}
                placeholder="Auto (e.g. FR-SWN-102)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data uppercase"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Login User ID / Email *</label>
              <input
                type="text"
                value={userIdInput}
                onChange={(e) => setUserIdInput(e.target.value)}
                placeholder="e.g. gopalganj.lab or owner@lab.in"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Login Password *</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg font-mono-data focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setPassword(generatePassword())}
                  title="Generate Password"
                  className="px-2.5 py-2 border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-slate-700" />
                </button>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Franchisee Account</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 3. Centre-wise Sales Breakdown ("Kaha se kitna sale aa raha hai") */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Franchisee-wise Sales Breakdown (Source Report)
            </h3>
            <p className="text-xs text-slate-500">
              See exact order volume, B2B revenue, paid amount, and pending dues from every franchisee centre.
            </p>
          </div>
          {selectedFranchiseeId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedFranchiseeId('all')}
              className="text-xs font-bold text-sky-800 hover:underline cursor-pointer"
            >
              Show All Centres
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-white">
                <th className="py-3 px-4 font-semibold">Centre / Owner</th>
                <th className="py-3 px-4 font-semibold">Orders</th>
                <th className="py-3 px-4 font-semibold min-w-[160px]">Sales Share</th>
                <th className="py-3 px-4 font-semibold text-right">B2B Sale (Lab Rev)</th>
                <th className="py-3 px-4 font-semibold text-right">Retail Value</th>
                <th className="py-3 px-4 font-semibold text-right">Paid / Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salesByFranchisee.map((row) => {
                const sharePct =
                  totals.totalB2BSales > 0
                    ? Math.round((row.b2bSales / totals.totalB2BSales) * 100)
                    : 0;
                const barWidth =
                  row.b2bSales > 0 ? Math.max(6, Math.round((row.b2bSales / maxSale) * 100)) : 0;
                const isSelected = selectedFranchiseeId === row.partner.id;

                return (
                  <tr
                    key={row.partner.id}
                    onClick={() =>
                      setSelectedFranchiseeId(isSelected ? 'all' : row.partner.id)
                    }
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">
                        {row.partner.centerName ?? row.partner.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {row.partner.name} ·{' '}
                        <span className="font-mono-data">{row.partner.centerCode ?? 'FR'}</span>
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono-data font-bold text-slate-900">
                      {row.orderCount}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 rounded-full"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="font-mono-data text-[11px] font-bold text-slate-700 w-9 text-right">
                          {sharePct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-data text-right font-extrabold text-emerald-800">
                      ₹{row.b2bSales.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 font-mono-data text-right text-slate-600">
                      ₹{row.retailValue.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 font-mono-data text-right">
                      <p className="text-emerald-700 font-semibold">
                        ₹{row.paidAmount.toLocaleString('en-IN')} paid
                      </p>
                      {row.dueAmount > 0 && (
                        <p className="text-amber-700 font-bold text-[11px]">
                          ₹{row.dueAmount.toLocaleString('en-IN')} due
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
              {salesByFranchisee.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No franchisee centres registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Franchisee Accounts & Login Credentials Manager */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-extrabold text-slate-900">
            Franchisee Accounts & Credentials ({franchisees.length})
          </h3>
          <p className="text-xs text-slate-500">
            Only Admin/Developer can view, reset, or suspend franchisee User IDs and Passwords.
          </p>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {franchisees.map((f) => {
            const showPwd = !!visiblePasswords[f.id];
            return (
              <div
                key={f.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {f.centerName ?? f.name}
                    </span>
                    <span className="font-mono-data text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {f.centerCode ?? 'FR'}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        f.status === 'Active'
                          ? 'bg-teal-50 text-teal-800 border border-teal-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    Owner: <strong className="text-slate-800">{f.name}</strong>
                    {f.phone ? ` · Mobile: ${f.phone}` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-data text-[11px] text-slate-700">
                    <span>
                      User ID: <strong className="text-sky-900">{f.email}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      Password:{' '}
                      <strong className="text-slate-900">
                        {showPwd ? f.passwordHint : '••••••••'}
                      </strong>
                      <button
                        type="button"
                        onClick={() =>
                          setVisiblePasswords((prev) => ({ ...prev, [f.id]: !prev[f.id] }))
                        }
                        className="text-slate-500 hover:text-slate-900 cursor-pointer"
                        title={showPwd ? 'Hide password' : 'Show password'}
                      >
                        {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditCredentials(f)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-sky-600 text-slate-800 font-semibold rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-sky-700" />
                    <span>Edit ID / Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleUserStatus(f.id)}
                    className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                      f.status === 'Active'
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {f.status === 'Active' ? 'Suspend' : 'Activate'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Complete Franchisee Orders Feed */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              All Franchisee Orders ({filteredOrders.length})
            </h3>
            <p className="text-xs text-slate-500">
              Track every test booked by franchisee centres across Siwan & nearby zones.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedFranchiseeId}
              onChange={(e) => setSelectedFranchiseeId(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-medium"
            >
              <option value="all">All Franchisees</option>
              {salesByFranchisee.map((s) => (
                <option key={s.partner.id} value={s.partner.id}>
                  {s.partner.centerName ?? s.partner.name}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order or patient..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-48"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-white">
                <th className="py-3 px-4 font-semibold">Order ID</th>
                <th className="py-3 px-4 font-semibold">Franchisee Centre</th>
                <th className="py-3 px-4 font-semibold">Patient / Tests</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">B2B Sale</th>
                <th className="py-3 px-4 font-semibold text-right">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((b) => {
                const paid = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
                const due = Math.max(0, b.totalAmount - paid);
                return (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono-data">
                      <p className="font-bold text-slate-900">{b.id}</p>
                      <p className="text-[11px] text-slate-500">{b.collectionDate}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-emerald-900">
                      {b.franchiseeName ?? 'Partner Centre'}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{b.patient.name}</p>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {b.items.map((i) => i.name).join(', ')}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold text-[11px]">
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono-data text-right font-extrabold text-slate-900">
                      ₹{b.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {due === 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                          <Clock className="w-3.5 h-3.5" /> Due ₹{due}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No franchisee orders match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Franchisee Credentials Modal */}
      {editingPartner && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCredentials}
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden text-xs"
          >
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-300" />
                <div>
                  <p className="text-[10px] font-bold text-amber-300 uppercase">Admin Control</p>
                  <h3 className="text-sm font-extrabold">Update Franchisee ID & Password</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Owner Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Collection Centre Name</label>
                <input
                  type="text"
                  value={editCenterName}
                  onChange={(e) => setEditCenterName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Login User ID / Email</label>
                <input
                  type="text"
                  value={editUserId}
                  onChange={(e) => setEditUserId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Login Password</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setEditPassword(generatePassword())}
                    className="px-3 py-2 border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                    title="Generate Password"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPartner(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Credentials
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
