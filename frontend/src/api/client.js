function resolveApiBase() {
  const raw = (import.meta.env.VITE_API_BASE_URL || "/api").trim().replace(/\/+$/, "");
  if (raw === "/api" || raw.endsWith("/api")) {
    return raw;
  }
  return `${raw}/api`;
}

const API_BASE = resolveApiBase();

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.detail ||
      (Array.isArray(payload?.detail)
        ? payload.detail.map((d) => d.msg).join(", ")
        : null) ||
      `Request failed with status ${response.status}`;
    throw new Error(typeof message === "string" ? message : JSON.stringify(message));
  }

  return payload;
}

export const apiClient = {
  apiBase: API_BASE,
  getHealth: () => request("/health"),

  calculateBmi: (data) =>
    request("/bmi/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  getDefaultThresholds: () => request("/lifestyle/thresholds"),

  analyzeLifestyle: (data) =>
    request("/lifestyle/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),

  getDatasetStatus: () => request("/dataset/status"),

  uploadDatasetCsv: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/dataset/upload", {
      method: "POST",
      body: formData,
    });
  },

  loadOfficialDataset: () =>
    request("/dataset/load-official", {
      method: "POST",
    }),

  clearDataset: () =>
    request("/dataset/clear", {
      method: "DELETE",
    }),

  getDashboardAnalytics: (category = "All") =>
    request(`/analytics/dashboard?category=${encodeURIComponent(category)}`),

  runThresholdTest: (thresholds, category = "All") =>
    request("/analytics/threshold-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ thresholds, category }),
    }),

  getResearchInsights: () => request("/analytics/research-insights"),
};
