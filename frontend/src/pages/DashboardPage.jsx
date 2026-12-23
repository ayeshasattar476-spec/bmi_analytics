import { useEffect, useState } from "react";
import { AlertCircle, Database, Filter } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiClient } from "../api/client";
import DatasetUploader from "../components/DatasetUploader";
import {
  CATEGORY_COLORS,
  PROFILE_COLORS,
  SHORT_CATEGORY_LABELS,
} from "../utils/constants";

const TOOLTIP_STYLE = {
  borderRadius: 6,
  borderColor: "#cbd5e1",
  fontSize: 12,
  boxShadow: "0 2px 6px rgba(15, 23, 42, 0.08)",
};

export default function DashboardPage({ datasetStatus, onDatasetUpdated }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showSchema, setShowSchema] = useState(false);

  const fetchAnalytics = async (cat) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getDashboardAnalytics(cat);
      setAnalytics(data);
    } catch (err) {
      setError(err.message || "Failed to load dashboard analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(selectedCategory);
  }, [selectedCategory, datasetStatus?.dataset_id, datasetStatus?.loaded]);

  const chartCategories = (analytics?.category_distribution || []).map((item) => ({
    ...item,
    shortName: SHORT_CATEGORY_LABELS[item.category] || item.display_name,
  }));

  const radarData = (() => {
    if (!chartCategories.length) return [];
    const target =
      selectedCategory !== "All"
        ? chartCategories.find((c) => c.category === selectedCategory)
        : chartCategories.find((c) => c.category === "Obesity_Type_I");
    const normal = chartCategories.find((c) => c.category === "Normal_Weight");
    const ob3 = chartCategories.find((c) => c.category === "Obesity_Type_III");

    const metrics = [
      { metric: "Activity (FAF /3)", key: "avg_faf", max: 3 },
      { metric: "Vegetables (FCVC /3)", key: "avg_fcvc", max: 3 },
      { metric: "Water (CH2O /3)", key: "avg_ch2o", max: 3 },
      { metric: "Meals (NCP /4)", key: "avg_ncp", max: 4 },
      { metric: "Screen Time (TUE /2)", key: "avg_tue", max: 2 },
    ];

    return metrics.map((m) => ({
      metric: m.metric,
      NormalWeight: normal ? Number(((normal[m.key] / m.max) * 100).toFixed(1)) : 0,
      SelectedOrOb1: target ? Number(((target[m.key] / m.max) * 100).toFixed(1)) : 0,
      ObesityIII: ob3 ? Number(((ob3[m.key] / m.max) * 100).toFixed(1)) : 0,
    }));
  })();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
            Empirical Dataset Workspace
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Lifestyle &amp; Obesity Category Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Every metric and chart below is computed dynamically from active database records.
          </p>
        </div>

        {analytics?.dataset_loaded && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5">
              <Filter className="h-3.5 w-3.5 text-teal-700" />
              <label htmlFor="category-filter" className="text-xs font-semibold text-slate-600">
                Category:
              </label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-transparent text-xs font-semibold text-navy-900 focus:outline-none"
              >
                <option value="All">All Categories ({analytics.total_records})</option>
                {analytics.category_distribution.map((c) => (
                  <option key={c.category} value={c.category}>
                    {c.display_name} ({c.count})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowSchema((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Database className="h-3.5 w-3.5 text-teal-700" />
              {showSchema ? "Hide Schema" : `${datasetStatus?.columns?.length || 17} Columns`}
            </button>
          </div>
        )}
      </div>

      {/* Dataset Toolbar */}
      <div className="mt-5">
        <DatasetUploader
          datasetStatus={datasetStatus}
          onDatasetUpdated={async () => {
            await onDatasetUpdated();
            await fetchAnalytics(selectedCategory);
          }}
        />
      </div>

      {/* CSV Schema & Data Types Drawer */}
      {showSchema && datasetStatus?.loaded && (
        <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 bg-white animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-navy-900">
              Detected CSV Columns &amp; Data Types ({datasetStatus.columns.length})
            </h2>
            <span className="font-mono text-[11px] text-slate-500">{datasetStatus.filename}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50/60 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2">Column</th>
                  <th className="px-4 py-2">Detected Type</th>
                  <th className="px-4 py-2">Meaning</th>
                  <th className="px-4 py-2">Sample Values</th>
                  <th className="px-4 py-2">Nulls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {datasetStatus.columns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2 font-mono font-semibold text-navy-900">{col.name}</td>
                    <td className="px-4 py-2 text-teal-700">{col.detected_type}</td>
                    <td className="px-4 py-2 text-slate-600">{col.description}</td>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-500">
                      {col.sample_values.join(", ")}
                    </td>
                    <td className="px-4 py-2 font-mono tabular-nums text-slate-600">
                      {col.null_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="mt-6 h-24 animate-pulse rounded-lg border border-slate-200 bg-white" />
      ) : !analytics?.dataset_loaded ? (
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center">
          <Database className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 font-display text-base font-semibold text-navy-900">
            Dataset Not Loaded
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600">
            Upload a UCI-format CSV file above or click &ldquo;Load Official CSV&rdquo; to populate
            category counts, lifestyle metrics, and charts.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {/* Unified 6-column Precision Metric Strip */}
          <div className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
            {[
              {
                label: "Total Records",
                value: analytics.total_records.toLocaleString(),
                sub:
                  selectedCategory === "All"
                    ? "Full cohort"
                    : `Filter: ${analytics.filtered_records.toLocaleString()}`,
              },
              {
                label: "Weight Classes",
                value: analytics.category_distribution.length,
                sub: `Mean BMI ${analytics.avg_bmi.toFixed(1)}`,
              },
              {
                label: "Mean Activity (FAF)",
                value: analytics.avg_faf.toFixed(2),
                sub: "Scale 0.0 – 3.0",
              },
              {
                label: "Mean Screen (TUE)",
                value: analytics.avg_tue.toFixed(2),
                sub: "Scale 0.0 – 2.0",
              },
              {
                label: "High-Calorie (FAVC)",
                value: `${analytics.favc_yes_percentage.toFixed(1)}%`,
                sub: "Report frequent intake",
              },
              {
                label: "Mean Veg (FCVC)",
                value: analytics.avg_fcvc.toFixed(2),
                sub: `CH2O ${analytics.avg_ch2o.toFixed(2)} · NCP ${analytics.avg_ncp.toFixed(2)}`,
              },
            ].map((kpi) => (
              <div key={kpi.label} className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {kpi.label}
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold text-navy-900 tabular-nums">
                  {kpi.value}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Row 1: Category Distribution + Lifestyle Profile Distribution */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Obesity Category Distribution
                </h2>
                <p className="text-xs text-slate-500">
                  Individual count per NObeyesdad category (N = {analytics.total_records.toLocaleString()})
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartCategories}
                    margin={{ top: 8, right: 12, left: -14, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#475569" }}
                      interval={0}
                      angle={-16}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                    <Tooltip
                      formatter={(val, _name, props) => [
                        `${val} records (${props.payload.percentage}%)`,
                        props.payload.display_name,
                      ]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                      {chartCategories.map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={
                            selectedCategory === "All" || selectedCategory === entry.category
                              ? CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
                              : "#cbd5e1"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Lifestyle Profile Distribution
                </h2>
                <p className="text-xs text-slate-500">
                  Active selection:{" "}
                  {selectedCategory === "All"
                    ? "All categories"
                    : SHORT_CATEGORY_LABELS[selectedCategory] || selectedCategory}{" "}
                  (n = {analytics.filtered_records.toLocaleString()})
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.profile_distribution}
                      dataKey="count"
                      nameKey="profile"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {analytics.profile_distribution.map((entry) => (
                        <Cell
                          key={entry.profile}
                          fill={PROFILE_COLORS[entry.profile] || "#64748b"}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val, name, props) => [
                        `${val} (${props.payload.percentage}%)`,
                        name,
                      ]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                {analytics.profile_distribution.map((p) => (
                  <div
                    key={p.profile}
                    className="flex items-center justify-between py-1.5 text-xs text-slate-700"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: PROFILE_COLORS[p.profile] || "#64748b" }}
                      />
                      {p.profile}
                    </span>
                    <span className="font-mono font-semibold text-navy-900 tabular-nums">
                      {p.count.toLocaleString()} ({p.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Row 2: Physical Activity + Screen Time */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Physical Activity (FAF) Across Categories
                </h2>
                <p className="text-xs text-slate-500">
                  Mean FAF score (0–3) vs. within-category Higher-activity profile share (%)
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartCategories}
                    margin={{ top: 8, right: 12, left: -14, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#475569" }}
                      interval={0}
                      angle={-16}
                      textAnchor="end"
                    />
                    <YAxis yAxisId="left" domain={[0, 3]} tick={{ fontSize: 11, fill: "#475569" }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: "#475569" }}
                      unit="%"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      yAxisId="left"
                      dataKey="avg_faf"
                      name="Mean FAF (0–3)"
                      fill="#0d9488"
                      radius={[3, 3, 0, 0]}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="higher_activity_pct"
                      name="Higher-activity %"
                      stroke="#0f2942"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Screen-Time Patterns (TUE) Across Categories
                </h2>
                <p className="text-xs text-slate-500">
                  Mean technology usage indicator (0–2) and within-category standard deviation
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartCategories}
                    margin={{ top: 8, right: 12, left: -14, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#475569" }}
                      interval={0}
                      angle={-16}
                      textAnchor="end"
                    />
                    <YAxis domain={[0, 2]} tick={{ fontSize: 11, fill: "#475569" }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      dataKey="avg_tue"
                      name="Mean TUE (0–2)"
                      fill="#1e4d78"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="std_tue"
                      name="Std Dev"
                      fill="#94a3b8"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Row 3: Dietary Comparison + Category Radar */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Dietary Habits Comparison Across Categories
                </h2>
                <p className="text-xs text-slate-500">
                  Vegetables (FCVC), water (CH2O), main meals (NCP), and FAVC %
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartCategories}
                    margin={{ top: 8, right: 12, left: -14, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#475569" }}
                      interval={0}
                      angle={-16}
                      textAnchor="end"
                    />
                    <YAxis yAxisId="left" domain={[0, 4]} tick={{ fontSize: 11, fill: "#475569" }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: "#475569" }}
                      unit="%"
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="avg_fcvc" name="Vegetables (FCVC)" fill="#16a34a" radius={[2, 2, 0, 0]} />
                    <Bar yAxisId="left" dataKey="avg_ch2o" name="Water (CH2O)" fill="#0d9488" radius={[2, 2, 0, 0]} />
                    <Bar yAxisId="left" dataKey="avg_ncp" name="Meals (NCP)" fill="#64748b" radius={[2, 2, 0, 0]} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="favc_yes_pct"
                      name="FAVC %"
                      stroke="#d97706"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Category-Wise Multi-Factor Radar
                </h2>
                <p className="text-xs text-slate-500">
                  Normalized (% of scale maximum) behavioral signature
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: "#334155" }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                    <Radar
                      name="Normal Weight"
                      dataKey="NormalWeight"
                      stroke="#16a34a"
                      fill="#16a34a"
                      fillOpacity={0.16}
                    />
                    <Radar
                      name={
                        selectedCategory !== "All"
                          ? SHORT_CATEGORY_LABELS[selectedCategory] || selectedCategory
                          : "Obesity Class I"
                      }
                      dataKey="SelectedOrOb1"
                      stroke="#0d9488"
                      fill="#0d9488"
                      fillOpacity={0.16}
                    />
                    <Radar
                      name="Obesity Class III"
                      dataKey="ObesityIII"
                      stroke="#0f2942"
                      fill="#0f2942"
                      fillOpacity={0.12}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Row 4: Snacking (CAEC) + Category Summary Table */}
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Eating Between Meals (CAEC)
                </h2>
                <p className="text-xs text-slate-500">
                  Cohort share (n = {analytics.filtered_records.toLocaleString()})
                </p>
              </div>
              <div className="mt-4 space-y-3.5">
                {analytics.caec_distribution.map((item) => (
                  <div key={item.level}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {item.level === "no" ? "No snacking" : item.level}
                      </span>
                      <span className="font-mono font-semibold text-navy-900 tabular-nums">
                        {item.count.toLocaleString()} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-teal-600 transition-all duration-300"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-8">
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-3">
                <h2 className="font-display text-sm font-bold text-navy-900">
                  Category-Wise Summary Metrics
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Category</th>
                      <th className="px-3 py-2.5">n</th>
                      <th className="px-3 py-2.5">BMI</th>
                      <th className="px-3 py-2.5">FAF</th>
                      <th className="px-3 py-2.5">FCVC</th>
                      <th className="px-3 py-2.5">TUE</th>
                      <th className="px-3 py-2.5">FAVC %</th>
                      <th className="px-4 py-2.5">Higher / Mixed / Lower</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px] tabular-nums">
                    {analytics.category_distribution.map((row) => (
                      <tr
                        key={row.category}
                        className={
                          selectedCategory === row.category
                            ? "bg-teal-50/50"
                            : "hover:bg-slate-50/70"
                        }
                      >
                        <td className="px-4 py-2.5 font-sans text-xs font-semibold text-navy-900">
                          {row.display_name}
                        </td>
                        <td className="px-3 py-2.5">{row.count}</td>
                        <td className="px-3 py-2.5">{row.avg_bmi.toFixed(1)}</td>
                        <td className="px-3 py-2.5">{row.avg_faf.toFixed(2)}</td>
                        <td className="px-3 py-2.5">{row.avg_fcvc.toFixed(2)}</td>
                        <td className="px-3 py-2.5">{row.avg_tue.toFixed(2)}</td>
                        <td className="px-3 py-2.5">{row.favc_yes_pct.toFixed(1)}%</td>
                        <td className="px-4 py-2.5">
                          <span className="font-semibold text-sage-700">
                            {row.higher_activity_pct}%
                          </span>{" "}
                          /{" "}
                          <span className="font-semibold text-teal-700">
                            {row.mixed_profile_pct}%
                          </span>{" "}
                          /{" "}
                          <span className="font-semibold text-navy-900">
                            {row.lower_activity_pct}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
