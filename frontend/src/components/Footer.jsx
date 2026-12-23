import { UCI_DATASET_URL } from "../utils/constants";

export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-100 pb-6 md:flex-row md:items-start">
          <div className="max-w-md">
            <p className="font-display text-sm font-bold text-navy-900">Lifestyle Analytics</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Research platform for &ldquo;Analyzing Lifestyle Patterns Within Different Obesity
              Categories.&rdquo; Screening categories and rule-based lifestyle profiles are
              analytical indicators, not medical diagnoses.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
            {[
              ["home", "Home"],
              ["bmi", "BMI Calculator"],
              ["lifestyle", "Lifestyle Analysis"],
              ["dashboard", "Dashboard"],
              ["insights", "Research Insights"],
              ["about", "About"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="transition-colors hover:text-navy-900"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-col items-start justify-between gap-2 text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <span>
            Dataset:{" "}
            <a
              href={UCI_DATASET_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-teal-700 hover:underline"
            >
              UCI ML Repository — Estimation of Obesity Levels (#544)
            </a>
          </span>
          <span>FastAPI &bull; SQLAlchemy (SQLite / MySQL) &bull; React &amp; Recharts</span>
        </div>
      </div>
    </footer>
  );
}
