import React, { useState } from 'react';
import { Download, Printer, X, FileText, Globe, Phone, Mail, MapPin, User } from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { BROCHURE_SECTIONS, DEVELOPER_CREDIT } from '../../data/brochureFeatures';
import { downloadFeaturesBrochurePdf } from '../../utils/generateFeaturesPdf';

interface FeaturesBrochureModalProps {
  open: boolean;
  onClose: () => void;
}

export const FeaturesBrochureModal: React.FC<FeaturesBrochureModalProps> = ({ open, onClose }) => {
  const { cms, pushToast } = useLabStore();
  const [downloading, setDownloading] = useState(false);

  if (!open) return null;

  const portalUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://researchlabdiagnosticcentre.in';

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadFeaturesBrochurePdf(cms, portalUrl);
      pushToast({
        type: 'success',
        title: 'Features PDF Downloaded',
        description: 'Customer, Admin & Developer panel brochure saved.',
      });
    } catch {
      pushToast({
        type: 'error',
        title: 'Could not generate PDF',
        description: 'Please use Print / Save PDF as an alternative.',
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Top Controls Bar */}
        <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-bold">Website Feature Brochure (Customer, Admin & Developer)</h2>
              <p className="text-[11px] text-slate-300">Ready to download & share as PDF</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 disabled:opacity-60 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close brochure"
              className="p-2 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Brochure Sheet */}
        <div className="overflow-y-auto p-4 sm:p-7 bg-slate-100 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Heading with Website Details */}
            <div className="bg-gradient-to-r from-sky-950 via-sky-900 to-teal-900 text-white p-6 border-b-4 border-teal-500">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {cms.logoUrl && (
                  <img
                    src={cms.logoUrl}
                    alt={cms.labName}
                    className="w-20 h-20 rounded-2xl object-cover bg-white p-1 border-2 border-amber-300 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Complete Website & Platform Feature Guide
                  </p>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5">
                    {cms.labName}
                  </h1>
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-sky-100">
                    {cms.contactPerson && (
                      <p className="inline-flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Owner: <strong className="text-white">{cms.contactPerson}</strong></span>
                      </p>
                    )}
                    <p className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                      <span>Mobile: <strong className="font-mono-data text-white">{cms.helplinePhone}</strong></span>
                    </p>
                    <p className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>{cms.labAddress}</span>
                    </p>
                    <p className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                      <span className="truncate">Mail: <strong className="text-white">{cms.supportEmail}</strong></span>
                    </p>
                    <p className="inline-flex items-center gap-1.5 sm:col-span-2 mt-0.5 text-teal-200">
                      <Globe className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                      <span className="font-mono-data truncate">Website: {portalUrl}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sections Body */}
            <div className="p-6 space-y-7">
              {BROCHURE_SECTIONS.map((section) => (
                <section key={section.id} className="space-y-3.5">
                  <div
                    className="rounded-xl px-4 py-3 text-white"
                    style={{ backgroundColor: section.accentHex }}
                  >
                    <p className="text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                      {section.badge}
                    </p>
                    <h2 className="text-base sm:text-lg font-extrabold leading-snug">{section.title}</h2>
                    <p className="text-xs text-white/85 mt-0.5">{section.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {section.subsections.map((sub) => (
                      <div
                        key={sub.title}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/70"
                      >
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 mb-2">
                          {sub.title}
                        </h3>
                        <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                          {sub.items.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                                style={{ backgroundColor: section.accentHex }}
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Footer with Developer Details */}
            <div className="bg-slate-900 text-slate-200 px-6 py-5 border-t-2 border-teal-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {DEVELOPER_CREDIT.label}
                </p>
                <p className="text-sm font-extrabold text-white">{DEVELOPER_CREDIT.name}</p>
                <p className="text-teal-300 font-medium">{DEVELOPER_CREDIT.website}</p>
                <p className="font-mono-data text-slate-300">{DEVELOPER_CREDIT.phone}</p>
              </div>
              <div className="sm:text-right text-slate-300 space-y-0.5">
                <p className="font-bold text-white">{cms.labName}</p>
                <p>Mobile: {cms.helplinePhone}</p>
                <p>Mail: {cms.supportEmail}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
