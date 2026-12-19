import React, { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  FileSpreadsheet,
  FileUp,
  Tags,
  Database,
  Users,
  Settings,
  BarChart3,
  LogOut,
  Lock,
  ShieldCheck,
  Terminal,
  ArrowRight,
  ArrowLeft,
  IndianRupee,
  FileText,
  Building2,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { FeaturesBrochureModal } from '../shared/FeaturesBrochureModal';
import {
  AdminBookingsTab,
  AdminOverviewTab,
  AdminPrescriptionsTab,
  AdminReportsUploadTab,
} from '../admin/AdminOperationsTabs';
import { AdminCatalogManagerTab } from '../admin/AdminCatalogManagerTab';
import { AdminFranchiseesTab } from '../admin/AdminFranchiseesTab';
import { AdminFinanceTab, buildFinanceRows } from '../admin/AdminFinanceTab';
import {
  DeveloperAnalyticsAndLogsTab,
  DeveloperCmsAndPaymentTab,
  DeveloperMasterCatalogTab,
  DeveloperUsersTab,
} from '../developer/DeveloperMasterTabs';

export const StaffWorkspaceShell: React.FC = () => {
  const { activeRole, currentUser, cms, logoutRole, authenticateUser, switchRole, users, bookings } = useLabStore();
  const isDeveloper = activeRole === 'developer';
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [brochureOpen, setBrochureOpen] = useState(false);

  const dueCount = React.useMemo(
    () => buildFinanceRows(bookings).filter((r) => r.dueAmount > 0).length,
    [bookings]
  );
  const franchiseeCount = React.useMemo(
    () => users.filter((u) => u.role === 'franchisee').length,
    [users]
  );

  const sampleStaff = users.find((u) => u.role === activeRole && u.status === 'Active');
  const [email, setEmail] = useState(sampleStaff?.email ?? '');
  const [password, setPassword] = useState(sampleStaff?.passwordHint ?? '');
  const [loginError, setLoginError] = useState('');

  React.useEffect(() => {
    const target = users.find((u) => u.role === activeRole && u.status === 'Active');
    setEmail(target?.email ?? '');
    setPassword(target?.passwordHint ?? '');
    setLoginError('');
  }, [activeRole, users]);

  // Dedicated URL Login Screen for /admin and /developer
  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'developer')) {
    const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      setLoginError('');
      const res = authenticateUser(activeRole, email, password);
      if (!res.ok && res.error) setLoginError(res.error);
    };

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
            {cms.logoUrl ? (
              <img
                src={cms.logoUrl}
                alt={cms.labName}
                className="w-11 h-11 rounded-full object-cover border border-sky-200 shrink-0"
              />
            ) : (
              <div className="p-2.5 bg-slate-100 rounded-xl">
                {isDeveloper ? (
                  <Terminal className="w-5 h-5 text-slate-900" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-teal-700" />
                )}
              </div>
            )}
            <div>
              <p className="text-xs font-medium text-slate-500">
                {cms.labName} · {isDeveloper ? '/developer' : '/admin'}
              </p>
              <h1 className="text-lg font-bold text-slate-900">
                {isDeveloper ? 'Developer Super Admin Login' : 'Lab Admin & Reception Login'}
              </h1>
            </div>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isDeveloper ? 'Developer Email' : 'Lab Staff Email'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={cms.supportEmail || 'researchlabdiagnosticcentre@gmail.com'}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Passcode</label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700 pr-9"
                  required
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-sky-800 hover:bg-sky-900 text-white text-sm font-semibold rounded-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Sign In to {isDeveloper ? 'Developer Console' : 'Admin Panel'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {sampleStaff && (
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-slate-800 truncate">{sampleStaff.name}</p>
                  <p className="font-mono-data text-[11px] text-slate-600 truncate">
                    Mobile: {sampleStaff.phone}
                  </p>
                  <p className="text-[11px] text-slate-600 truncate">
                    Mail: {sampleStaff.email}
                  </p>
                  <p className="font-mono-data text-[10px] text-slate-400 truncate">
                    Passcode: {sampleStaff.passwordHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchRole(activeRole, true)}
                  className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                >
                  Instant Login
                </button>
              </div>
            )}

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => switchRole('consumer')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-sky-900 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Patient Storefront</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: string; label: string; icon: React.ReactNode; badge?: number; devOnly?: boolean }> = [
    { id: 'overview', label: 'Dashboard Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'bookings', label: 'Bookings & Samples', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'prescriptions', label: 'Prescription Requests', icon: <FileUp className="w-4 h-4" /> },
    { id: 'reports', label: 'Report Entry & Upload', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'availability', label: 'Products & Coupons', icon: <Tags className="w-4 h-4" /> },
    {
      id: 'franchisees',
      label: 'Franchisee Control',
      icon: <Building2 className="w-4 h-4" />,
      badge: franchiseeCount > 0 ? franchiseeCount : undefined,
    },
    ...(isDeveloper
      ? [
          { id: 'master-crud', label: 'Master Tests & Packages', icon: <Database className="w-4 h-4" />, devOnly: true },
          { id: 'users', label: 'Users & RBAC Roles', icon: <Users className="w-4 h-4" />, devOnly: true },
          { id: 'cms-payment', label: 'CMS, Pincodes & APIs', icon: <Settings className="w-4 h-4" />, devOnly: true },
          { id: 'analytics', label: 'Analytics & Audit Logs', icon: <BarChart3 className="w-4 h-4" />, devOnly: true },
        ]
      : []),
    {
      id: 'finance',
      label: 'Finance & Due Tracker',
      icon: <IndianRupee className="w-4 h-4" />,
      badge: dueCount > 0 ? dueCount : undefined,
    },
  ];

  const currentTabLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-[calc(100vh-36px)] flex flex-col lg:flex-row bg-slate-50">
      {/* Persistent SaaS Sidebar (256px) */}
      <aside className="no-print w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 flex flex-col justify-between">
        <div>
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
            {cms.logoUrl && (
              <img
                src={cms.logoUrl}
                alt={cms.labName}
                className="w-9 h-9 rounded-full object-cover border border-sky-200 shrink-0"
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-teal-700 uppercase tracking-wide">
                {isDeveloper ? 'Developer Console' : 'Lab Admin Console'}
              </p>
              <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">{cms.labName}</p>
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
                    ? 'bg-sky-800 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono-data text-[11px] font-bold ${
                      activeTab === item.id ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-100 text-xs space-y-2.5">
          <div className="space-y-0.5">
            <p className="font-semibold text-slate-900 truncate">{currentUser.name}</p>
            <p className="font-mono-data text-slate-500 truncate">Mobile: {currentUser.phone}</p>
            <p className="text-slate-500 truncate">Mail: {currentUser.email}</p>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => logoutRole(activeRole)}
              className="inline-flex items-center gap-1.5 text-rose-700 hover:underline font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
            <button
              type="button"
              onClick={() => switchRole('consumer')}
              className="text-slate-500 hover:text-sky-900 font-semibold cursor-pointer"
            >
              Storefront →
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBrochureOpen(true)}
            className="w-full mt-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 rounded-lg font-bold cursor-pointer transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-sky-800" />
            <span>Features Brochure PDF</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="no-print bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            <span>{isDeveloper ? 'Developer (/developer)' : 'Admin (/admin)'}</span>
            <span className="mx-2">/</span>
            <span className="font-bold text-slate-900">{currentTabLabel}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('franchisees')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                activeTab === 'franchisees'
                  ? 'bg-emerald-700 text-white border-emerald-800'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Franchisee Control</span>
              {franchiseeCount > 0 && (
                <span
                  className={`font-mono-data text-[10px] px-1.5 py-0.5 rounded font-bold ${
                    activeTab === 'franchisees'
                      ? 'bg-emerald-800 text-emerald-100'
                      : 'bg-emerald-200/80 text-emerald-900'
                  }`}
                >
                  {franchiseeCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setBrochureOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 rounded-lg font-semibold cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Features PDF</span>
            </button>
            <span className="font-mono-data text-slate-500 hidden md:inline">
              Operator: {currentUser.name}
            </span>
            <button
              type="button"
              onClick={() => logoutRole(activeRole)}
              className="lg:hidden text-rose-700 font-semibold cursor-pointer whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 max-w-6xl">
          {activeTab === 'overview' && <AdminOverviewTab onNavigate={setActiveTab} />}
          {activeTab === 'finance' && <AdminFinanceTab />}
          {activeTab === 'bookings' && <AdminBookingsTab />}
          {activeTab === 'prescriptions' && <AdminPrescriptionsTab />}
          {activeTab === 'reports' && <AdminReportsUploadTab />}
          {activeTab === 'availability' && <AdminCatalogManagerTab />}
          {activeTab === 'franchisees' && <AdminFranchiseesTab />}
          {isDeveloper && activeTab === 'master-crud' && <DeveloperMasterCatalogTab />}
          {isDeveloper && activeTab === 'users' && <DeveloperUsersTab />}
          {isDeveloper && activeTab === 'cms-payment' && <DeveloperCmsAndPaymentTab />}
          {isDeveloper && activeTab === 'analytics' && <DeveloperAnalyticsAndLogsTab />}
        </div>
      </main>
      <FeaturesBrochureModal open={brochureOpen} onClose={() => setBrochureOpen(false)} />
    </div>
  );
};
