/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { LabProvider, useLabStore } from './store/labStore';
import { TopNavBar } from './components/shared/TopNavBar';
import { ToastHost } from './components/shared/ToastHost';
import { PanelLoginModal } from './components/auth/PanelLoginModal';
import { ConsumerCatalogView } from './components/consumer/ConsumerCatalogView';
import { MyBookingsView } from './components/consumer/MyBookingsView';
import { HealthVaultView } from './components/consumer/HealthVaultView';
import { HealthToolsView } from './components/consumer/HealthToolsView';
import { CartCheckoutDrawer } from './components/consumer/CartCheckoutDrawer';
import { PrescriptionUploadModal } from './components/consumer/PrescriptionUploadModal';
import { StaffWorkspaceShell } from './components/workspace/StaffWorkspaceShell';

const AppShell: React.FC = () => {
  const { activeRole, consumerTab, setConsumerTab, cms } = useLabStore();
  const [rxModalOpen, setRxModalOpen] = useState(false);

  const viewKey = activeRole === 'consumer' ? `consumer-${consumerTab}` : `staff-${activeRole}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f8fc] text-slate-900">
      <TopNavBar onOpenPrescriptionModal={() => setRxModalOpen(true)} />

      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeRole === 'consumer' ? (
              <>
                {consumerTab === 'catalog' && (
                  <ConsumerCatalogView
                    onOpenPrescriptionModal={() => setRxModalOpen(true)}
                    onJumpToTools={() => setConsumerTab('tools')}
                  />
                )}
                {consumerTab === 'bookings' && <MyBookingsView />}
                {consumerTab === 'vault' && <HealthVaultView />}
                {consumerTab === 'tools' && (
                  <HealthToolsView onOpenPrescriptionModal={() => setRxModalOpen(true)} />
                )}
              </>
            ) : (
              <StaffWorkspaceShell />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {activeRole === 'consumer' && (
        <footer className="no-print bg-gradient-to-r from-slate-900 via-sky-950 to-teal-950 text-slate-300 border-t border-sky-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-9 flex flex-col md:flex-row md:items-center justify-between gap-6 text-xs">
            <div>
              <p className="text-base font-extrabold text-white tracking-tight">{cms.labName}</p>
              <p className="mt-1 text-sky-100/80">{cms.labAddress}</p>
              <p className="mt-1 font-mono-data text-teal-300">
                {cms.contactPerson ? `${cms.contactPerson} · ` : ''}Mobile: {cms.helplinePhone} · {cms.supportEmail}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 font-semibold text-sky-100">
              <button type="button" onClick={() => setConsumerTab('catalog')} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap">
                Tests & Packages
              </button>
              <button type="button" onClick={() => setConsumerTab('bookings')} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap">
                My Reports
              </button>
              <button type="button" onClick={() => setConsumerTab('vault')} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap">
                Family Health Vault
              </button>
              <button type="button" onClick={() => setConsumerTab('tools')} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap">
                BMI & Health Tools
              </button>
              <button type="button" onClick={() => setRxModalOpen(true)} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap">
                Upload Prescription
              </button>
            </div>
          </div>
        </footer>
      )}

      <CartCheckoutDrawer />
      <PrescriptionUploadModal open={rxModalOpen} onClose={() => setRxModalOpen(false)} />
      <PanelLoginModal />
      <ToastHost />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LabProvider>
        <AppShell />
      </LabProvider>
    </MotionConfig>
  );
}
