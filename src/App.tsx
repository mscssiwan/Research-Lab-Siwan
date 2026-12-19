/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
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
import { FranchiseePanelView } from './components/franchisee/FranchiseePanelView';
import { LabAccessQrModal } from './components/shared/LabAccessQrModal';
import { FeaturesBrochureModal } from './components/shared/FeaturesBrochureModal';
import { QrCodeSvg } from './components/shared/QrCodeSvg';

const AppShell: React.FC = () => {
  const { activeRole, consumerTab, setConsumerTab, switchRole, cms } = useLabStore();
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [brochureModalOpen, setBrochureModalOpen] = useState(false);

  const viewKey = activeRole === 'consumer' ? `consumer-${consumerTab}` : `staff-${activeRole}`;
  const portalUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://researchlabdiagnosticcentre.in';

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f8fc] text-slate-900">
      <TopNavBar
        onOpenPrescriptionModal={() => setRxModalOpen(true)}
        onOpenQrModal={() => setQrModalOpen(true)}
      />

      <div className="flex-1">
        <motion.div
          key={viewKey}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeRole === 'consumer' ? (
            <>
              {consumerTab === 'catalog' && (
                <ConsumerCatalogView
                  onOpenPrescriptionModal={() => setRxModalOpen(true)}
                  onJumpToTools={() => setConsumerTab('tools')}
                  onOpenQrModal={() => setQrModalOpen(true)}
                />
              )}
              {consumerTab === 'bookings' && <MyBookingsView />}
              {consumerTab === 'vault' && <HealthVaultView />}
              {consumerTab === 'tools' && (
                <HealthToolsView onOpenPrescriptionModal={() => setRxModalOpen(true)} />
              )}
            </>
          ) : activeRole === 'franchisee' ? (
            <FranchiseePanelView />
          ) : (
            <StaffWorkspaceShell />
          )}
        </motion.div>
      </div>

      {activeRole === 'consumer' && (
        <footer className="no-print bg-gradient-to-r from-slate-900 via-sky-950 to-teal-950 text-slate-300 border-t border-sky-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-xs">
            <div className="flex items-start gap-4">
              {cms.logoUrl && (
                <img
                  src={cms.logoUrl}
                  alt={cms.labName}
                  className="w-14 h-14 rounded-full object-cover border-2 border-amber-300/70 shrink-0"
                />
              )}
              <div>
                <p className="text-base font-extrabold text-white tracking-tight">{cms.labName}</p>
                {cms.contactPerson && (
                  <p className="mt-1 text-amber-300 font-semibold">Owner: {cms.contactPerson}</p>
                )}
                <p className="mt-1 text-sky-100/85">{cms.labAddress}</p>
                <div className="mt-1.5 font-mono-data text-teal-300 space-y-0.5">
                  <p>Mobile: {cms.helplinePhone}</p>
                  <p>Mail: {cms.supportEmail}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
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
                <button type="button" onClick={() => setBrochureModalOpen(true)} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap text-teal-300">
                  Features Brochure (PDF)
                </button>
                <button type="button" onClick={() => switchRole('franchisee', false)} className="hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap text-emerald-300">
                  Franchisee Login
                </button>
              </div>

              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl p-2.5 flex items-center gap-3 text-left cursor-pointer transition-colors"
              >
                <QrCodeSvg value={portalUrl} size={58} />
                <div>
                  <p className="font-bold text-white">User Access QR</p>
                  <p className="text-[11px] text-sky-200 mt-0.5">Scan or Print Standee →</p>
                </div>
              </button>
            </div>
          </div>
        </footer>
      )}

      <CartCheckoutDrawer />
      <PrescriptionUploadModal open={rxModalOpen} onClose={() => setRxModalOpen(false)} />
      <LabAccessQrModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />
      <FeaturesBrochureModal open={brochureModalOpen} onClose={() => setBrochureModalOpen(false)} />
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
