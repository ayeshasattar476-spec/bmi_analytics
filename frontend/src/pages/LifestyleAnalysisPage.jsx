import { useEffect, useState } from "react";
import { AlertCircle, Info, RotateCcw, Sliders } from "lucide-react";
import { apiClient } from "../api/client";

const DEFAULT_INPUTS = {
  faf: 1.5,
  favc: "yes",
  fcvc: 2.5,
  tue: 1.0,
  caec: "Sometimes",
  ch2o: 2.0,
  ncp: 3.0,
};

const PROFILE_BADGES = {
  "Higher-activity profile": "border-sage-300 bg-sage-50 text-sage-900",
  "Mixed profile": "border-teal-300 bg-teal-50 text-teal-900",
  "Lower-activity profile": "border-amber-300 bg-amber-50 text-amber-900",
};

export default function LifestyleAnalysisPage() {
  const [inputs, setInputs] = useState(DEFAULT_INPUTS);
  const [thresholds, setThresholds] = useState({
    higher_activity_min_faf: 1.5,
    higher_activity_max_tue: 1.0,
    higher_activity_min_fcvc: 2.0,
    lower_activity_max_faf: 0.75,
    lower_activity_min_tue: 1.0,
    lower_activity_include_favc: true,
  });
  const [showThresholdConfig, setShowThresholdConfig] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiClient
      .getDefaultThresholds()
      .then((t) => setThresholds(t))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (thresholds.lower_activity_max_faf >= thresholds.higher_activity_min_faf) {
      setError(
        "Threshold configuration invalid: Lower-activity max FAF must be strictly less than Higher-activity min FAF."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.analyzeLifestyle({
        ...inputs,
        thresholds,
      });
      setResult(response);
    } catch (err) {
      setError(err.message || "Unable to analyze lifestyle inputs.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setInputs(DEFAULT_INPUTS);
    setResult(null);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
            7-Factor Behavioral Intake
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Lifestyle Analysis
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Assesses physical activity, dietary composition, hydration, meal frequency, and device
            screen time using transparent, configurable project thresholds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowThresholdConfig((prev) => !prev)}
          className="inline-flex items-center gap-2 self-start rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
        >
          <Sliders className="h-3.5 w-3.5 text-teal-700" />
          {showThresholdConfig ? "Hide Threshold Rules" : "Configure Thresholds"}
        </button>
      </div>

      {showThresholdConfig && (
        <div className="mt-6 rounded-lg border border-teal-200 bg-teal-50/40 p-5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-navy-900">
                Configurable Descriptive Profile Rules
              </h2>
              <p className="text-xs text-slate-600">
                Adjust boundaries to inspect how Higher-activity, Mixed, and Lower-activity
                profiles are assigned.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-navy-900">
              <input
                type="checkbox"
                checked={thresholds.lower_activity_include_favc}
                onChange={(e) =>
                  setThresholds({ ...thresholds, lower_activity_include_favc: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-600"
              />
              Include FAVC = yes in Lower-activity trigger
            </label>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Higher min FAF", "higher_activity_min_faf", 0, 3, 0.25],
              ["Higher max TUE", "higher_activity_max_tue", 0, 2, 0.25],
              ["Higher min FCVC", "higher_activity_min_fcvc", 1, 3, 0.25],
              ["Lower max FAF", "lower_activity_max_faf", 0, 3, 0.25],
              ["Lower min TUE", "lower_activity_min_tue", 0, 2, 0.25],
            ].map(([label, key, min, max, step]) => (
              <div key={key} className="rounded-md border border-slate-200 bg-white p-3">
                <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>{label}</span>
                  <span className="font-mono text-teal-700 tabular-nums">
                    {Number(thresholds[key]).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={thresholds[key]}
                  onChange={(e) =>
                    setThresholds({ ...thresholds, [key]: parseFloat(e.target.value) })
                  }
                  className="mt-2.5 w-full"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Structured Questionnaire */}
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-6"
        >
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            I. Physical Activity &amp; Screen Exposure
          </p>

          <div className="mt-4 space-y-5 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="faf-slider">1. Physical Activity Frequency (FAF)</label>
                <span className="font-mono text-navy-900 tabular-nums">
                  {inputs.faf.toFixed(1)} / 3.0
                </span>
              </div>
              <input
                id="faf-slider"
                type="range"
                min="0"
                max="3"
                step="0.5"
                value={inputs.faf}
                onChange={(e) => setInputs({ ...inputs, faf: parseFloat(e.target.value) })}
                className="mt-2.5 w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>0 (None)</span>
                <span>1 (1–2 days)</span>
                <span>2 (2–4 days)</span>
                <span>3 (4–5+ days/wk)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="tue-slider">4. Technology &amp; Screen Usage Time (TUE)</label>
                <span className="font-mono text-teal-800 tabular-nums">
                  {inputs.tue.toFixed(2)} / 2.0
                </span>
              </div>
              <input
                id="tue-slider"
                type="range"
                min="0"
                max="2"
                step="0.25"
                value={inputs.tue}
                onChange={(e) => setInputs({ ...inputs, tue: parseFloat(e.target.value) })}
                className="mt-2.5 w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>0 (0–2 hrs/day)</span>
                <span>1 (3–5 hrs/day)</span>
                <span>2 (&gt;5 hrs/day)</span>
              </div>
            </div>
          </div>

          <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            II. Dietary Habits, Hydration &amp; Meal Rhythm
          </p>

          <div className="mt-4 space-y-5">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                2. Frequent High-Calorie Food Consumption (FAVC)
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {[
                  ["yes", "Yes (Frequent)"],
                  ["no", "No (Infrequent)"],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setInputs({ ...inputs, favc: val })}
                    className={`rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                      inputs.favc === val
                        ? "border-navy-900 bg-navy-900 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="fcvc-slider">3. Vegetable Consumption Frequency (FCVC)</label>
                <span className="font-mono text-sage-800 tabular-nums">
                  {inputs.fcvc.toFixed(1)} / 3.0
                </span>
              </div>
              <input
                id="fcvc-slider"
                type="range"
                min="1"
                max="3"
                step="0.5"
                value={inputs.fcvc}
                onChange={(e) => setInputs({ ...inputs, fcvc: parseFloat(e.target.value) })}
                className="mt-2.5 w-full"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>1 (Never)</span>
                <span>2 (Sometimes)</span>
                <span>3 (Always)</span>
              </div>
            </div>

            <div>
              <label htmlFor="caec-select" className="block text-xs font-semibold text-slate-700">
                5. Eating Between Meals (CAEC)
              </label>
              <select
                id="caec-select"
                value={inputs.caec}
                onChange={(e) => setInputs({ ...inputs, caec: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
              >
                <option value="no">No</option>
                <option value="Sometimes">Sometimes</option>
                <option value="Frequently">Frequently</option>
                <option value="Always">Always</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ch2o-select" className="block text-xs font-semibold text-slate-700">
                  6. Daily Water Consumption (CH2O)
                </label>
                <select
                  id="ch2o-select"
                  value={inputs.ch2o}
                  onChange={(e) => setInputs({ ...inputs, ch2o: parseFloat(e.target.value) })}
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
                >
                  <option value={1}>&lt; 1 Liter (1.0)</option>
                  <option value={2}>1 – 2 Liters (2.0)</option>
                  <option value={3}>&gt; 2 Liters (3.0)</option>
                </select>
              </div>

              <div>
                <label htmlFor="ncp-select" className="block text-xs font-semibold text-slate-700">
                  7. Number of Main Meals (NCP)
                </label>
                <select
                  id="ncp-select"
                  value={inputs.ncp}
                  onChange={(e) => setInputs({ ...inputs, ncp: parseFloat(e.target.value) })}
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 focus:border-navy-900 focus:outline-none focus:ring-1 focus:ring-navy-900"
                >
                  <option value={1}>1 Meal (1.0)</option>
                  <option value={2}>2 Meals (2.0)</option>
                  <option value={3}>3 Meals (3.0)</option>
                  <option value={4}>4+ Meals (4.0)</option>
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 flex items-center gap-2.5">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-md bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
            >
              {loading ? "Evaluating..." : "Generate Lifestyle Profile"}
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

        {/* Behavioral Dossier Readout (unified hairline dossier instead of 4 stacked boxes) */}
        <div className="lg:col-span-6">
          {result ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white animate-fade-in">
              <div className="border-b border-slate-200 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Descriptive Profile Classification
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-navy-900">
                      {result.profile}
                    </h3>
                  </div>
                  <span
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                      PROFILE_BADGES[result.profile] || "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    Rule-Based Grouping
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  {result.lifestyle_summary}
                </p>

                <p className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-navy-900">Threshold Evaluation: </span>
                  {result.profile_rationale}
                </p>
              </div>

              <div className="divide-y divide-slate-200">
                {[
                  result.physical_activity_observations,
                  result.dietary_habit_observations,
                  result.screen_time_observations,
                ].map((obs) => (
                  <div key={obs.domain} className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-navy-900">{obs.domain}</h4>
                      <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-800">
                        {obs.level}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{obs.summary}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2.5 border-t border-slate-200 bg-amber-50/60 p-4 text-xs leading-relaxed text-amber-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <p>{result.non_diagnostic_disclaimer}</p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="font-display text-sm font-semibold text-navy-900">
                Awaiting Questionnaire Submission
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
                Submit the seven behavioral inputs to inspect activity, dietary, and screen-time
                observations alongside the active rule-based profile.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
