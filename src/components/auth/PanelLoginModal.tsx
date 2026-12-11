import React, { useState } from 'react';
import { Lock, UserCheck, X, ArrowRight } from 'lucide-react';
import { useLabStore } from '../../store/labStore';

export const PanelLoginModal: React.FC = () => {
  const {
    loginModalRole,
    setLoginModalRole,
    authenticateUser,
    registerConsumer,
    users,
    cms,
  } = useLabStore();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (loginModalRole === 'consumer') {
      setMode('login');
      setError('');
      const sample = users.find((u) => u.role === 'consumer' && u.status === 'Active');
      if (sample) {
        setIdentifier(sample.email);
        setPassword(sample.passwordHint);
      }
    }
  }, [loginModalRole, users]);

  if (loginModalRole !== 'consumer') return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'register') {
      if (!regName.trim() || !regEmail.trim() || !regPhone.trim()) {
        setError('Please fill in your name, email, and mobile number.');
        return;
      }
      registerConsumer(regName, regEmail, regPhone, password);
      return;
    }

    const res = authenticateUser('consumer', identifier, password);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const demoAccount = users.find((u) => u.role === 'consumer' && u.status === 'Active');

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">{cms.labName}</p>
            <h2 className="text-lg font-bold text-slate-900">Patient Portal Sign In</h2>
          </div>
          <button
            type="button"
            onClick={() => setLoginModalRole(null)}
            aria-label="Close login modal"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-3 mb-5">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl shrink-0">
              <UserCheck className="w-5 h-5 text-sky-700" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {mode === 'register' ? 'Create Patient Account' : 'Access Your Reports & Health Vault'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Track home sample collection, view family biomarker trends, and download verified reports.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g. Priya Verma"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="priya@example.in"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    required
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email or Mobile Number
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={demoAccount?.email ?? 'patient@example.in'}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 pr-9"
                  required
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-sky-800 hover:bg-sky-900 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{mode === 'register' ? 'Create Patient Account' : 'Sign In to Patient Portal'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {demoAccount && mode === 'login' && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">Sample Patient: {demoAccount.name}</p>
                  <p className="text-[11px] font-mono-data text-slate-500 truncate">
                    {demoAccount.email} · {demoAccount.passwordHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => authenticateUser('consumer', demoAccount.email, demoAccount.passwordHint)}
                  className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Use Sample
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              className="text-xs font-semibold text-sky-800 hover:underline cursor-pointer"
            >
              {mode === 'login' ? 'New patient? Create a free account' : 'Already registered? Sign in instead'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
