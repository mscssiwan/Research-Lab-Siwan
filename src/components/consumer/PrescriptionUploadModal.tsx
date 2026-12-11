import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, FileUp, CheckCircle2 } from 'lucide-react';
import { useLabStore } from '../../store/labStore';

interface PrescriptionUploadModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrescriptionUploadModal: React.FC<PrescriptionUploadModalProps> = ({ open, onClose }) => {
  const { submitPrescription, currentUser, pushToast } = useLabStore();
  const [patientName, setPatientName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '+91 98765 43210');
  const [pincode, setPincode] = useState('110016');
  const [notes, setNotes] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileDataUrl, setFileDataUrl] = useState<string | undefined>(undefined);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !phone.trim()) {
      pushToast({ type: 'error', title: 'Patient name and mobile number are required' });
      return;
    }
    submitPrescription({
      patientName: patientName.trim(),
      phone: phone.trim(),
      pincode: pincode.trim() || '110016',
      notes: notes.trim() || 'Please book tests prescribed in attached slip.',
      fileName: fileName || 'doctor_prescription_upload.jpg',
      fileDataUrl,
    });
    setNotes('');
    setFileName('');
    setFileDataUrl(undefined);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-sky-200 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#073B6B] via-[#0B5A8E] to-[#0D9488] text-white flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-amber-300">Assisted Lab Booking</p>
                <h3 className="text-lg font-bold">Upload Doctor Prescription</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g. Suresh Raina"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-data border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prescription Image or PDF
                </label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-sky-300 hover:border-teal-600 rounded-xl p-5 cursor-pointer bg-sky-50/50 transition-colors">
                  <FileUp className="w-6 h-6 text-sky-700 mb-1.5" />
                  <span className="text-xs font-semibold text-slate-800">
                    {fileName ? fileName : 'Choose JPG, PNG, or PDF file'}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-0.5">
                    Our reception desk will convert it to a booking
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {fileDataUrl && fileDataUrl.startsWith('data:image') && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-teal-700 font-medium">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Image attached & ready for Lab Reception</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Preferred Time</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Morning fasting sample preferred at 7 AM"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                className="w-full py-2.5 px-4 bg-gradient-to-r from-sky-700 to-teal-600 hover:from-sky-800 hover:to-teal-700 text-white text-sm font-semibold rounded-xl shadow-xs cursor-pointer"
              >
                Submit Prescription to Lab Desk
              </motion.button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
