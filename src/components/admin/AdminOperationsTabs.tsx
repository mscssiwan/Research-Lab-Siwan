import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  FileCheck2,
  IndianRupee,
  Search,
  Lock,
  Plus,
  CheckCircle2,
  FileText,
  Upload,
  X,
  AlertTriangle,
  MessageCircle,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { PrintableReportModal } from '../consumer/PrintableReportModal';
import { buildFinanceRows } from './AdminFinanceTab';
import type {
  Booking,
  BookingStatus,
  Coupon,
  LabReport,
  ParameterResultValue,
  PrescriptionRequest,
  TestParameter,
} from '../../types/lab';

const ALL_STATUSES: BookingStatus[] = [
  'Booked',
  'Phlebotomist Assigned',
  'Sample Collected',
  'Testing in Lab',
  'Report Ready',
];

export const AdminOverviewTab: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { bookings, prescriptions, sendWhatsappReminders } = useLabStore();

  const metrics = useMemo(() => {
    const pendingCollections = bookings.filter(
      (b) => b.status === 'Booked' || b.status === 'Phlebotomist Assigned'
    ).length;
    const reportsPending = bookings.filter((b) => b.status !== 'Report Ready').length;
    const financeRows = buildFinanceRows(bookings);
    const totalReceived = financeRows.reduce((s, r) => s + r.paidAmount, 0);
    const totalDue = financeRows.reduce((s, r) => s + r.dueAmount, 0);
    const dueRows = financeRows.filter((r) => r.dueAmount > 0);
    const overdueRows = financeRows.filter((r) => r.isOverdue);
    const pendingRx = prescriptions.filter((r) => r.status === 'Pending Review').length;
    return {
      totalBookings: bookings.length,
      pendingCollections,
      reportsPending,
      totalReceived,
      totalDue,
      dueRows,
      overdueRows,
      pendingRx,
    };
  }, [bookings, prescriptions]);

  return (
    <div className="space-y-6">
      {/* Delayed & Due Payment Reminder Alert */}
      {metrics.dueRows.length > 0 && (
        <div className="bg-gradient-to-r from-amber-50 via-rose-50/60 to-emerald-50 border border-amber-300 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-slate-900">
                Payment Reminder Alert · ₹{metrics.totalDue.toLocaleString('en-IN')} Due ({metrics.dueRows.length} Patient
                {metrics.dueRows.length > 1 ? 's' : ''}, {metrics.overdueRows.length} Delayed)
              </p>
              <p className="text-slate-700 mt-0.5">
                {metrics.overdueRows.length > 0
                  ? `Delayed: ${metrics.overdueRows
                      .map((r) => `${r.booking.patient.name} (₹${r.dueAmount} · ${r.delayDays}d late)`)
                      .join(', ')}`
                  : 'All due accounts are scheduled for collection today.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => sendWhatsappReminders(metrics.dueRows.map((r) => r.booking.id))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>1-Click WhatsApp All Due</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="px-3.5 py-2 bg-white border border-slate-300 hover:border-sky-600 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              Open Finance Tracker →
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Active Bookings</span>
            <CalendarCheck className="w-4 h-4 text-sky-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-2">
            {metrics.totalBookings}
          </p>
          <p className="text-xs text-slate-500 mt-1">{metrics.pendingRx} pending prescription(s)</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Sample Pickups</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-2">
            {metrics.pendingCollections}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="text-xs font-semibold text-sky-800 hover:underline mt-1 cursor-pointer"
          >
            Assign Phlebotomist →
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Reports Pending Release</span>
            <FileCheck2 className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-2">
            {metrics.reportsPending}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-xs font-semibold text-sky-800 hover:underline mt-1 cursor-pointer"
          >
            Enter Test Values →
          </button>
        </div>

        <div className="bg-white border border-emerald-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Received vs Pending Due</span>
            <IndianRupee className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-emerald-800 mt-2">
            ₹{metrics.totalReceived.toLocaleString('en-IN')}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="text-xs font-semibold text-amber-700 hover:underline mt-1 cursor-pointer"
          >
            Due: ₹{metrics.totalDue.toLocaleString('en-IN')} · View Tracker →
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Sample Queue</h2>
          <button
            type="button"
            onClick={() => onNavigate('bookings')}
            className="text-xs font-semibold text-sky-800 hover:underline cursor-pointer"
          >
            Manage All
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-4 font-semibold">Booking ID</th>
                <th className="py-2.5 px-4 font-semibold">Patient</th>
                <th className="py-2.5 px-4 font-semibold">Tests / Package</th>
                <th className="py-2.5 px-4 font-semibold">Phlebotomist</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.slice(0, 6).map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono-data font-semibold text-sky-900">{b.id}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{b.patient.name}</td>
                  <td className="py-2.5 px-4 text-slate-600 max-w-xs truncate">
                    {b.items.map((i) => i.name).join(', ')}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{b.phlebotomistName ?? 'Unassigned'}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">{b.status}</td>
                  <td className="py-2.5 px-4 font-mono-data font-bold text-right">₹{b.totalAmount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminBookingsTab: React.FC = () => {
  const { bookings, phlebotomists, updateBookingStatus } = useLabStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [previewBooking, setPreviewBooking] = useState<Booking | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.patient.name.toLowerCase().includes(q) ||
        b.patient.phone.toLowerCase().includes(q) ||
        b.pincode.includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by Booking ID, Patient, Pincode..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['All', ...ALL_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-sky-800 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-3 px-4 font-semibold">Booking ID & Slot</th>
                <th className="py-3 px-4 font-semibold">Patient & Location</th>
                <th className="py-3 px-4 font-semibold">Ordered Tests</th>
                <th className="py-3 px-4 font-semibold">Assign Phlebotomist</th>
                <th className="py-3 px-4 font-semibold">Workflow Status</th>
                <th className="py-3 px-4 font-semibold text-right">Amount / Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 align-top">
                    <p className="font-mono-data font-bold text-sky-900">{b.id}</p>
                    <p className="text-slate-500 mt-0.5 font-mono-data">{b.collectionDate}</p>
                    <p className="text-[11px] text-slate-500">{b.collectionSlot}</p>
                    {(b.microKit?.kitBarcode || b.custodyTelemetry?.vacutainerBarcode) && (
                      <p className="text-[11px] font-mono-data text-teal-700 mt-0.5">
                        {b.microKit?.kitBarcode ?? b.custodyTelemetry?.vacutainerBarcode}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 align-top">
                    <p className="font-semibold text-slate-900">
                      {b.patient.name} ({b.patient.age}Y/{b.patient.gender})
                    </p>
                    <p className="font-mono-data text-slate-600 mt-0.5">{b.patient.phone}</p>
                    <p className="text-[11px] text-slate-500 max-w-[210px] truncate">
                      {b.collectionMode} · {b.pincode}
                    </p>
                  </td>
                  <td className="py-3 px-4 align-top max-w-[200px]">
                    <p className="font-medium text-slate-800">{b.items.map((i) => i.name).join(', ')}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {b.paymentMethod} · {b.paymentStatus}
                    </p>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <select
                      value={b.phlebotomistId ?? ''}
                      onChange={(e) => {
                        const pid = e.target.value;
                        const nextStatus: BookingStatus =
                          b.status === 'Booked' && pid ? 'Phlebotomist Assigned' : b.status;
                        updateBookingStatus(b.id, nextStatus, pid || undefined);
                      }}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs max-w-[175px]"
                    >
                      <option value="">-- Select Staff --</option>
                      {phlebotomists.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 align-top">
                    <select
                      value={b.status}
                      onChange={(e) => updateBookingStatus(b.id, e.target.value as BookingStatus)}
                      className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs font-semibold text-slate-900"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 align-top text-right">
                    <p className="font-mono-data font-bold text-slate-900">₹{b.totalAmount}</p>
                    {b.report && (
                      <button
                        type="button"
                        onClick={() => setPreviewBooking(b)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
                      >
                        <FileText className="w-3 h-3" /> View Report
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <PrintableReportModal booking={previewBooking} onClose={() => setPreviewBooking(null)} />
    </div>
  );
};

export const AdminPrescriptionsTab: React.FC = () => {
  const { prescriptions, tests, createBooking, markPrescriptionConverted, pushToast } = useLabStore();
  const [convertingRx, setConvertingRx] = useState<PrescriptionRequest | null>(null);
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>(['test-cbc']);
  const [collectionDate, setCollectionDate] = useState('2026-12-12');
  const [collectionSlot, setCollectionSlot] = useState('08:00 AM - 10:00 AM');
  const [address, setAddress] = useState('Home Collection Address Confirmed via Call');

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingRx || selectedTestIds.length === 0) {
      pushToast({ type: 'error', title: 'Select at least one test to create booking' });
      return;
    }
    const chosenTests = tests.filter((t) => selectedTestIds.includes(t.id));
    const subtotal = chosenTests.reduce((s, t) => s + t.price, 0);
    const created = createBooking({
      userId: 'user-consumer-1',
      patient: {
        name: convertingRx.patientName,
        age: 35,
        gender: 'Male',
        phone: convertingRx.phone,
        email: 'patient@swasthpath.in',
        referringDoctor: 'Via Prescription Upload',
      },
      items: chosenTests.map((t) => ({
        itemId: t.id,
        itemType: 'test',
        name: t.name,
        price: t.price,
        mrp: t.mrp,
        parametersCount: t.parameters.length,
        fastingRequired: t.fastingRequired,
        turnaroundTime: t.turnaroundTime,
      })),
      collectionMode: 'Home Collection',
      collectionDate,
      collectionSlot,
      address,
      pincode: convertingRx.pincode,
      paymentMethod: 'PayOnCollection',
      paymentStatus: 'Pending Collection',
      subtotal,
      discount: 0,
      collectionFee: 0,
      gstAmount: 0,
      totalAmount: subtotal,
    });
    markPrescriptionConverted(convertingRx.id, created.id);
    setConvertingRx(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {prescriptions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No prescription requests queued.</div>
        ) : (
          prescriptions.map((rx) => (
            <div key={rx.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-data font-bold text-sky-900">{rx.id}</span>
                  <span className="font-bold text-slate-900">{rx.patientName}</span>
                  <span className="font-mono-data text-slate-600">{rx.phone}</span>
                  <span className="text-slate-500">Pincode: {rx.pincode}</span>
                </div>
                <p className="text-xs text-slate-600">{rx.notes}</p>
                <p className="text-[11px] font-mono-data text-slate-500">Attachment: {rx.fileName}</p>
                {rx.fileDataUrl && rx.fileDataUrl.startsWith('data:image') && (
                  <img
                    src={rx.fileDataUrl}
                    alt={`Prescription ${rx.id}`}
                    className="mt-2 h-24 rounded-lg border border-slate-200 object-cover"
                  />
                )}
              </div>

              <div className="shrink-0">
                {rx.status === 'Pending Review' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setConvertingRx(rx);
                      setSelectedTestIds(['test-cbc']);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-800 hover:bg-sky-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Convert to Booking</span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-teal-700">
                    {rx.status} ({rx.convertedBookingId})
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {convertingRx && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Convert {convertingRx.id} ({convertingRx.patientName})
              </h3>
              <button type="button" onClick={() => setConvertingRx(null)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConvert} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Select Prescribed Tests</label>
                <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {tests.map((t) => {
                    const checked = selectedTestIds.includes(t.id);
                    return (
                      <label key={t.id} className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-slate-50">
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedTestIds((prev) =>
                                checked ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                              )
                            }
                          />
                          <span className="font-medium text-slate-800">{t.name}</span>
                        </span>
                        <span className="font-mono-data font-bold">₹{t.price}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Collection Date</label>
                  <input
                    type="date"
                    value={collectionDate}
                    onChange={(e) => setCollectionDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Slot</label>
                  <input
                    type="text"
                    value={collectionSlot}
                    onChange={(e) => setCollectionSlot(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Collection Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg cursor-pointer"
              >
                Create Manual Booking
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminReportsUploadTab: React.FC = () => {
  const { bookings, tests, packages, publishBookingReport, pushToast } = useLabStore();
  const [selectedBookingId, setSelectedBookingId] = useState<string>(() => {
    const pending = bookings.find((b) => b.status !== 'Report Ready');
    return pending?.id ?? bookings[0]?.id ?? '';
  });

  const selectedBooking = bookings.find((b) => b.id === selectedBookingId) ?? null;

  // Gather all parameters required for the selected booking
  const requiredParameters = useMemo(() => {
    if (!selectedBooking) return [];
    const list: Array<{ param: TestParameter; testName: string }> = [];
    const seen = new Set<string>();

    const addTestParams = (testId: string) => {
      const test = tests.find((t) => t.id === testId);
      if (!test) return;
      test.parameters.forEach((param) => {
        if (!seen.has(param.id)) {
          seen.add(param.id);
          list.push({ param, testName: test.name });
        }
      });
    };

    selectedBooking.items.forEach((item) => {
      if (item.itemType === 'test') {
        addTestParams(item.itemId);
      } else {
        const pkg = packages.find((p) => p.id === item.itemId);
        pkg?.includedTestIds.forEach(addTestParams);
      }
    });

    return list;
  }, [selectedBooking, tests, packages]);

  const [valuesByParam, setValuesByParam] = useState<Record<string, string>>({});
  const [clinicalNotes, setClinicalNotes] = useState(
    'All laboratory parameters analyzed on automated calibrated analyzers. Correlate clinically.'
  );
  const [pdfAttachmentName, setPdfAttachmentName] = useState('');
  const [pdfDataUrl, setPdfDataUrl] = useState<string | undefined>(undefined);
  const [previewBooking, setPreviewBooking] = useState<Booking | null>(null);

  React.useEffect(() => {
    if (!selectedBooking) return;
    const initial: Record<string, string> = {};
    requiredParameters.forEach(({ param }) => {
      const existing = selectedBooking.report?.results.find((r) => r.parameterId === param.id);
      if (existing) {
        initial[param.id] = existing.value;
      } else if (param.refMin !== undefined && param.refMax !== undefined) {
        const mid = ((param.refMin + param.refMax) / 2).toFixed(param.refMax < 10 ? 1 : 0);
        initial[param.id] = mid;
      } else {
        initial[param.id] = 'Normal';
      }
    });
    setValuesByParam(initial);
    if (selectedBooking.report?.clinicalNotes) {
      setClinicalNotes(selectedBooking.report.clinicalNotes);
    }
    setPdfAttachmentName(selectedBooking.report?.pdfAttachmentName ?? '');
  }, [selectedBookingId, requiredParameters.length]);

  const computeFlag = (valStr: string, param: TestParameter): ParameterResultValue['flag'] => {
    const num = Number(valStr);
    if (Number.isNaN(num)) return 'Normal';
    if (param.refMin !== undefined && num < param.refMin) return 'Low';
    if (param.refMax !== undefined && num > param.refMax) return 'High';
    return 'Normal';
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfAttachmentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPdfDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    const results: ParameterResultValue[] = requiredParameters.map(({ param, testName }) => {
      const val = (valuesByParam[param.id] ?? '').trim() || '—';
      return {
        parameterId: param.id,
        parameterName: param.name,
        testName,
        value: val,
        unit: param.unit,
        refIntervalLabel: param.refIntervalLabel,
        optimalLabel: param.optimalLabel,
        flag: computeFlag(val, param),
        method: param.method,
      };
    });

    if (results.length === 0 && !pdfAttachmentName) {
      pushToast({ type: 'error', title: 'Enter parameter values or attach a PDF report' });
      return;
    }

    const report: LabReport = {
      reportNumber: `RPT-${selectedBooking.id.replace('SP-', '')}`,
      generatedAt: new Date().toISOString(),
      verifiedBy: 'Dr. Priya Sharma, MD (Pathology)',
      verifiedTitle: 'Chief Pathologist · Reg. No. DMC-41892',
      clinicalNotes,
      pdfAttachmentName: pdfAttachmentName || undefined,
      pdfDataUrl,
      results,
    };

    publishBookingReport(selectedBooking.id, report);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Select Patient Booking to Enter Values / Upload PDF
          </label>
          <select
            value={selectedBookingId}
            onChange={(e) => setSelectedBookingId(e.target.value)}
            className="w-full max-w-md px-3.5 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} — {b.patient.name} ({b.status})
              </option>
            ))}
          </select>
        </div>

        {selectedBooking?.report && (
          <button
            type="button"
            onClick={() => setPreviewBooking(selectedBooking)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-teal-700" />
            <span>Preview Current Report</span>
          </button>
        )}
      </div>

      {selectedBooking && (
        <form onSubmit={handlePublish} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-900">
              {selectedBooking.patient.name} ({selectedBooking.patient.age}Y/{selectedBooking.patient.gender}) ·{' '}
              <span className="font-mono-data text-sky-900">{selectedBooking.id}</span>
            </span>
            <span className="text-slate-600">
              Auto Reference Check Active · Abnormal values automatically flagged
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-white text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">Parameter</th>
                  <th className="py-2.5 px-4 font-semibold">Observed Value</th>
                  <th className="py-2.5 px-4 font-semibold">Auto Flag</th>
                  <th className="py-2.5 px-4 font-semibold">Unit</th>
                  <th className="py-2.5 px-4 font-semibold">Bio. Ref. Interval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requiredParameters.map(({ param, testName }) => {
                  const val = valuesByParam[param.id] ?? '';
                  const flag = computeFlag(val, param);
                  const isAbn = flag === 'High' || flag === 'Low';
                  return (
                    <tr key={param.id} className={isAbn ? 'bg-rose-50/50' : ''}>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-slate-900">{param.name}</p>
                        <p className="text-[11px] text-slate-500">{testName}</p>
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setValuesByParam((prev) => ({ ...prev, [param.id]: e.target.value }))
                          }
                          className="w-28 px-2.5 py-1.5 font-mono-data font-semibold border border-slate-300 rounded-md"
                        />
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        <span className={isAbn ? 'text-rose-700' : 'text-teal-700'}>{flag}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono-data text-slate-600">{param.unit}</td>
                      <td className="py-2.5 px-4 font-mono-data text-slate-600">{param.refIntervalLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Pathologist Clinical Notes</label>
              <textarea
                rows={3}
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Optional Signed PDF Attachment</label>
              <label className="flex items-center gap-3 p-3.5 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-sky-700 bg-slate-50">
                <Upload className="w-4 h-4 text-sky-800 shrink-0" />
                <span className="text-slate-700 truncate">
                  {pdfAttachmentName ? pdfAttachmentName : 'Attach final PDF report (optional)'}
                </span>
                <input type="file" accept=".pdf,image/*" onChange={handlePdfUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Publish Report & Mark Report Ready</span>
            </button>
          </div>
        </form>
      )}

      <PrintableReportModal booking={previewBooking} onClose={() => setPreviewBooking(null)} />
    </div>
  );
};

export const AdminLimitedCatalogTab: React.FC<{ isDeveloper: boolean }> = ({ isDeveloper }) => {
  const { tests, packages, coupons, toggleTestAvailability, togglePackageAvailability, upsertCoupon, toggleCoupon } =
    useLabStore();
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'percent' | 'flat'>('percent');
  const [newValue, setNewValue] = useState('10');
  const [newMin, setNewMin] = useState('500');

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;
    const c: Coupon = {
      code: newCode.trim().toUpperCase(),
      description: newDesc.trim() || 'Promotional lab discount',
      discountType: newType,
      value: Math.max(1, Number(newValue) || 10),
      minOrder: Math.max(0, Number(newMin) || 0),
      active: true,
    };
    upsertCoupon(c);
    setNewCode('');
    setNewDesc('');
  };

  return (
    <div className="space-y-6">
      {!isDeveloper && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Admin Permission Scope</p>
            <p className="mt-0.5">
              Admins can toggle test/package availability and manage discount coupons. Creating/deleting master tests,
              changing reference ranges, or editing payment gateway keys requires Developer access.
            </p>
          </div>
        </div>
      )}

      {/* Availability Toggle Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <h3 className="text-sm font-bold text-slate-900">Test & Package Availability Status</h3>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {packages.map((pkg) => (
            <div key={pkg.id} className="px-5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{pkg.name}</p>
                <p className="text-slate-500">Package · ₹{pkg.price}</p>
              </div>
              <button
                type="button"
                onClick={() => togglePackageAvailability(pkg.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  pkg.available ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {pkg.available ? 'In Stock' : 'Temporarily Unavailable'}
              </button>
            </div>
          ))}
          {tests.map((test) => (
            <div key={test.id} className="px-5 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{test.name}</p>
                <p className="text-slate-500">
                  <span className="font-mono-data">{test.code}</span> · {test.category} · ₹{test.price}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleTestAvailability(test.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  test.available ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {test.available ? 'In Stock' : 'Temporarily Unavailable'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Coupons Management */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Discount Coupons</h3>
        <form onSubmit={handleAddCoupon} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            placeholder="CODE (e.g. CARE10)"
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
    </div>
  );
};
