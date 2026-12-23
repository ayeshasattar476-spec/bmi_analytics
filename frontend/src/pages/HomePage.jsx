import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import HeroIllustration from "../components/HeroIllustration";

export default function HomePage({ onNavigate, datasetStatus, dashboardSummary }) {
  const totalRecords = datasetStatus?.loaded ? datasetStatus.row_count : 0;
  const categoryCount = dashboardSummary?.category_distribution?.length || 7;

  return (
    <div className="animate-fade-in">
      {/* Editorial Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
              University Research &bull; Behavioral Epidemiology
            </p>

            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl lg:leading-[1.14]">
              Understanding BMI Beyond the Numbers
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              Explore how dietary habits, physical activity, and daily routines vary across
              different BMI-related obesity categories.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("bmi")}
                className="inline-flex items-center gap-2 rounded-md bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
              >
                Explore Your BMI
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate("dashboard")}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-slate-50"
              >
                Explore Lifestyle Data
              </button>
            </div>

            {/* Unified hairline baseline strip */}
            <div className="mt-9 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200 py-4">
              <div className="pr-4">
                <p className="font-display text-2xl font-bold text-navy-900 tabular-nums">
                  {totalRecords > 0 ? totalRecords.toLocaleString() : "—"}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">UCI Records</p>
              </div>
              <div className="px-4">
                <p className="font-display text-2xl font-bold text-navy-900 tabular-nums">
                  {categoryCount}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">BMI Classes</p>
              </div>
              <div className="pl-4">
                <p className="font-display text-2xl font-bold text-navy-900 tabular-nums">7</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">Lifestyle Factors</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroIllustration
              datasetCount={totalRecords}
              categoryDistribution={dashboardSummary?.category_distribution}
            />
          </div>
        </div>
      </section>

      {/* Editorial Rationale (no repetitive card box, clean typographic split) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 border-b border-slate-200 pb-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-teal-700">
              Analytical Premise
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-navy-900 sm:text-2xl">
              Why BMI Alone Cannot Explain an Individual&rsquo;s Lifestyle
            </h2>
          </div>

          <div className="grid gap-6 text-sm leading-relaxed text-slate-600 sm:grid-cols-2 lg:col-span-8">
            <p>
              Body Mass Index compresses height and weight into a single screening index. While
              useful for population stratification, two individuals assigned to the exact same
              weight category frequently maintain contrasting weekly exercise habits, vegetable
              consumption, hydration routines, and recreational screen exposure.
            </p>
            <p>
              By decomposing each UCI obesity category across physical activity (FAF), high-calorie
              intake (FAVC), vegetable frequency (FCVC), technology usage (TUE), snacking (CAEC),
              water intake (CH2O), and main meals (NCP), this platform surfaces behavioral variation
              both <span className="font-semibold text-navy-900">within</span> and{" "}
              <span className="font-semibold text-navy-900">across</span> weight classes.
            </p>
          </div>
        </div>

        {/* Architectural Module Directory (clean hairline index instead of 4 identical cards) */}
        <div className="py-10">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Platform Modules
          </p>

          <div className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {[
              {
                id: "bmi",
                code: "01",
                title: "BMI Screening Calculator",
                desc: "Calculate adult BMI with proportional scale bands, explicit screening disclaimers, and automatic under-20 pediatric percentile guidance.",
                cta: "Launch Calculator",
              },
              {
                id: "lifestyle",
                code: "02",
                title: "7-Factor Lifestyle Questionnaire",
                desc: "Inspect physical activity, dietary composition, hydration, and screen-time patterns under transparent, configurable profile thresholds.",
                cta: "Run Assessment",
              },
              {
                id: "dashboard",
                code: "03",
                title: "Empirical Analytics Dashboard",
                desc: "Filter real UCI records by category, inspect all 17 detected CSV column types, upload custom CSVs, and explore 6 synchronized charts.",
                cta: "Open Dashboard",
              },
              {
                id: "insights",
                code: "04",
                title: "Research Insights & Threshold Testing",
                desc: "Review all five structured experiments and run live threshold sensitivity analyses across the active dataset.",
                cta: "Inspect Experiments",
              },
            ].map((item) => (
              <div
                key={item.id}
                className="grid items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50/80 md:grid-cols-12"
              >
                <div className="flex items-center gap-3 md:col-span-4">
                  <span className="font-mono text-xs font-semibold text-teal-700">{item.code}</span>
                  <h3 className="font-display text-sm font-bold text-navy-900">{item.title}</h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 md:col-span-6">{item.desc}</p>
                <div className="md:col-span-2 md:text-right">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-teal-700"
                  >
                    {item.cta}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
          <p>
            <span className="font-semibold text-navy-900">Analytical Scope:</span> All metrics on
            this site are derived directly from the UCI Obesity Dataset or user-uploaded CSV files.
            Screening bands and descriptive lifestyle profiles are non-diagnostic research tools.
          </p>
        </div>
      </section>
    </div>
  );
}
