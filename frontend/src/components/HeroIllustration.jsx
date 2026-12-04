import { SHORT_CATEGORY_LABELS } from "../utils/constants";

export default function HeroIllustration({ datasetCount, categoryDistribution }) {
  const categories = categoryDistribution?.length
    ? categoryDistribution
    : [
        { category: "Insufficient_Weight", count: 0, avg_faf: 0, avg_tue: 0 },
        { category: "Normal_Weight", count: 0, avg_faf: 0, avg_tue: 0 },
        { category: "Overweight_Level_I", count: 0, avg_faf: 0, avg_tue: 0 },
        { category: "Overweight_Level_II", count: 0, avg_faf: 0, avg_tue: 0 },
        { category: "Obesity_Type_I", count: 0, avg_faf: 0, avg_tue: 0 },
        { category: "Obesity_Type_II", count: 0, avg_faf: 0, avg_tue: 0 },
        { category: "Obesity_Type_III", count: 0, avg_faf: 0, avg_tue: 0 },
      ];

  const hasLive = datasetCount > 0 && categoryDistribution?.length > 0;

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      {/* Header strip */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-700">
            Empirical Telemetry Matrix
          </span>
          <h3 className="font-display text-sm font-bold text-navy-900">
            Category &times; Behavioral Snapshot
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-navy-900 tabular-nums">
          <span
            className={`h-1.5 w-1.5 rounded-full ${hasLive ? "bg-sage-600" : "bg-amber-500"}`}
          />
          {hasLive ? `N=${datasetCount.toLocaleString()}` : "Awaiting CSV"}
        </span>
      </div>

      {/* Real category telemetry rows */}
      <div className="divide-y divide-slate-100">
        <div className="grid grid-cols-12 bg-slate-50 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          <span className="col-span-5">Weight Category</span>
          <span className="col-span-2 text-right">n</span>
          <span className="col-span-3 text-right">Mean FAF</span>
          <span className="col-span-2 text-right">TUE</span>
        </div>

        {categories.map((row) => {
          const fafWidth = Math.min(100, Math.round((row.avg_faf / 3) * 100));
          return (
            <div
              key={row.category}
              className="grid grid-cols-12 items-center px-4 py-2 text-xs text-slate-700 tabular-nums"
            >
              <span className="col-span-5 truncate font-medium text-navy-900">
                {SHORT_CATEGORY_LABELS[row.category] || row.category}
              </span>
              <span className="col-span-2 text-right font-mono text-[11px] text-slate-600">
                {hasLive ? row.count : "—"}
              </span>
              <div className="col-span-3 flex items-center justify-end gap-2">
                <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-slate-100 sm:block">
                  <div
                    className="h-full bg-teal-600"
                    style={{ width: `${hasLive ? fafWidth : 0}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-semibold text-teal-800">
                  {hasLive ? row.avg_faf.toFixed(2) : "—"}
                </span>
              </div>
              <span className="col-span-2 text-right font-mono text-[11px] text-slate-600">
                {hasLive ? row.avg_tue.toFixed(2) : "—"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Behavioral dimensions footer */}
      <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5">
        <p className="text-[11px] text-slate-600">
          <span className="font-semibold text-navy-900">7 UCI Indicators:</span>{" "}
          <span className="font-mono text-[10px]">FAF &bull; FAVC &bull; FCVC &bull; TUE &bull; CAEC &bull; CH2O &bull; NCP</span>
        </p>
      </div>
    </div>
  );
}
