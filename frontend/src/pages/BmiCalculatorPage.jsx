import { useState } from "react";
import { AlertTriangle, Info, RotateCcw } from "lucide-react";
import { apiClient } from "../api/client";
import BmiVisualScale from "../components/BmiVisualScale";

const INITIAL_FORM = {
  height_cm: "172",
  weight_kg: "72",
  age: "24",
  gender: "",
};

const CATEGORY_BADGE_STYLES = {
  Underweight: "bg-sky-50 text-sky-900 border-sky-200",
  "Normal weight": "bg-sage-50 text-sage-900 border-sage-200",
  Overweight: "bg-amber-50 text-amber-900 border-amber-200",
  "Obesity Class I": "bg-orange-50 text-orange-900 border-orange-200",
  "Obesity Class II": "bg-rose-50 text-rose-900 border-rose-200",
  "Obesity Class III": "bg-red-50 text-red-900 border-red-200",
};

export default function BmiCalculatorPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const validateAndSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const height = Number(form.height_cm);
    const weight = Number(form.weight_kg);
    const age = form.age !== "" ? Number(form.age) : null;

    if (!Number.isFinite(height) || height <= 50 || height > 260) {
      setError("Please enter a valid height between 51 cm and 260 cm.");
      return;
    }
    if (!Number.isFinite(weight) || weight <= 15 || weight > 350) {
      setError("Please enter a valid weight between 16 kg and 350 kg.");
      return;
    }
    if (age !== null && (!Number.isInteger(age) || age < 2 || age > 120)) {
      setError("If provided, age must be a whole number between 2 and 120 years.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        height_cm: height,
        weight_kg: weight,
        age,
        gender: form.gender || null,
      };
      const data = await apiClient.calculateBmi(payload);
      setResult(data);
    } catch (err) {
      setError(err.message || "Unable to compute BMI.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setResult(null);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in">
      <div className="border-b border-slate-200 pb-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
          Anthropometric Screening
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          BMI Calculator
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Computes{" "}
          <code className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-navy-900">
            BMI = Weight (kg) / Height (m)²
          </code>{" "}
          with adult screening boundaries and automatic under-20 pediatric percentile guidance.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Intake Panel */}
        <form
          onSubmit={validateAndSubmit}
          className="h-fit rounded-lg border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="border-b border-slate-100 pb-3 font-display text-sm font-bold uppercase tracking-wider text-navy-900">
            Measurement Inputs
          </h2>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="height-cm" className="block text-xs font-semibold text-slate-700">
                Height (cm) <span className="text-rose-600">*</span>
              </label>
              <input
                id="height-cm"
                type="number"
                step="0.1"
                min="51"
                max="260"
                required
                value={form.height_cm}
                onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                placeholder="e.g., 172"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </div>

            <div>
              <label htmlFor="weight-kg" className="block text-xs font-semibold text-slate-700">
                Weight (kg) <span className="text-rose-600">*</span>
              </label>
              <input
                id="weight-kg"
                type="number"
                step="0.1"
                min="16"
                max="350"
                required
                value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                placeholder="e.g., 72"
                className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="age-years" className="block text-xs font-semibold text-slate-700">
                  Age (optional)
                </label>
                <input
                  id="age-years"
                  type="number"
                  min="2"
                  max="120"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  placeholder="e.g., 24"
                  className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
                />
                <p className="mt-1 text-[11px] text-slate-500">Triggers under-20 check</p>
              </div>

              <div>
                <label htmlFor="gender-opt" className="block text-xs font-semibold text-slate-700">
                  Gender (optional)
                </label>
                <select
                  id="gender-opt"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
                >
                  <option value="">Not specified</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center gap-2.5">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
            >
              {loading ? "Calculating..." : "Calculate BMI"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </form>

        {/* Screening Readout + Reference Table */}
        <div className="space-y-6 lg:col-span-7">
          {result ? (
            <div className="rounded-lg border border-slate-200 bg-white p-6 animate-fade-in">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Computed BMI
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-4xl font-bold text-navy-900 tabular-nums">
                      {result.bmi.toFixed(1)}
                    </span>
                    <span className="font-mono text-xs font-medium text-slate-500">kg/m²</span>
                  </div>
                </div>

                <span
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${
                    CATEGORY_BADGE_STYLES[result.category] ||
                    "border-amber-200 bg-amber-50 text-amber-900"
                  }`}
                >
                  {result.category}
                </span>
              </div>

              {result.is_pediatric_or_adolescent && result.age_notice && (
                <div className="mt-5 flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-semibold">Age Under 20: Percentile Assessment Required</p>
                    <p className="mt-1">{result.age_notice}</p>
                  </div>
                </div>
              )}

              <div className="mt-5">
                <BmiVisualScale
                  bmi={result.bmi}
                  markerPercent={result.marker_percent}
                  isPediatric={result.is_pediatric_or_adolescent}
                />
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Screening Interpretation
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {result.explanation}
                </p>
              </div>

              <div className="mt-5 flex items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <p>
                  <span className="font-semibold text-navy-900">Screening Disclaimer:</span>{" "}
                  {result.screening_disclaimer}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
              <p className="font-display text-sm font-semibold text-navy-900">
                Ready for Measurement Input
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
                Enter height and weight to compute BMI, map the value onto the adult reference
                scale, and verify pediatric age rules.
              </p>
            </div>
          )}

          {/* Compact Reference Table */}
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-navy-900">
                Standard Adult BMI Cutoffs (Age 20+)
              </h3>
            </div>
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 text-xs sm:grid-cols-3">
              {[
                ["Underweight", "< 18.5"],
                ["Normal weight", "18.5 – 24.9"],
                ["Overweight", "25.0 – 29.9"],
                ["Obesity Class I", "30.0 – 34.9"],
                ["Obesity Class II", "35.0 – 39.9"],
                ["Obesity Class III", "≥ 40.0"],
              ].map(([cat, range]) => (
                <div key={cat} className="px-4 py-2.5">
                  <div className="font-semibold text-navy-900">{cat}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-600 tabular-nums">
                    {range}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
