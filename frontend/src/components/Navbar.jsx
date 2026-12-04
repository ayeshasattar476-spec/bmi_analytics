import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "bmi", label: "BMI Calculator" },
  { id: "lifestyle", label: "Lifestyle Analysis" },
  { id: "dashboard", label: "Dashboard" },
  { id: "insights", label: "Research Insights" },
  { id: "about", label: "About" },
];

export default function Navbar({ activePage, onNavigate, datasetRecordCount }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          {/* Bespoke clinical telemetry brand mark */}
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="6" fill="#0F2942" />
            <rect x="6" y="15" width="3" height="7" rx="1" fill="#14B8A6" />
            <rect x="11" y="10" width="3" height="12" rx="1" fill="#FFFFFF" />
            <rect x="16" y="7" width="3" height="15" rx="1" fill="#22C55E" />
            <rect x="21" y="12" width="2" height="10" rx="1" fill="#94A3B8" />
          </svg>
          <span className="font-display text-sm font-bold tracking-tight text-navy-900 sm:text-[15px]">
            Lifestyle Analytics
          </span>
        </button>

        {/* Desktop navigation with crisp bottom-border active state */}
        <nav className="hidden h-full items-center gap-1 md:flex" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative flex h-full items-center px-3 text-[13px] font-medium transition-colors ${
                  isActive
                    ? "text-navy-900 font-semibold"
                    : "text-slate-600 hover:text-navy-900"
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-2 bottom-0 h-[2px] bg-navy-900" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleSelect("dashboard")}
            className="hidden items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600/40 hover:bg-teal-50/60 lg:inline-flex"
            title="Inspect dataset analytics"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                datasetRecordCount > 0 ? "bg-sage-600" : "bg-amber-500"
              }`}
            />
            <span className="font-mono text-[11px] tabular-nums">
              {datasetRecordCount > 0
                ? `${datasetRecordCount.toLocaleString()} UCI ROWS`
                : "NO DATASET"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-2.5 md:hidden">
          <nav className="flex flex-col divide-y divide-slate-100" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full py-2.5 text-left text-sm font-medium ${
                    isActive ? "font-semibold text-teal-700" : "text-slate-700"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
