import React, { useMemo, useState } from 'react';
import { Calculator, Droplets, HeartPulse, Bot, Send, FileUp, Plus } from 'lucide-react';
import { useLabStore } from '../../store/labStore';

interface HealthToolsViewProps {
  onOpenPrescriptionModal: () => void;
}

export const HealthToolsView: React.FC<HealthToolsViewProps> = ({ onOpenPrescriptionModal }) => {
  const { tests, packages, addToCart, pushToast } = useLabStore();

  // 1. BMI & BMR Calculator State
  const [heightCm, setHeightCm] = useState('172');
  const [weightKg, setWeightKg] = useState('74');
  const [age, setAge] = useState('32');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [activityFactor, setActivityFactor] = useState('1.375');

  const bmiData = useMemo(() => {
    const h = Math.max(100, Number(heightCm) || 170) / 100;
    const w = Math.max(25, Number(weightKg) || 65);
    const a = Math.max(10, Number(age) || 30);
    const bmi = w / (h * h);
    // WHO Asian-Indian BMI cutoffs
    let category = 'Normal Weight';
    let colorClass = 'text-teal-700';
    if (bmi < 18.5) {
      category = 'Underweight';
      colorClass = 'text-sky-700';
    } else if (bmi >= 23 && bmi < 25) {
      category = 'Overweight (Asian-Indian Cutoff)';
      colorClass = 'text-amber-700';
    } else if (bmi >= 25) {
      category = 'Obese (Asian-Indian Cutoff)';
      colorClass = 'text-rose-700';
    }
    const bmrBase = 10 * w + 6.25 * (h * 100) - 5 * a + (gender === 'Male' ? 5 : -161);
    const tdee = Math.round(bmrBase * Number(activityFactor));
    return {
      bmi: bmi.toFixed(1),
      category,
      colorClass,
      bmr: Math.round(bmrBase),
      tdee,
    };
  }, [heightCm, weightKg, age, gender, activityFactor]);

  // 2. Water Intake & Blood Sugar Risk Checker
  const [exerciseMins, setExerciseMins] = useState('30');
  const [familyDiabetes, setFamilyDiabetes] = useState(true);
  const [frequentThirst, setFrequentThirst] = useState(false);
  const [sedentaryJob, setSedentaryJob] = useState(true);
  const [waistElevated, setWaistElevated] = useState(false);

  const wellnessCheck = useMemo(() => {
    const w = Math.max(25, Number(weightKg) || 65);
    const ex = Math.max(0, Number(exerciseMins) || 0);
    const liters = (w * 0.033 + (ex / 30) * 0.35).toFixed(1);
    const glasses = Math.round(Number(liters) / 0.25);

    let score = 0;
    if (Number(age) >= 40) score += 2;
    else if (Number(age) >= 30) score += 1;
    if (Number(bmiData.bmi) >= 25) score += 2;
    else if (Number(bmiData.bmi) >= 23) score += 1;
    if (familyDiabetes) score += 2;
    if (frequentThirst) score += 2;
    if (sedentaryJob) score += 1;
    if (waistElevated) score += 1;

    let riskLabel = 'Low Risk';
    let riskTone = 'text-teal-700';
    if (score >= 6) {
      riskLabel = 'High Metabolic Risk';
      riskTone = 'text-rose-700';
    } else if (score >= 3) {
      riskLabel = 'Moderate Risk';
      riskTone = 'text-amber-700';
    }

    return { liters, glasses, score, riskLabel, riskTone };
  }, [weightKg, exerciseMins, age, bmiData.bmi, familyDiabetes, frequentThirst, sedentaryJob, waistElevated]);

  // 3. AI Health Assistant / Test Suggester
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Ask me what any blood test measures, fasting preparation, or which RESEARCH LAB AND DIAGNOSTIC CENTRE checkup matches your health goals.',
    },
  ]);

  const askAssistant = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || aiLoading) return;
    setAiError('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAiQuery('');
    setAiLoading(true);

    try {
      const catalogSummary = [
        ...packages.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: p.price,
          fastingRequired: p.fastingRequired,
        })),
        ...tests.map((t) => ({
          id: t.id,
          name: t.name,
          category: t.category,
          price: t.price,
          fastingRequired: t.fastingRequired,
        })),
      ];

      const res = await fetch('/api/health-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, catalogSummary }),
      });

      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error ?? 'Unable to reach AI health assistant.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.answer! }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Request failed.';
      setAiError(msg);
      pushToast({ type: 'error', title: 'Health Assistant unavailable', description: msg });
    } finally {
      setAiLoading(false);
    }
  };

  const quickSuggestAdd = (testId: string) => {
    const found = tests.find((t) => t.id === testId);
    if (!found) return;
    addToCart({
      itemId: found.id,
      itemType: 'test',
      name: found.name,
      price: found.price,
      mrp: found.mrp,
      parametersCount: found.parameters.length,
      fastingRequired: found.fastingRequired,
      turnaroundTime: found.turnaroundTime,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-gradient-to-r from-[#073B6B] via-[#0B5A8E] to-[#0D9488] rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-amber-300">Free Preventive Utilities</p>
          <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
            Health Calculators, Prescription Upload & AI Test Guide
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenPrescriptionModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-xl shadow-xs cursor-pointer self-start sm:self-auto transition-colors"
        >
          <FileUp className="w-4 h-4" />
          <span>Upload Doctor Prescription</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calculator 1: BMI & BMR */}
        <div className="lg:col-span-6 bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="h-1.5 w-full bg-gradient-to-r from-sky-600 to-cyan-500" />
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                <Calculator className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">BMI & BMR Metabolic Calculator</h2>
            </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-3 py-2 font-mono-data border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Weight (kg)</label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-3 py-2 font-mono-data border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Age (yrs)</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 font-mono-data border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Male' | 'Female')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-semibold text-slate-700 mb-1">Daily Activity Level</label>
            <select
              value={activityFactor}
              onChange={(e) => setActivityFactor(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="1.2">Sedentary (Desk job, minimal exercise)</option>
              <option value="1.375">Lightly Active (1-3 days/week walk)</option>
              <option value="1.55">Moderately Active (3-5 days/week workout)</option>
              <option value="1.725">Very Active (Daily athletic training)</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <p className="text-[11px] text-slate-500">Your BMI</p>
              <p className="text-2xl font-extrabold font-mono-data text-slate-900">{bmiData.bmi}</p>
              <p className={`text-[11px] font-semibold mt-0.5 ${bmiData.colorClass}`}>{bmiData.category}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Basal Metabolic Rate</p>
              <p className="text-2xl font-extrabold font-mono-data text-slate-900">{bmiData.bmr}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">kcal / day at rest</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Maintenance Calories</p>
              <p className="text-2xl font-extrabold font-mono-data text-sky-900">{bmiData.tdee}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">kcal / day active</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-600">Recommended metabolic screen: Lipid & Thyroid</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => quickSuggestAdd('test-lipid')}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Lipid (₹540)
              </button>
              <button
                type="button"
                onClick={() => quickSuggestAdd('test-thyroid')}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Thyroid (₹450)
              </button>
            </div>
          </div>
          </div>
        </div>

        {/* Calculator 2: Water Intake & Blood Sugar Risk Checker */}
        <div className="lg:col-span-6 bg-white border border-teal-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 to-emerald-500" />
          <div className="p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Hydration & Blood Sugar Risk Checker</h2>
            </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Daily Exercise (Minutes)</label>
              <input
                type="number"
                value={exerciseMins}
                onChange={(e) => setExerciseMins(e.target.value)}
                className="w-full px-3 py-2 font-mono-data border border-slate-300 rounded-lg"
              />
            </div>
            <div className="bg-gradient-to-br from-sky-50 to-cyan-50 border border-sky-200 rounded-xl p-3 flex items-center gap-3">
              <Droplets className="w-6 h-6 text-sky-700 shrink-0" />
              <div>
                <p className="text-[11px] text-sky-900 font-medium">Daily Water Target</p>
                <p className="text-lg font-extrabold font-mono-data text-sky-950">
                  {wellnessCheck.liters} L ({wellnessCheck.glasses} glasses)
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-slate-800">Diabetes Risk Factors (Tick all that apply):</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: 'Family history of diabetes', checked: familyDiabetes, toggle: setFamilyDiabetes },
                { label: 'Frequent thirst or urination', checked: frequentThirst, toggle: setFrequentThirst },
                { label: 'Sedentary desk lifestyle', checked: sedentaryJob, toggle: setSedentaryJob },
                { label: 'Elevated waist circumference', checked: waistElevated, toggle: setWaistElevated },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-teal-50/40"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.toggle(e.target.checked)}
                    className="accent-teal-600"
                  />
                  <span className="text-slate-700">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-r from-teal-50 to-emerald-50/70 border border-teal-200 rounded-xl p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] text-slate-600">
                Assessed Score: <span className="font-mono-data font-bold text-slate-900">{wellnessCheck.score}/10</span>
              </p>
              <p className={`text-base font-bold ${wellnessCheck.riskTone}`}>{wellnessCheck.riskLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => quickSuggestAdd('test-hba1c')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Book HbA1c (₹420)</span>
            </button>
          </div>
          </div>
        </div>
      </div>

      {/* AI Health Assistant / Test Suggester */}
      <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-gradient-to-r from-sky-800 to-teal-700 text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Bot className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">AI Test Explainer & Suggester</h2>
              <p className="text-xs text-sky-100">
                Understand what each blood test measures and get test recommendations in plain language
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              'What does HbA1c measure?',
              'Which tests should I book for constant fatigue?',
              'Do I need fasting for Lipid Profile and CBC?',
              'Difference between Vitamin D and Vitamin B12 tests',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => askAssistant(chip)}
                className="px-3 py-1.5 bg-sky-50 border border-sky-200 hover:bg-sky-700 hover:text-white text-xs font-medium text-sky-900 rounded-lg transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="border border-sky-100 rounded-xl p-4 bg-gradient-to-br from-sky-50/40 to-teal-50/30 space-y-3 max-h-80 overflow-y-auto">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-sky-700 to-teal-600 text-white shadow-xs'
                      : 'bg-white border border-sky-200 text-slate-800 shadow-xs'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="text-xs text-slate-500 font-medium">Reviewing pathology guide...</div>
            )}
            {aiError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {aiError}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(aiQuery);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Ask about a lab test, fasting rules, or symptoms..."
              className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-700"
            />
            <button
              type="submit"
              disabled={aiLoading || !aiQuery.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-800 hover:bg-sky-900 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Ask</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
