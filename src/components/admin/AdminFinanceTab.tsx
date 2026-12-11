import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Search,
  Clock,
  Copy,
  Send,
  Wallet,
  X,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import type { Booking, PaymentMethod } from '../../types/lab';

export interface FinanceRow {
  booking: Booking;
  paidAmount: number;
  dueAmount: number;
  dueDate: string;
  delayDays: number;
  isOverdue: boolean;
  servicesSummary: string;
}

export function buildFinanceRows(bookings: Booking[]): FinanceRow[] {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();

  return bookings.map((b) => {
    const paidAmount = b.paidAmount ?? (b.paymentStatus === 'Paid' ? b.totalAmount : 0);
    const dueAmount = Math.max(0, b.totalAmount - paidAmount);
    const dueDate = b.paymentDueDate ?? b.collectionDate;
    const dueMs = new Date(`${dueDate}T00:00:00Z`).getTime();
    const diffDays = Number.isNaN(dueMs) ? 0 : Math.floor((todayMs - dueMs) / (1000 * 60 * 60 * 24));
    const delayDays = dueAmount > 0 ? Math.max(0, diffDays) : 0;
    const isOverdue = dueAmount > 0 && delayDays > 0;
    const servicesSummary = b.items.map((i) => i.name).join(', ');

    return {
      booking: b,
      paidAmount,
      dueAmount,
      dueDate,
      delayDays,
      isOverdue,
      servicesSummary,
    };
  });
}

export const AdminFinanceTab: React.FC = () => {
  const { bookings, whatsappLogs, paymentConfig, recordBookingPayment, sendWhatsappReminders, pushToast } =
    useLabStore();

  const [filterMode, setFilterMode] = useState<'all' | 'due' | 'overdue' | 'paid'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [collectModalRow, setCollectModalRow] = useState<FinanceRow | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('UPI');
  const [collectRef, setCollectRef] = useState('');

  const rows = useMemo(() => buildFinanceRows(bookings), [bookings]);

  const summary = useMemo(() => {
    const totalBilled = rows.reduce((s, r) => s + r.booking.totalAmount, 0);
    const totalReceived = rows.reduce((s, r) => s + r.paidAmount, 0);
    const totalDue = rows.reduce((s, r) => s + r.dueAmount, 0);
    const dueRows = rows.filter((r) => r.dueAmount > 0);
    const overdueRows = rows.filter((r) => r.isOverdue);
    const overdueAmount = overdueRows.reduce((s, r) => s + r.dueAmount, 0);
    const collectionRate = totalBilled > 0 ? Math.round((totalReceived / totalBilled) * 100) : 100;

    return {
      totalBilled,
      totalReceived,
      totalDue,
      dueRows,
      overdueRows,
      overdueAmount,
      collectionRate,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (filterMode === 'due' && r.dueAmount <= 0) return false;
      if (filterMode === 'overdue' && !r.isOverdue) return false;
      if (filterMode === 'paid' && r.dueAmount > 0) return false;
      if (!q) return true;
      return (
        r.booking.id.toLowerCase().includes(q) ||
        r.booking.patient.name.toLowerCase().includes(q) ||
        r.booking.patient.phone.toLowerCase().includes(q) ||
        r.servicesSummary.toLowerCase().includes(q)
      );
    });
  }, [rows, filterMode, searchQuery]);

  const openCollectModal = (row: FinanceRow) => {
    setCollectModalRow(row);
    setCollectAmount(String(row.dueAmount));
    setCollectMethod('UPI');
    setCollectRef('');
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectModalRow) return;
    recordBookingPayment(collectModalRow.booking.id, Number(collectAmount) || 0, collectMethod, collectRef);
    setCollectModalRow(null);
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast({ type: 'info', title: 'WhatsApp message copied to clipboard' });
    } catch {
      pushToast({ type: 'info', title: 'Select and copy the message text below' });
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Finance KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Total Billed Value</span>
            <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-slate-900 mt-2">
            ₹{summary.totalBilled.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">{rows.length} total diagnostic invoices</p>
        </div>

        <div className="bg-gradient-to-br from-white to-emerald-50 border border-emerald-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-800">
            <span className="font-semibold">Payment Received</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-emerald-900 mt-2">
            ₹{summary.totalReceived.toLocaleString('en-IN')}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-emerald-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${summary.collectionRate}%` }}
              />
            </div>
            <span className="text-[11px] font-mono-data font-bold text-emerald-700">
              {summary.collectionRate}%
            </span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-white to-amber-50 border border-amber-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-amber-800">
            <span className="font-semibold">Pending / Due Balance</span>
            <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-amber-950 mt-2">
            ₹{summary.totalDue.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-amber-800 mt-1">
            {summary.dueRows.length} patient(s) pending payment
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-rose-50 border border-rose-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-rose-800">
            <span className="font-semibold">Delayed / Overdue Alert</span>
            <span className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-mono-data text-rose-900 mt-2">
            ₹{summary.overdueAmount.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-rose-700 font-semibold mt-1">
            {summary.overdueRows.length} delayed account(s) past due date
          </p>
        </div>
      </div>

      {/* 2. Delayed Payment Reminder Alert & 1-Click Bulk WhatsApp Bar */}
      {summary.dueRows.length > 0 ? (
        <div className="bg-gradient-to-r from-amber-50 via-rose-50/70 to-emerald-50 border border-amber-300 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Admin Payment Delay Reminder · {summary.overdueRows.length} Overdue &{' '}
                  {summary.dueRows.length - summary.overdueRows.length} Due Today
                </h2>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {summary.overdueRows.length > 0 ? (
                    <>
                      Delayed dues:{' '}
                      {summary.overdueRows
                        .map(
                          (r) =>
                            `${r.booking.patient.name} (₹${r.dueAmount.toLocaleString('en-IN')} · ${r.delayDays}d late)`
                        )
                        .join(', ')}
                    </>
                  ) : (
                    'No overdue accounts today. Pending collections are scheduled for today.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {summary.overdueRows.length > 0 && (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => sendWhatsappReminders(summary.overdueRows.map((r) => r.booking.id))}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <Clock className="w-4 h-4" />
                  <span>Remind Delayed Only ({summary.overdueRows.length})</span>
                </motion.button>
              )}

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => sendWhatsappReminders(summary.dueRows.map((r) => r.booking.id))}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  1-Click WhatsApp All Due ({summary.dueRows.length} · ₹{summary.totalDue.toLocaleString('en-IN')})
                </span>
              </motion.button>
            </div>
          </div>

          <p className="text-[11px] text-slate-600 border-t border-amber-200/80 pt-2.5">
            Each WhatsApp reminder automatically includes Patient Name, Service(s), Due Date, Pending Amount (₹), and Lab UPI ID (
            <span className="font-mono-data font-semibold text-slate-800">{paymentConfig.upiMerchantVpa}</span>).
          </p>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-semibold">All diagnostic bookings are 100% paid and settled!</span>
        </div>
      )}

      {/* 3. Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patient, phone, service, booking ID..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-700"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all' as const, label: `All Invoices (${rows.length})` },
            { id: 'due' as const, label: `Due & Pending (${summary.dueRows.length})` },
            { id: 'overdue' as const, label: `Delayed Only (${summary.overdueRows.length})` },
            { id: 'paid' as const, label: `Paid (${rows.length - summary.dueRows.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                filterMode === tab.id
                  ? 'bg-sky-800 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Finance & Due Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-3 px-4 font-semibold">Booking & Services</th>
                <th className="py-3 px-4 font-semibold">Patient & Phone</th>
                <th className="py-3 px-4 font-semibold">Due Date & Delay</th>
                <th className="py-3 px-4 font-semibold text-right">Billed / Paid</th>
                <th className="py-3 px-4 font-semibold text-right">Due Amount</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No billing records match your filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const { booking, paidAmount, dueAmount, dueDate, delayDays, isOverdue, servicesSummary } = row;
                  return (
                    <tr
                      key={booking.id}
                      className={isOverdue ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3.5 px-4 align-top max-w-[230px]">
                        <p className="font-mono-data font-bold text-sky-900">{booking.id}</p>
                        <p className="font-medium text-slate-800 mt-0.5 line-clamp-2">{servicesSummary}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {booking.collectionMode} · {booking.status}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <p className="font-semibold text-slate-900">{booking.patient.name}</p>
                        <p className="font-mono-data text-slate-600 mt-0.5">{booking.patient.phone}</p>
                        {booking.reminderCount ? (
                          <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                            WhatsApp sent {booking.reminderCount}x
                          </p>
                        ) : null}
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <p className="font-mono-data font-semibold text-slate-900">{dueDate}</p>
                        {dueAmount === 0 ? (
                          <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                            Settled ({booking.paymentMethod})
                          </p>
                        ) : isOverdue ? (
                          <p className="text-[11px] font-bold text-rose-700 mt-0.5">
                            {delayDays} day{delayDays > 1 ? 's' : ''} delayed
                          </p>
                        ) : (
                          <p className="text-[11px] font-semibold text-amber-700 mt-0.5">Due today / pending</p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top text-right font-mono-data">
                        <p className="font-semibold text-slate-900">₹{booking.totalAmount.toLocaleString('en-IN')}</p>
                        <p className="text-[11px] text-emerald-700">
                          Paid: ₹{paidAmount.toLocaleString('en-IN')}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-top text-right font-mono-data">
                        {dueAmount > 0 ? (
                          <span className={`text-sm font-extrabold ${isOverdue ? 'text-rose-700' : 'text-amber-700'}`}>
                            ₹{dueAmount.toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-emerald-700">₹0 (Paid)</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-top text-right">
                        {dueAmount > 0 ? (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => sendWhatsappReminders([booking.id])}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              <Send className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openCollectModal(row)}
                              className="px-2.5 py-1.5 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              Collect ₹
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] font-mono-data text-slate-400">
                            {booking.transactionRef ?? 'Verified'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. WhatsApp Dispatch History & Message Preview */}
      <div className="bg-white border border-emerald-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-emerald-100 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-amber-300" />
            <h3 className="text-sm font-bold">
              WhatsApp Due Reminder Dispatch Log ({whatsappLogs.length})
            </h3>
          </div>
          <span className="text-[11px] text-emerald-100">
            Includes Patient, Service, Due Date, Amount & UPI ID
          </span>
        </div>

        {whatsappLogs.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No WhatsApp reminders dispatched yet. Click &ldquo;1-Click WhatsApp All Due&rdquo; above to send due reminders instantly.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto text-xs">
            {whatsappLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-bold text-slate-900">{log.patientName}</span>
                    <span className="font-mono-data text-emerald-700 font-semibold">{log.phone}</span>
                    <span className="font-mono-data text-slate-500">{log.bookingId}</span>
                    <span className="font-mono-data font-bold text-rose-700">
                      Due ₹{log.dueAmount.toLocaleString('en-IN')}
                    </span>
                    <span className="text-slate-500">Date: {log.dueDate}</span>
                  </div>
                  <p className="text-slate-700 bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-2.5 leading-relaxed">
                    {log.messageText}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono-data">
                    Dispatched {new Date(log.sentAt).toLocaleString('en-IN')} by {log.triggeredBy}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyMessage(log.messageText)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer shrink-0 self-start"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collect / Record Payment Modal */}
      <AnimatePresence>
        {collectModalRow && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-gradient-to-r from-sky-800 to-teal-700 text-white flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-300">{collectModalRow.booking.id}</p>
                  <h3 className="text-base font-bold">
                    Record Payment · {collectModalRow.booking.patient.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCollectModalRow(null)}
                  className="text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleRecordPaymentSubmit} className="p-6 space-y-4 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between">
                  <span className="text-slate-600">Remaining Due Balance</span>
                  <strong className="font-mono-data text-sm text-rose-700">
                    ₹{collectModalRow.dueAmount.toLocaleString('en-IN')}
                  </strong>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount Received (₹)</label>
                  <input
                    type="number"
                    min={1}
                    max={collectModalRow.dueAmount}
                    value={collectAmount}
                    onChange={(e) => setCollectAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={collectMethod}
                    onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="UPI">UPI (QR / VPA)</option>
                    <option value="Card">Debit / Credit Card</option>
                    <option value="NetBanking">Net Banking / NEFT</option>
                    <option value="PayOnCollection">Cash at Counter / Phlebotomist</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">UTR / Receipt Ref (Optional)</label>
                  <input
                    type="text"
                    value={collectRef}
                    onChange={(e) => setCollectRef(e.target.value)}
                    placeholder="e.g. UPI-99201441"
                    className="w-full px-3.5 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  Confirm & Update Finance Ledger
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
