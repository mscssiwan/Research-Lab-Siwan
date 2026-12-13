import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Printer, Copy, MapPin, Phone, Mail, User, QrCode } from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { QrCodeSvg } from './QrCodeSvg';

interface LabAccessQrModalProps {
  open: boolean;
  onClose: () => void;
}

export const LabAccessQrModal: React.FC<LabAccessQrModalProps> = ({ open, onClose }) => {
  const { cms, pushToast } = useLabStore();
  const portalUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://researchlabdiagnosticcentre.in';

  const handleCopyUrl = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(portalUrl);
        pushToast({ type: 'success', title: 'Portal link copied', description: portalUrl });
      }
    } catch {
      pushToast({ type: 'info', title: 'Portal URL', description: portalUrl });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="print-only-container bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl my-auto"
          >
            {/* Non-print top bar */}
            <div className="no-print px-5 py-3.5 bg-gradient-to-r from-[#073763] to-[#0D9488] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold">
                <QrCode className="w-4 h-4 text-amber-300" />
                <span>User Portal Access QR</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
                aria-label="Close QR modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Lab Standee Body */}
            <div className="p-6 text-center space-y-5 bg-white">
              <div className="flex flex-col items-center gap-3">
                {cms.logoUrl && (
                  <img
                    src={cms.logoUrl}
                    alt={cms.labName}
                    className="w-20 h-20 rounded-full object-cover border-2 border-sky-900 shadow-sm"
                  />
                )}
                <div>
                  <h2 className="text-lg font-extrabold text-sky-950 tracking-tight leading-snug">
                    {cms.labName}
                  </h2>
                  <p className="text-[11px] font-semibold text-teal-700 mt-0.5">
                    Scan QR for Instant Test Booking & Digital Reports
                  </p>
                </div>
              </div>

              <div className="bg-gradient-to-br from-sky-50 to-teal-50 border border-sky-200 rounded-2xl p-5 flex flex-col items-center gap-2.5">
                <QrCodeSvg value={portalUrl} size={184} />
                <p className="text-[11px] font-mono-data text-sky-900 font-semibold break-all px-2">
                  {portalUrl}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2 text-slate-700">
                {cms.contactPerson && (
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-sky-800 shrink-0" />
                    <span>
                      Owner: <strong className="text-slate-900">{cms.contactPerson}</strong>
                    </span>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                  <span>{cms.labAddress}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-sky-800 shrink-0" />
                  <span>
                    Mobile: <strong className="font-mono-data text-slate-900">{cms.helplinePhone}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  <span className="break-all">
                    Mail: <strong className="text-slate-900">{cms.supportEmail}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Footer buttons */}
            <div className="no-print px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3 text-xs">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-white border border-slate-300 hover:border-sky-600 text-slate-800 font-semibold rounded-xl cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-gradient-to-r from-sky-800 to-teal-700 hover:from-sky-900 hover:to-teal-800 text-white font-bold rounded-xl cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print QR Standee</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
