import { useEffect, useState } from "react";
import { AlertCircle, Play, RotateCcw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiClient } from "../api/client";

const EXPERIMENTS = [
  {
    num: "01",
    title: "Category Analysis",
    focus: "Anthropometric Stratification & Class Balance",
    description:
      "Evaluates sample counts, mean BMI, and class balance across all seven UCI obesity categories from Insufficient Weight through Obesity Class III.",
  },
  {
    num: "02",
    title: "Lifestyle Variation",
    focus: "Within-Category Behavioral Spread",
    description:
      "Quantifies standard deviation inside each individual BMI category, confirming that identical BMI classes encompass diverse activity and screen-time routines.",
  },
  {
    num: "03",
    title: "Profile Identification",
    focus: "Rule-Based Descriptive Behavioral Grouping",
    description:
      "Classifies records into Higher-activity, Mixed, and Lower-activity descriptive profiles using transparent, configurable thresholds across FAF, TUE, FCVC, and FAVC.",
  },
  {
    num: "04",
    title: "Category Comparison",
    focus: "Cross-Category Dietary & Activity Contrasts",
    description:
      "Compares average physical activity (FAF), vegetable frequency (FCVC), high-calorie food prevalence (FAVC), and technology usage (TUE) across weight classes.",
  },
  {
    num: "05",
    title: "Threshold Testing",
    focus: "Sensitivity Analysis of Profile Cutoffs",
    description:
      "Measures how tightening or relaxing activity and screen-time boundaries shifts profile shares across the real dataset.",
  },
];

export default function ResearchInsightsPage({ datasetStatus }) {
  const [insights, setInsights] = useState(null);
  const [thresholds, setThresholds] = useState({
    higher_activity_min_faf: 1.5,
    higher_activity_max_tue: 1.0,
    higher_activity_min_fcvc: 2.0,
    lower_activity_max_faf: 0.75,
    lower_activity_min_tue: 1.0,
    lower_activity_include_favc: true,
  });
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState(null);

  const loadInsights = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getResearchInsights();
      setInsights(data);
      if (data.default_thresholds) {
        setThresholds(data.default_thresholds);
      }
      if (data.dataset_loaded) {
        const baselineTest = await apiClient.runThresholdTest(data.default_thresholds, "All");
        setTestResult(baselineTest);
      } else {
        setTestResult(null);
      }
    } catch (err) {
      setError(err.message || "Failed to load research insights.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, [datasetStatus?.dataset_id, datasetStatus?.loaded]);

  const handleRunThresholdTest = async (e) => {
    e.preventDefault();
    setError(null);
    if (thresholds.lower_activity_max_faf >= thresholds.higher_activity_min_faf) {
      setError("Lower-activity max FAF must be strictly less than Higher-activity min FAF.");
      return;
    }

    setTesting(true);
    try {
      const res = await apiClient.runThresholdTest(thresholds, "All");
      setTestResult(res);
    } catch (err) {
      setError(err.message || "Threshold test failed.");
    } finally {
      setTesting(false);
    }
  };

  const handleResetThresholds = async () => {
    if (!insights?.default_thresholds) return;
    setThresholds(insights.default_thresholds);
    setTesting(true);
    setError(null);
    try {
      const res = await apiClient.runThresholdTest(insights.default_thresholds, "All");
      setTestResult(res);
    } catch (err) {
      setError(err.message || "Failed to reset thresholds.");
    } finally {
      setTesting(false);
    }
  };

  const renderExperimentMetric = (num) => {
    if (!insights?.dataset_loaded) {
      return "Load the UCI dataset on the Dashboard to compute live empirical metrics.";
    }
    const v = insights.variation_summary;
    const h = insights.comparison_highlights;
    switch (num) {
      case "01":
        return `${insights.category_analysis.length} classes across ${insights.total_records.toLocaleString()} records.`;
      case "02":
        return `Overall FAF ${v.overall_faf_mean} (±${v.overall_faf_std}); widest spread in ${v.most_varied_faf_category} (±${v.most_varied_faf_std}).`;
      case "03":
        return insights.profile_summary
          .map((p) => `${p.profile.replace(" profile", "")}: ${p.percentage}%`)
          .join("  |  ");
      case "04":
        return `Peak FAF: ${h.highest_activity_category} (${h.highest_activity_avg_faf}) vs. Lowest: ${h.lowest_activity_category} (${h.lowest_activity_avg_faf}).`;
      case "05":
        return testResult
          ? `Active run evaluated ${testResult.total_evaluated.toLocaleString()} rows under current threshold cutoffs.`
          : "Configure cutoffs below to run live sensitivity testing.";
      default:
        return "";
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in">
      <div className="border-b border-slate-200 pb-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
          Experimental Methodology
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          Research Insights &amp; Five Project Experiments
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Structured empirical ledger investigating behavioral patterns within and across UCI
          obesity categories.
        </p>
      </div>

      {/* Architectural Experiment Ledger (clean divided list instead of repetitive floating cards) */}
      <div className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
        {EXPERIMENTS.map((exp) => (
          <div
            key={exp.num}
            className="grid gap-4 p-5 transition-colors hover:bg-slate-50/60 lg:grid-cols-12 lg:items-center"
          >
            <div className="flex items-start gap-3 lg:col-span-3">
              <span className="mt-0.5 rounded bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                EXP {exp.num}
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-navy-900">{exp.title}</h2>
                <p className="text-[11px] font-medium text-teal-700">{exp.focus}</p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 lg:col-span-5">
              {exp.description}
            </p>

            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-navy-900 lg:col-span-4">
              {loading ? "Computing..." : renderExperimentMetric(exp.num)}
            </div>
          </div>
        ))}
      </div>

      {/* Experiment 05 Interactive Workbench */}
      <section className="mt-10 rounded-lg border border-slate-200 bg-white p-6">
        <div className="border-b border-slate-200 pb-4">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            Experiment 05 Console
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-navy-900">
            Interactive Threshold Sensitivity Testing
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Adjust rule boundaries and recalculate descriptive profile shares across the real UCI
            dataset.
          </p>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRunThresholdTest} className="mt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Higher min FAF", "higher_activity_min_faf", 0, 3, 0.25],
              ["Higher max TUE", "higher_activity_max_tue", 0, 2, 0.25],
              ["Higher min FCVC", "higher_activity_min_fcvc", 1, 3, 0.25],
              ["Lower max FAF", "lower_activity_max_faf", 0, 3, 0.25],
              ["Lower min TUE", "lower_activity_min_tue", 0, 2, 0.25],
            ].map(([label, key, min, max, step]) => (
              <div key={key} className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetThresholds}
                disabled={testing || !insights?.dataset_loaded}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Defaults
              </button>
              <button
                type="submit"
                disabled={testing || !insights?.dataset_loaded}
                className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {testing ? "Recalculating..." : "Apply & Test Thresholds"}
              </button>
            </div>
          </div>
        </form>

        {testResult && testResult.total_evaluated > 0 && (
          <div className="mt-6 grid gap-6 border-t border-slate-200 pt-6 lg:grid-cols-12">
            <div className="divide-y divide-slate-200 rounded-md border border-slate-200 lg:col-span-4">
              <div className="bg-slate-50 px-4 py-2.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-navy-900">
                  Cohort Shift (N = {testResult.total_evaluated.toLocaleString()})
                </h3>
              </div>
              {testResult.overall_profiles.map((p, idx) => {
                const baseline = testResult.baseline_profiles?.[idx];
                const diff = baseline ? Number((p.percentage - baseline.percentage).toFixed(2)) : 0;
                return (
                  <div key={p.profile} className="p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
                      <span>{p.profile}</span>
                      <span className="font-mono tabular-nums">
                        {p.count.toLocaleString()} ({p.percentage}%)
                      </span>
                    </div>
                    {baseline && (
                      <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                        Baseline {baseline.percentage}% ({diff >= 0 ? `+${diff}%` : `${diff}%`})
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              <h3 className="mb-3 font-display text-sm font-bold text-navy-900">
                Profile Composition by Obesity Category Under Active Thresholds (%)
              </h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={testResult.category_breakdown}
                    margin={{ top: 8, right: 12, left: -14, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="display_name"
                      tick={{ fontSize: 10, fill: "#475569" }}
                      interval={0}
                      angle={-16}
                      textAnchor="end"
                    />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                    <Tooltip
                      contentStyle={{ borderRadius: 6, borderColor: "#cbd5e1", fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      dataKey="higher_activity_pct"
                      stackId="a"
                      name="Higher-activity %"
                      fill="#16a34a"
                    />
                    <Bar dataKey="mixed_pct" stackId="a" name="Mixed %" fill="#0d9488" />
                    <Bar
                      dataKey="lower_activity_pct"
                      stackId="a"
                      name="Lower-activity %"
                      fill="#0f2942"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
