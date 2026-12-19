import React from 'react';
import { motion } from 'motion/react';
import { ShoppingBag, UserCheck, ShieldCheck, Terminal, LogIn, Activity, QrCode, Building2 } from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import type { UserRole } from '../../types/lab';

interface TopNavBarProps {
  onOpenPrescriptionModal: () => void;
  onOpenQrModal: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({ onOpenPrescriptionModal, onOpenQrModal }) => {
  const {
    activeRole,
    switchRole,
    loggedInUserByRole,
    setLoginModalRole,
    consumerTab,
    setConsumerTab,
    cart,
    setIsCartOpen,
    cms,
  } = useLabStore();

  const activeUser = loggedInUserByRole[activeRole];

  const dummyButtons: Array<{ role: UserRole; label: string; activeClass: string; icon: React.ReactNode; bypassAuth?: boolean }> = [
    {
      role: 'consumer',
      label: 'Consumer',
      activeClass: 'bg-sky-500 text-white shadow-xs',
      icon: <UserCheck className="w-3.5 h-3.5" />,
      bypassAuth: true,
    },
    {
      role: 'franchisee',
      label: 'Franchisee',
      activeClass: 'bg-emerald-500 text-white shadow-xs',
      icon: <Building2 className="w-3.5 h-3.5" />,
      bypassAuth: false,
    },
    {
      role: 'admin',
      label: 'Admin',
      activeClass: 'bg-teal-500 text-white shadow-xs',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
      bypassAuth: true,
    },
    {
      role: 'developer',
      label: 'Developer',
      activeClass: 'bg-amber-400 text-slate-950 font-semibold shadow-xs',
      icon: <Terminal className="w-3.5 h-3.5" />,
      bypassAuth: true,
    },
  ];

  const navItems: Array<{ id: 'catalog' | 'bookings' | 'vault' | 'tools'; label: string }> = [
    { id: 'catalog', label: 'Tests & Packages' },
    { id: 'bookings', label: 'My Reports' },
    { id: 'vault', label: 'Health Vault' },
    { id: 'tools', label: 'Health Tools' },
  ];

  return (
    <div className="no-print sticky top-0 z-40 bg-white border-b border-sky-100 shadow-xs">
      {/* Slim Dummy Testing Bar for instant 1-click Consumer / Admin / Developer testing */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-teal-950 text-slate-200 px-4 sm:px-6 h-9 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="hidden sm:inline text-sky-200/80 font-medium whitespace-nowrap">Quick Test:</span>
          <div className="flex items-center gap-1">
            {dummyButtons.map((btn) => {
              const isSelected = activeRole === btn.role;
              return (
                <button
                  key={btn.role}
                  type="button"
                  onClick={() => switchRole(btn.role, btn.bypassAuth ?? true)}
                  className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? btn.activeClass
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden md:inline text-sky-100/80 truncate max-w-[200px]">
            {activeUser ? activeUser.name : 'Not Signed In'}
          </span>
          {activeRole === 'consumer' && (
            <button
              type="button"
              onClick={() => setLoginModalRole('consumer')}
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{activeUser ? 'Switch Patient' : 'Sign In'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Zone Consumer Header */}
      {activeRole === 'consumer' && (
        <>
          <header className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setConsumerTab('catalog')}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer text-left group min-w-0"
            >
              {cms.logoUrl ? (
                <img
                  src={cms.logoUrl}
                  alt={cms.labName}
                  className="w-10 h-10 rounded-full object-cover border border-sky-200 shadow-xs shrink-0"
                />
              ) : (
                <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-600 to-teal-500 text-white inline-flex items-center justify-center shadow-xs shrink-0">
                  <Activity className="w-4 h-4" />
                </span>
              )}
              <span className="text-sm sm:text-base lg:text-lg font-extrabold tracking-tight bg-gradient-to-r from-sky-950 via-sky-800 to-teal-700 bg-clip-text text-transparent truncate max-w-[210px] sm:max-w-[320px] lg:max-w-none">
                {cms.labName}
              </span>
            </motion.button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              {navItems.map((item) => {
                const isActive = consumerTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setConsumerTab(item.id)}
                    className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-sky-900 font-semibold' : 'hover:text-sky-800'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="consumer-nav-underline"
                        transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-sky-600 to-teal-500"
                      />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={onOpenPrescriptionModal}
                className="py-2 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Upload Rx
              </button>
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenQrModal}
                title="Scan / Print User Access QR"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-sky-800" />
                <span className="hidden sm:inline">User QR</span>
              </button>
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 rounded-xl shadow-xs transition-shadow whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Cart ({cart.length})</span>
              </motion.button>
            </div>
          </header>

          {/* Mobile Secondary Navigation */}
          <div className="md:hidden border-t border-sky-100 px-3 py-1.5 flex items-center justify-around text-xs font-medium text-slate-600 bg-sky-50/60">
            <button
              type="button"
              onClick={() => setConsumerTab('catalog')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                consumerTab === 'catalog' ? 'text-white font-semibold bg-sky-700 shadow-xs' : ''
              }`}
            >
              Tests
            </button>
            <button
              type="button"
              onClick={() => setConsumerTab('bookings')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                consumerTab === 'bookings' ? 'text-white font-semibold bg-sky-700 shadow-xs' : ''
              }`}
            >
              Reports
            </button>
            <button
              type="button"
              onClick={() => setConsumerTab('vault')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                consumerTab === 'vault' ? 'text-white font-semibold bg-sky-700 shadow-xs' : ''
              }`}
            >
              Vault
            </button>
            <button
              type="button"
              onClick={() => setConsumerTab('tools')}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                consumerTab === 'tools' ? 'text-white font-semibold bg-sky-700 shadow-xs' : ''
              }`}
            >
              Tools
            </button>
            <button
              type="button"
              onClick={onOpenPrescriptionModal}
              className="px-2.5 py-1 rounded-md whitespace-nowrap text-teal-800 font-semibold"
            >
              Upload Rx
            </button>
          </div>
        </>
      )}
    </div>
  );
};
