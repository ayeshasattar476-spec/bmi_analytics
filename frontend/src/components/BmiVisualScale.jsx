const SEGMENTS = [
  { label: "Underweight", range: "< 18.5", widthPct: 18.06, color: "bg-sky-500" },
  { label: "Normal", range: "18.5–24.9", widthPct: 18.06, color: "bg-sage-600" },
  { label: "Overweight", range: "25.0–29.9", widthPct: 13.89, color: "bg-amber-500" },
  { label: "Class I", range: "30.0–34.9", widthPct: 13.89, color: "bg-orange-500" },
  { label: "Class II", range: "35.0–39.9", widthPct: 13.89, color: "bg-rose-500" },
  { label: "Class III", range: "40.0+", widthPct: 22.21, color: "bg-red-800" },
];

const BOUNDARY_TICKS = [
  { val: "18.5", leftPct: 18.06 },
  { val: "25.0", leftPct: 36.11 },
  { val: "30.0", leftPct: 50.0 },
  { val: "35.0", leftPct: 63.89 },
  { val: "40.0", leftPct: 77.78 },
];

export default function BmiVisualScale({ bmi, markerPercent, isPediatric }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/80 p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          Adult Screening Scale (kg/m²)
        </span>
        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
          Domain: 12.0 – 48.0
        </span>
      </div>

      {/* Marker readout */}
      <div className="relative h-7">
        <div
          className="absolute bottom-0 -translate-x-1/2 transition-all duration-300"
          style={{ left: `${markerPercent}%` }}
        >
          <div className="flex flex-col items-center">
            <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
              {bmi.toFixed(1)}
            </span>
            <span className="h-2 w-[2px] bg-navy-900" />
          </div>
        </div>
      </div>

      {/* Segmented bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-sm bg-slate-200">
        {SEGMENTS.map((seg) => (
          <div
            key={seg.label}
            style={{ width: `${seg.widthPct}%` }}
            className={`${seg.color} border-r border-white/60 last:border-r-0`}
            title={`${seg.label}: ${seg.range}`}
          />
        ))}
      </div>

      {/* Exact boundary ticks */}
      <div className="relative mt-1 hidden h-4 sm:block">
        {BOUNDARY_TICKS.map((t) => (
          <span
            key={t.val}
            className="absolute -translate-x-1/2 font-mono text-[10px] text-slate-500 tabular-nums"
            style={{ left: `${t.leftPct}%` }}
          >
            {t.val}
          </span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px] text-slate-600 sm:grid-cols-6">
        {SEGMENTS.map((seg) => (
          <div key={seg.label} className="text-center">
            <div className="font-medium text-navy-900">{seg.label}</div>
            <div className="font-mono text-[10px] text-slate-500 tabular-nums">{seg.range}</div>
          </div>
        ))}
      </div>

      {isPediatric && (
        <p className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Adult thresholds above are shown for scale context only and do not apply under age 20.
        </p>
      )}
    </div>
  );
}
