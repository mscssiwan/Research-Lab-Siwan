import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  UserPlus,
  TrendingUp,
  CalendarClock,
  FileText,
  Plus,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useLabStore } from '../../store/labStore';
import { PrintableReportModal } from './PrintableReportModal';
import type { BiomarkerHistorySeries, Booking, FamilyMember } from '../../types/lab';

const TrendSparkChart: React.FC<{ series: BiomarkerHistorySeries }> = ({ series }) => {
  const width = 360;
  const height = 140;
  const padX = 28;
  const padY = 20;

  const vals = series.points.map((p) => p.value);
  const minVal = Math.min(...vals, series.optimalMin) * 0.9;
  const maxVal = Math.max(...vals, series.optimalMax) * 1.08;
  const span = Math.max(0.01, maxVal - minVal);

  const toX = (idx: number) => {
    if (series.points.length <= 1) return width / 2;
    return padX + (idx / (series.points.length - 1)) * (width - padX * 2);
  };
  const toY = (v: number) => height - padY - ((v - minVal) / span) * (height - padY * 2);

  const optTopY = toY(Math.min(maxVal, series.optimalMax));
  const optBottomY = toY(Math.max(minVal, series.optimalMin));
  const optHeight = Math.max(4, optBottomY - optTopY);

  const polylinePts = series.points.map((pt, idx) => `${toX(idx)},${toY(pt.value)}`).join(' ');
  const latest = series.points[series.points.length - 1];
  const prev = series.points[series.points.length - 2];
  const delta = prev ? +(latest.value - prev.value).toFixed(1) : 0;
  const inOptimal = latest.value >= series.optimalMin && latest.value <= series.optimalMax;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Optimal: <span className="font-mono-data text-teal-700">{series.optimalRangeLabel}</span> · Lab Std:{' '}
            <span className="font-mono-data">{series.standardRangeLabel}</span>
          </p>
          <h3 className="text-base font-bold text-slate-900 mt-0.5">{series.parameterName}</h3>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xl font-extrabold font-mono-data text-slate-900">
            {latest.value} <span className="text-xs font-medium text-slate-500">{series.unit}</span>
          </p>
          {prev && (
            <p className="text-[11px] font-mono-data text-slate-500">
              {delta > 0 ? `+${delta}` : delta} vs prev
            </p>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
        {/* Shaded Optimal Peak-Health Zone */}
        <rect
          x={padX}
          y={optTopY}
          width={width - padX * 2}
          height={optHeight}
          fill="#ccfbf1"
          opacity={0.7}
          rx={4}
        />
        <text x={width - padX} y={optTopY + 11} textAnchor="end" fontSize="9" fill="#0f766e" fontWeight="600">
          Optimal Zone
        </text>

        {/* Animated Trend Line */}
        <motion.polyline
          key={series.id + '-' + series.points.length}
          fill="none"
          stroke="#075985"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polylinePts}
          initial={{ pathLength: 0, opacity: 0.35 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Animated Data Points */}
        {series.points.map((pt, idx) => {
          const cx = toX(idx);
          const cy = toY(pt.value);
          return (
            <motion.g
              key={pt.date}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, delay: 0.2 + idx * 0.1 }}
              style={{ transformOrigin: `${cx}px ${cy}px` }}
            >
              <circle cx={cx} cy={cy} r={4.5} fill="#075985" stroke="#ffffff" strokeWidth="2" />
              <text x={cx} y={cy - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                {pt.value}
              </text>
              <text x={cx} y={height - 4} textAnchor="middle" fontSize="9" fill="#64748b">
                {pt.date.slice(0, 7)}
              </text>
            </motion.g>
          );
        })}
      </svg>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
        {inOptimal ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
            <CheckCircle2 className="w-3.5 h-3.5" /> In Peak Optimal Range
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
            <AlertTriangle className="w-3.5 h-3.5" /> Outside Optimal Peak Range
          </span>
        )}
        <span className="text-slate-500 font-mono-data">{series.points.length} lab readings</span>
      </div>
    </div>
  );
};

export const HealthVaultView: React.FC = () => {
  const { familyMembers, biomarkerHistory, bookings, packages, addFamilyMember, addToCart, setIsCartOpen } =
    useLabStore();

  const [selectedMemberId, setSelectedMemberId] = useState<string>(familyMembers[0]?.id ?? '');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState<FamilyMember['relation']>('Father');
  const [newAge, setNewAge] = useState('58');
  const [newGender, setNewGender] = useState<FamilyMember['gender']>('Male');
  const [newBlood, setNewBlood] = useState('O+');
  const [newPhone, setNewPhone] = useState('+91 98765 43210');
  const [reportModalBooking, setReportModalBooking] = useState<Booking | null>(null);

  const activeMember = familyMembers.find((m) => m.id === selectedMemberId) ?? familyMembers[0];

  const memberSeries = useMemo(
    () => biomarkerHistory.filter((s) => s.memberId === activeMember?.id),
    [biomarkerHistory, activeMember]
  );

  const memberBookings = useMemo(() => {
    if (!activeMember) return [];
    return bookings.filter(
      (b) =>
        b.patient.familyMemberId === activeMember.id ||
        b.patient.name.toLowerCase() === activeMember.name.toLowerCase()
    );
  }, [bookings, activeMember]);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = addFamilyMember({
      name: newName.trim(),
      relation: newRelation,
      age: Math.max(1, Number(newAge) || 35),
      gender: newGender,
      bloodGroup: newBlood,
      phone: newPhone.trim(),
      nextCheckupDue: '2027-03-15',
      biologicalAgeDelta: 0,
    });
    setSelectedMemberId(created.id);
    setNewName('');
    setShowAddModal(false);
  };

  const bookAnnualCheckup = () => {
    const pkg = packages[0];
    if (!pkg) return;
    addToCart({
      itemId: pkg.id,
      itemType: 'package',
      name: `${pkg.name} (${activeMember?.name ?? 'Family'})`,
      price: pkg.price,
      mrp: pkg.mrp,
      parametersCount: pkg.totalParametersCount,
      fastingRequired: pkg.fastingRequired,
      turnaroundTime: pkg.turnaroundTime,
    });
    setIsCartOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-gradient-to-r from-[#073B6B] via-[#0B5A8E] to-[#0D9488] rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-amber-300">
            Longevity & Longitudinal Health Records
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
            Family Health Vault & Biomarker Trends
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-auto transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Family Member</span>
        </button>
      </div>

      {/* Multi-Member Profile Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {familyMembers.map((member) => {
          const isSelected = member.id === activeMember?.id;
          return (
            <button
              key={member.id}
              type="button"
              onClick={() => setSelectedMemberId(member.id)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-transparent bg-gradient-to-br from-sky-700 to-teal-600 text-white shadow-md'
                  : 'border-sky-200/80 bg-white hover:border-sky-400 hover:bg-sky-50/40'
              }`}
            >
              <div className={`flex items-center justify-between text-xs ${isSelected ? 'text-amber-200' : 'text-slate-500'}`}>
                <span className={`font-semibold ${isSelected ? 'text-amber-300' : 'text-teal-700'}`}>{member.relation}</span>
                <span className="font-mono-data">{member.bloodGroup}</span>
              </div>
              <p className={`text-sm font-bold mt-1 ${isSelected ? 'text-white' : 'text-slate-900'}`}>{member.name}</p>
              <p className={`text-xs font-mono-data mt-0.5 ${isSelected ? 'text-sky-100' : 'text-slate-600'}`}>
                {member.age}Y / {member.gender}
              </p>
            </button>
          );
        })}
      </div>

      {activeMember && (
        <>
          {/* Member Longevity & Preventive Summary Strip */}
          <div className="bg-gradient-to-r from-white via-sky-50/60 to-teal-50/60 border border-sky-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-4 gap-6 items-center shadow-xs">
            <div>
              <p className="text-xs font-medium text-sky-700">Active Profile</p>
              <p className="text-lg font-extrabold text-slate-900 mt-0.5">{activeMember.name}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {activeMember.relation} · Blood Group <strong className="font-mono-data text-rose-700">{activeMember.bloodGroup}</strong>
              </p>
            </div>

            <div className="bg-white/90 border border-teal-200 rounded-xl p-3.5">
              <p className="text-xs text-slate-500">Estimated Metabolic Age</p>
              <p className="text-2xl font-extrabold font-mono-data text-teal-700 mt-0.5">
                {(activeMember.age + (activeMember.biologicalAgeDelta ?? 0)).toFixed(1)} yrs
              </p>
              <p className="text-xs font-medium text-teal-700 mt-0.5">
                {(activeMember.biologicalAgeDelta ?? 0) <= 0
                  ? `${Math.abs(activeMember.biologicalAgeDelta ?? 0)} yrs younger than chronological age`
                  : `+${activeMember.biologicalAgeDelta} yrs (Optimization advised)`}
              </p>
            </div>

            <div className="bg-white/90 border border-sky-200 rounded-xl p-3.5">
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5 text-sky-700" />
                <span>Next Preventive Retest Due</span>
              </p>
              <p className="text-lg font-bold font-mono-data text-sky-900 mt-0.5">
                {activeMember.nextCheckupDue}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">90-day biomarker cycle</p>
            </div>

            <div className="md:text-right">
              <button
                type="button"
                onClick={bookAnnualCheckup}
                className="inline-flex items-center gap-1.5 px-4 py-3 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Book Retest for {activeMember.name.split(' ')[0]}</span>
              </button>
            </div>
          </div>

          {/* Biomarker Trend Charts */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-sky-800" />
                <h2 className="text-lg font-bold text-slate-900">
                  Longitudinal Biomarker Trends (Standard vs. Optimal Range)
                </h2>
              </div>
              <span className="text-xs text-slate-500 hidden sm:inline">
                Automatically updated whenever a new lab report is published
              </span>
            </div>

            {memberSeries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-600">
                No historical biomarker series recorded yet for {activeMember.name}. Book a panel to start tracking longitudinal trends.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {memberSeries.map((s) => (
                  <TrendSparkChart key={s.id} series={s} />
                ))}
              </div>
            )}
          </div>

          {/* Member's Reports History */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                Lab Reports & Bookings for {activeMember.name} ({memberBookings.length})
              </h3>
            </div>
            {memberBookings.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">No orders linked to this family profile yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {memberBookings.map((b) => (
                  <div key={b.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">
                        <span className="font-mono-data text-sky-900">{b.id}</span> · {b.items.map((i) => i.name).join(', ')}
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        {b.collectionDate} · {b.collectionMode} · Status: <strong>{b.status}</strong>
                      </p>
                    </div>
                    {b.report && (
                      <button
                        type="button"
                        onClick={() => setReportModalBooking(b)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer self-start sm:self-auto"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Open Report & Action Plan</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Add Family Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Add Member to Family Health Vault</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddMember} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Rajesh Sharma"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Relation</label>
                  <select
                    value={newRelation}
                    onChange={(e) => setNewRelation(e.target.value as FamilyMember['relation'])}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Child">Child</option>
                    <option value="Self">Self</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Blood Group</label>
                  <input
                    type="text"
                    value={newBlood}
                    onChange={(e) => setNewBlood(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as FamilyMember['gender'])}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-data"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-sky-800 hover:bg-sky-900 text-white font-semibold rounded-lg cursor-pointer"
              >
                Save Family Profile
              </button>
            </form>
          </div>
        </div>
      )}

      <PrintableReportModal booking={reportModalBooking} onClose={() => setReportModalBooking(null)} />
    </div>
  );
};
