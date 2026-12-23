import { useCallback, useEffect, useState } from "react";
import { apiClient } from "./api/client";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import AboutPage from "./pages/AboutPage";
import BmiCalculatorPage from "./pages/BmiCalculatorPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import LifestyleAnalysisPage from "./pages/LifestyleAnalysisPage";
import ResearchInsightsPage from "./pages/ResearchInsightsPage";

const VALID_PAGES = new Set(["home", "bmi", "lifestyle", "dashboard", "insights", "about"]);

function getPageFromHash() {
  const hash = window.location.hash.replace("#", "").trim();
  return VALID_PAGES.has(hash) ? hash : "home";
}

export default function App() {
  const [activePage, setActivePage] = useState(getPageFromHash);
  const [datasetStatus, setDatasetStatus] = useState(null);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [backendError, setBackendError] = useState(null);

  const refreshDatasetStatus = useCallback(async () => {
    try {
      const [status, dash] = await Promise.all([
        apiClient.getDatasetStatus(),
        apiClient.getDashboardAnalytics("All"),
      ]);
      setDatasetStatus(status);
      setDashboardSummary(dash);
      setBackendError(null);
    } catch (err) {
      setBackendError(
        err.message || "Unable to connect to the analytics backend API at /api."
      );
    }
  }, []);

  useEffect(() => {
    refreshDatasetStatus();
  }, [refreshDatasetStatus]);

  useEffect(() => {
    const onHashChange = () => setActivePage(getPageFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (pageId) => {
    if (!VALID_PAGES.has(pageId)) return;
    window.location.hash = pageId;
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar
        activePage={activePage}
        onNavigate={navigate}
        datasetRecordCount={datasetStatus?.loaded ? datasetStatus.row_count : 0}
      />

      {backendError && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900">
          Backend API status: {backendError} Make sure FastAPI is running on port 8000.
        </div>
      )}

      <main className="flex-1">
        {activePage === "home" && (
          <HomePage
            onNavigate={navigate}
            datasetStatus={datasetStatus}
            dashboardSummary={dashboardSummary}
          />
        )}
        {activePage === "bmi" && <BmiCalculatorPage />}
        {activePage === "lifestyle" && <LifestyleAnalysisPage />}
        {activePage === "dashboard" && (
          <DashboardPage
            datasetStatus={datasetStatus}
            onDatasetUpdated={refreshDatasetStatus}
          />
        )}
        {activePage === "insights" && <ResearchInsightsPage datasetStatus={datasetStatus} />}
        {activePage === "about" && <AboutPage datasetStatus={datasetStatus} />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
