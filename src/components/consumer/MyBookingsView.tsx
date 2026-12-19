import React, { useMemo, useState } from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  Truck,
  FlaskConical,
  Search,
  User,
  ThermometerSnowflake,
  Barcode,
  PackageCheck,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { PrintableReportModal } from './PrintableReportModal';
import type { Booking, BookingStatus } from '../../types/lab';

const STATUS_STEPS: BookingStatus[] = [
  'Booked',
  'Phlebotomist Assigned',
  'Sample Collected',
  'Testing in Lab',
  'Report Ready',
];

export const MyBookingsView: React.FC = () => {
  const { bookings, prescriptions, currentUser, setConsumerTab, activateMicroKit } = useLabStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeReportBooking, setActiveReportBooking] = useState<Booking | null>(null);
  const [kitBarcodes, setKitBarcodes] = useState<Record<string, string>>({});
  const [kitSlots, setKitSlots] = useState<Record<string, string>>({});

  const visibleBookings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((b) => {
      if (b.orderType === 'franchisee') return false;
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.patient.name.toLowerCase().includes(q) ||
        b.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [bookings, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-gradient-to-r from-[#073B6B] via-[#0B5A8E] to-[#0D9488] rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-amber-300">
            Patient Portal · {currentUser?.name ?? 'Guest Patient'}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
            My Bookings, Cold-Chain Custody & Reports
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-sky-700 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search Booking ID or Patient..."
            className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-white border border-white/30 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-300"
          />
        </div>
      </div>

      {visibleBookings.length === 0 ? (
        <div className="bg-white border border-sky-200 rounded-2xl p-10 text-center shadow-xs">
          <p className="text-base font-bold text-slate-900">No bookings found</p>
          <p className="text-sm text-slate-600 mt-1">Book a diagnostic test or health package to track your sample live.</p>
          <button
            type="button"
            onClick={() => setConsumerTab('catalog')}
            className="mt-4 px-5 py-2.5 bg-gradient-to-r from-sky-700 to-teal-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Browse Tests & Packages
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleBookings.map((booking) => {
            const currentIdx = STATUS_STEPS.indexOf(booking.status);
            const hasReport = booking.status === 'Report Ready' && Boolean(booking.report);
            const barcodeVal = kitBarcodes[booking.id] ?? booking.microKit?.kitBarcode ?? 'KIT-SP-4490';
            const returnSlotVal = kitSlots[booking.id] ?? 'Tomorrow 09:00 AM - 11:00 AM';

            return (
              <div
                key={booking.id}
                className="bg-white border border-sky-200/80 rounded-2xl overflow-hidden shadow-xs"
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${hasReport ? 'from-teal-500 to-emerald-500' : 'from-sky-600 to-cyan-500'}`} />
                <div className="p-5 sm:p-6 space-y-5">
                  {/* Top Summary */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono-data font-bold text-sky-800 text-sm">{booking.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700">
                          {booking.patient.name} ({booking.patient.age}Y/{booking.patient.gender})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {booking.collectionMode} · {booking.collectionDate} ({booking.collectionSlot})
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1.5">
                        {booking.items.map((i) => i.name).join(' + ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-base font-extrabold font-mono-data text-slate-900">
                          ₹{booking.totalAmount}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {booking.paymentMethod} · {booking.paymentStatus}
                        </p>
                      </div>
                      {hasReport ? (
                        <button
                          type="button"
                          onClick={() => setActiveReportBooking(booking)}
                          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-4 h-4" />
                          <span>View Report & AI Guide</span>
                        </button>
                      ) : (
                        <span className="px-3.5 py-2 bg-sky-100/80 border border-sky-200 text-sky-900 text-xs font-semibold rounded-xl whitespace-nowrap">
                          {booking.status}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 5-Stage Live Status Stepper */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {STATUS_STEPS.map((stepName, idx) => {
                      const completed = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;
                      return (
                        <div
                          key={stepName}
                          className={`p-2.5 rounded-xl border text-xs transition-colors ${
                            isCurrent
                              ? 'border-sky-600 bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-xs'
                              : completed
                              ? 'border-teal-200 bg-teal-50 text-teal-900'
                              : 'border-slate-200 bg-slate-50/70 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-semibold">
                            {idx === 0 && <Clock className="w-3.5 h-3.5 shrink-0" />}
                            {idx === 1 && <User className="w-3.5 h-3.5 shrink-0" />}
                            {idx === 2 && <Truck className="w-3.5 h-3.5 shrink-0" />}
                            {idx === 3 && <FlaskConical className="w-3.5 h-3.5 shrink-0" />}
                            {idx === 4 && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            <span className="truncate">{stepName}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Live Cold-Chain & Chain-of-Custody Telemetry Strip */}
                  {booking.custodyTelemetry && (
                    <div className="bg-gradient-to-r from-sky-50 via-teal-50/60 to-sky-50 border border-sky-200 rounded-xl px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <Barcode className="w-4 h-4 text-sky-700 shrink-0" />
                        <div>
                          <span className="text-[11px] text-slate-500 block">Vacutainer Barcode</span>
                          <strong className="font-mono-data text-slate-900">
                            {booking.custodyTelemetry.vacutainerBarcode}
                          </strong>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <ThermometerSnowflake className="w-4 h-4 text-teal-700 shrink-0" />
                        <div>
                          <span className="text-[11px] text-slate-500 block">Cold-Chain Telemetry</span>
                          <strong className="font-mono-data text-teal-800">
                            {booking.custodyTelemetry.coldChainTempC}°C · {booking.custodyTelemetry.coldChainStatus}
                          </strong>
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Lab Accessioning</span>
                        <strong className="font-mono-data text-slate-900">
                          {booking.custodyTelemetry.labAccessionedAt ?? 'Pending Lab Receipt'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Analyzer System</span>
                        <strong className="text-slate-900">
                          {booking.custodyTelemetry.analyzerId ?? 'Central Automation Queue'}
                        </strong>
                      </div>
                    </div>
                  )}

                {/* Self-Collection Micro-Kit Activation Panel */}
                {booking.collectionMode === 'Self-Collection Micro-Kit' && booking.microKit && (
                  <div className="bg-sky-50/60 border border-sky-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                    <div className="flex items-start gap-2.5">
                      <PackageCheck className="w-5 h-5 text-sky-800 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-900">
                          At-Home Painless Micro-Kit · {booking.microKit.kitStage}
                        </p>
                        <p className="text-slate-600 mt-0.5">
                          {booking.microKit.kitActivated
                            ? `Kit ${booking.microKit.kitBarcode} activated! Return courier scheduled: ${booking.microKit.returnPickupScheduled}`
                            : 'Received your kit? Confirm the kit barcode printed on your tube and schedule free return courier.'}
                        </p>
                      </div>
                    </div>

                    {!booking.microKit.kitActivated && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <input
                          type="text"
                          value={barcodeVal}
                          onChange={(e) =>
                            setKitBarcodes((prev) => ({ ...prev, [booking.id]: e.target.value.toUpperCase() }))
                          }
                          placeholder="KIT-SP-XXXX"
                          className="w-32 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-data"
                        />
                        <select
                          value={returnSlotVal}
                          onChange={(e) =>
                            setKitSlots((prev) => ({ ...prev, [booking.id]: e.target.value }))
                          }
                          className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                        >
                          <option>Tomorrow 09:00 AM - 11:00 AM</option>
                          <option>Tomorrow 02:00 PM - 04:00 PM</option>
                          <option>Today 05:00 PM - 07:00 PM</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => activateMicroKit(booking.id, barcodeVal, returnSlotVal)}
                          className="px-3.5 py-1.5 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          Activate & Schedule Pickup
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Phlebotomist Info if Assigned */}
                {booking.phlebotomistName && (
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-4 pt-1">
                    <span>
                      Assigned Phlebotomist:{' '}
                      <strong className="text-slate-900">{booking.phlebotomistName}</strong>
                    </span>
                    <span className="font-mono-data">{booking.phlebotomistPhone}</span>
                    <span>Address: {booking.address}</span>
                  </div>
                )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Uploaded Prescription Requests Status */}
      {prescriptions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="text-base font-bold text-slate-900 mb-3">Submitted Prescriptions</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {prescriptions.map((rx) => (
              <div key={rx.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">
                    <span className="font-mono-data text-sky-900">{rx.id}</span> · {rx.patientName} ({rx.fileName})
                  </p>
                  <p className="text-slate-600 mt-0.5">{rx.notes}</p>
                </div>
                <span className="font-semibold text-teal-700 whitespace-nowrap">
                  {rx.status}
                  {rx.convertedBookingId ? ` (${rx.convertedBookingId})` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <PrintableReportModal
        booking={activeReportBooking}
        onClose={() => setActiveReportBooking(null)}
      />
    </div>
  );
};
