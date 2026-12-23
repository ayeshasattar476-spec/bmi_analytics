import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Database, RefreshCw, Trash2, Upload } from "lucide-react";
import { apiClient } from "../api/client";

export default function DatasetUploader({ datasetStatus, onDatasetUpdated }) {
  const fileInputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await apiClient.uploadDatasetCsv(file);
      setFeedback(
        `Imported ${updated.row_count.toLocaleString()} validated records from "${updated.filename}".`
      );
      await onDatasetUpdated();
    } catch (err) {
      setError(err.message || "Failed to parse uploaded CSV file.");
    } finally {
      setBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleLoadOfficial = async () => {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await apiClient.loadOfficialDataset();
      setFeedback(
        `Loaded official UCI dataset "${updated.filename}" (${updated.row_count.toLocaleString()} records).`
      );
      await onDatasetUpdated();
    } catch (err) {
      setError(err.message || "Failed to load official UCI dataset.");
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async () => {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await apiClient.clearDataset();
      setFeedback("Active dataset cleared. Dashboard is displaying the empty state.");
      await onDatasetUpdated();
    } catch (err) {
      setError(err.message || "Failed to clear dataset.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3.5">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <Database className="h-4 w-4 shrink-0 text-teal-700" />
          <div className="text-xs">
            <span className="font-semibold text-navy-900">Data Source: </span>
            {datasetStatus?.loaded ? (
              <span className="text-slate-600">
                <span className="font-mono font-medium text-navy-900">{datasetStatus.filename}</span>{" "}
                &mdash;{" "}
                <span className="tabular-nums">{datasetStatus.row_count.toLocaleString()} rows</span>,{" "}
                {datasetStatus.columns?.length || 17} validated attributes
              </span>
            ) : (
              <span className="text-amber-800">
                Empty state — upload a UCI-format CSV or load the official UCI dataset.
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
            id="uci-csv-upload"
          />
          <label
            htmlFor="uci-csv-upload"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-50 ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <Upload className="h-3.5 w-3.5 text-teal-700" />
            Upload CSV
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={handleLoadOfficial}
            className="inline-flex items-center gap-1.5 rounded-md bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            {datasetStatus?.loaded ? "Reload Official CSV" : "Load Official CSV"}
          </button>

          {datasetStatus?.loaded && (
            <button
              type="button"
              disabled={busy}
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
              title="Clear active dataset"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {feedback && !error && (
        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-sage-200 bg-sage-50 px-3 py-2 text-xs text-sage-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
          <span>{feedback}</span>
        </div>
      )}
    </div>
  );
}
