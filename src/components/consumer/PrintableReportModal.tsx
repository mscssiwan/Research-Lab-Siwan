import React, { useState } from 'react';
import {
  Printer,
  X,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Bot,
  Video,
  Sparkles,
  CalendarClock,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { QrCodeSvg } from '../shared/QrCodeSvg';
import type { Booking } from '../../types/lab';

interface PrintableReportModalProps {
  booking: Booking | null;
  onClose: () => void;
}

export const PrintableReportModal: React.FC<PrintableReportModalProps> = ({ booking, onClose }) => {
  const { cms, bookings, bookReportVideoConsult, pushToast } = useLabStore();

  // Always read latest version of booking from store so video consult updates show immediately
  const liveBooking = booking ? bookings.find((b) => b.id === booking.id) ?? booking : null;

  const [activeModalTab, setActiveModalTab] = useState<'report' | 'ai-explain' | 'action-plan'>('report');
  const [aiLanguage, setAiLanguage] = useState<'English' | 'Hinglish'>('English');
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [consultSlot, setConsultSlot] = useState('Tomorrow 11:00 AM (15-Min Video)');

  if (!liveBooking || !liveBooking.report) return null;

  const { report, patient } = liveBooking;

  const handleExplainReport = async (lang: 'English' | 'Hinglish') => {
    setAiLanguage(lang);
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/explain-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patient.name,
          age: patient.age,
          gender: patient.gender,
          language: lang,
          results: report.results,
        }),
      });
      const data = (await res.json()) as { explanation?: string; error?: string };
      if (!res.ok || !data.explanation) {
        throw new Error(data.error ?? 'Could not explain report.');
      }
      setAiExplanation(data.explanation);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to generate explanation.';
      setAiError(msg);
      pushToast({ type: 'error', title: 'Report Interpreter error', description: msg });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
      <div className="print-only-container bg-white border border-slate-200 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Non-printing toolbar */}
        <div className="no-print px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveModalTab('report')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                activeModalTab === 'report' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Lab Report</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveModalTab('ai-explain');
                if (!aiExplanation && !aiLoading) handleExplainReport(aiLanguage);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                activeModalTab === 'ai-explain' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Plain-Language Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModalTab('action-plan')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                activeModalTab === 'action-plan' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Action Plan & Video Review</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveModalTab('report');
                window.setTimeout(() => window.print(), 80);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report preview"
              className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab 1: Printable A4 Document */}
        {activeModalTab === 'report' && (
          <div className="p-6 sm:p-8 space-y-6 text-slate-900 bg-white max-h-[82vh] overflow-y-auto print:max-h-none print:overflow-visible">
            {/* Lab Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-sky-900">
              <div className="flex items-start gap-3.5">
                {cms.logoUrl && (
                  <img
                    src={cms.logoUrl}
                    alt={cms.labName}
                    className="w-14 h-14 rounded-full object-cover border border-sky-900 shrink-0"
                  />
                )}
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-sky-900">{cms.labName}</h1>
                  <p className="text-xs font-semibold text-teal-700 mt-0.5">{cms.tagline}</p>
                  <p className="text-xs text-slate-600 mt-1">{cms.labAddress}</p>
                  {cms.contactPerson && (
                    <p className="text-xs font-semibold text-slate-700 mt-0.5">Owner: {cms.contactPerson}</p>
                  )}
                  <div className="text-xs text-slate-600 font-mono-data mt-0.5 space-y-0.5">
                    <p>Mobile: {cms.helplinePhone}</p>
                    <p>Mail: {cms.supportEmail}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right text-xs">
                  <p className="font-semibold text-slate-800">Verified Report</p>
                  <p className="font-mono-data text-slate-600">{report.reportNumber}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Scan QR to authenticate</p>
                </div>
                <QrCodeSvg
                  value={`VERIFY|${liveBooking.id}|${report.reportNumber}|${patient.name}`}
                  size={76}
                />
              </div>
            </div>

            {/* Patient Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
              <div>
                <span className="text-slate-500 block">Patient Name</span>
                <strong className="text-sm text-slate-900">{patient.name}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Age / Gender</span>
                <strong className="font-mono-data text-slate-900">
                  {patient.age} Years / {patient.gender}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Booking / Lab ID</span>
                <strong className="font-mono-data text-slate-900">{liveBooking.id}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Referring Doctor</span>
                <strong className="text-slate-900">{patient.referringDoctor ?? 'Self / Direct'}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Sample Barcode</span>
                <strong className="font-mono-data text-slate-900">
                  {liveBooking.custodyTelemetry?.vacutainerBarcode ?? liveBooking.id}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Report Released</span>
                <strong className="font-mono-data text-slate-900">
                  {new Date(report.generatedAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Collection Mode</span>
                <strong className="text-slate-900">{liveBooking.collectionMode}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Cold-Chain Status</span>
                <strong className="text-teal-700">
                  {liveBooking.custodyTelemetry?.coldChainStatus ?? 'Verified'}
                </strong>
              </div>
            </div>

            {report.pdfAttachmentName && (
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex items-center justify-between text-xs">
                <span className="font-medium text-sky-900">
                  Attached Lab PDF Document: <strong className="font-mono-data">{report.pdfAttachmentName}</strong>
                </span>
                {report.pdfDataUrl && (
                  <a
                    href={report.pdfDataUrl}
                    download={report.pdfAttachmentName}
                    className="no-print font-semibold text-sky-800 hover:underline"
                  >
                    Download PDF
                  </a>
                )}
              </div>
            )}

            {/* Results Table with Standard + Optimal Peak-Health Ranges */}
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">
                Department of Clinical Pathology & Biochemistry (Standard + Optimal Longevity Ranges)
              </h2>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-sky-900 text-white">
                      <th className="py-2.5 px-3.5 font-semibold">Test / Parameter Name</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Observed</th>
                      <th className="py-2.5 px-3.5 font-semibold">Status</th>
                      <th className="py-2.5 px-3.5 font-semibold">Unit</th>
                      <th className="py-2.5 px-3.5 font-semibold">Std. Lab Range</th>
                      <th className="py-2.5 px-3.5 font-semibold">Optimal Range</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.results.map((row) => {
                      const isAbnormal = row.flag === 'High' || row.flag === 'Low';
                      return (
                        <tr key={row.parameterId} className={isAbnormal ? 'bg-rose-50/60' : 'bg-white'}>
                          <td className="py-2.5 px-3.5">
                            <p className="font-semibold text-slate-900">{row.parameterName}</p>
                            <p className="text-[11px] text-slate-500">
                              {row.testName}
                              {row.method ? ` · ${row.method}` : ''}
                            </p>
                          </td>
                          <td
                            className={`py-2.5 px-3.5 text-right font-mono-data text-sm font-bold ${
                              isAbnormal ? 'text-rose-700' : 'text-slate-900'
                            }`}
                          >
                            {row.value}
                          </td>
                          <td className="py-2.5 px-3.5">
                            {isAbnormal ? (
                              <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>{row.flag.toUpperCase()}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Normal</span>
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono-data text-slate-700">{row.unit}</td>
                          <td className="py-2.5 px-3.5 font-mono-data text-slate-700">{row.refIntervalLabel}</td>
                          <td className="py-2.5 px-3.5 font-mono-data font-semibold text-teal-800">
                            {row.optimalLabel ?? row.refIntervalLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {report.clinicalNotes && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <p className="font-bold text-slate-900 mb-1">Pathologist Clinical Interpretation & Notes</p>
                <p className="text-slate-700 leading-relaxed">{report.clinicalNotes}</p>
              </div>
            )}

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs">
              <div className="text-slate-500 max-w-md leading-relaxed">
                <p className="font-semibold text-slate-700">End of Report</p>
                <p className="mt-0.5">
                  Results relate only to the sample tested. Laboratory findings should be correlated clinically by your physician.
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="inline-block border-b border-slate-400 pb-1 px-4 mb-1 italic font-semibold text-sky-900 text-sm">
                  Dr. Priya Sharma
                </div>
                <p className="font-bold text-slate-900">{report.verifiedBy}</p>
                <p className="text-slate-500">{report.verifiedTitle}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: AI Report Interpreter & Questions for Your Doctor */}
        {activeModalTab === 'ai-explain' && (
          <div className="no-print p-6 sm:p-8 space-y-5 max-h-[82vh] overflow-y-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-sky-800" />
                  <span>AI Plain-Language Report Interpreter</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Translates complex lab markers for {patient.name} into simple language + 3 doctor visit questions.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                {(['English', 'Hinglish'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => handleExplainReport(lang)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      aiLanguage === lang ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            {aiLoading && (
              <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-600">
                Analyzing {report.results.length} laboratory parameters in {aiLanguage}...
              </div>
            )}

            {aiError && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                {aiError}
              </div>
            )}

            {!aiLoading && aiExplanation && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {aiExplanation}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Clinician Action Plan & 15-Min Video Review */}
        {activeModalTab === 'action-plan' && (
          <div className="no-print p-6 sm:p-8 space-y-6 max-h-[82vh] overflow-y-auto">
            <div className="pb-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-teal-700">Medically Guided Follow-Up</p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  {report.actionPlan?.summaryHeadline ?? 'Personalized Report Action Plan'}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-data font-semibold text-sky-900">
                <CalendarClock className="w-4 h-4" />
                Retest in {report.actionPlan?.retestInDays ?? 90} Days
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900">Nutrition & Dietary Focus</h3>
                <ul className="space-y-2 text-slate-700 leading-relaxed">
                  {(report.actionPlan?.dietFocus ?? ['Balanced whole-food Indian meals with adequate hydration.']).map(
                    (tip) => (
                      <li key={tip} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900">Daily Lifestyle Protocol</h3>
                <ul className="space-y-2 text-slate-700 leading-relaxed">
                  {(report.actionPlan?.lifestyleSteps ?? ['30 minutes daily movement and consistent sleep schedule.']).map(
                    (step) => (
                      <li key={step} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-sky-800 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </div>

            {/* 1-Click 15-Min Pathologist / GP Video Review */}
            <div className="border border-sky-200 bg-sky-50/70 rounded-2xl p-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Video className="w-4 h-4 text-sky-800" />
                    <span>15-Min Pathologist / GP Report Review Call</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Discuss your abnormal markers and optimal ranges directly with a {cms.labName} physician.
                  </p>
                </div>

                {report.actionPlan?.videoConsultBooked ? (
                  <div className="px-4 py-2.5 bg-teal-700 text-white rounded-xl text-xs">
                    <p className="font-bold">Video Review Confirmed</p>
                    <p className="font-mono-data mt-0.5">
                      {report.actionPlan.videoConsultBooked.doctorName} · {report.actionPlan.videoConsultBooked.slot}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={consultSlot}
                      onChange={(e) => setConsultSlot(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                    >
                      <option>Today 06:00 PM (15-Min Video)</option>
                      <option>Tomorrow 11:00 AM (15-Min Video)</option>
                      <option>Tomorrow 05:30 PM (15-Min Video)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        bookReportVideoConsult(liveBooking.id, 'Dr. Priya Sharma (MD Pathology)', consultSlot)
                      }
                      className="px-4 py-2 bg-sky-800 hover:bg-sky-900 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Book Video Review
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
