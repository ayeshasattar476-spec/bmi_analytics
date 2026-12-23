/**
 * Beyond BMI — Frontend Controller
 *
 * Note: All health calculations (BMI, Body Fat, Lean Mass, BMR, TDEE, Ratios)
 * are performed by the C++ OOP Backend via REST API (/api/calculate).
 * JavaScript only handles form input, API requests, and displaying results.
 */

// Configure your deployed C++ backend URL for production (e.g., Render):
// Leave empty ("") when running locally from the C++ server at http://localhost:8080
const PRODUCTION_API_URL = "";

const isLocalhost =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const urlParamApi = new URLSearchParams(window.location.search).get("api");
if (urlParamApi) {
  localStorage.setItem("beyond_bmi_api_url", urlParamApi.replace(/\/+$/, ""));
}
const savedApiUrl = localStorage.getItem("beyond_bmi_api_url") || "";

const API_BASE_URL =
  window.BEYOND_BMI_API_URL ||
  savedApiUrl ||
  (isLocalhost ? "http://localhost:8080" : PRODUCTION_API_URL);

const $ = (id) => document.getElementById(id);

let selectedSex = "f";

// Mobile navigation toggle
$("navToggle").addEventListener("click", () => {
  const isOpen = $("navLinks").classList.toggle("open");
  $("navToggle").setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll("#navLinks a").forEach((link) => {
  link.addEventListener("click", () => {
    $("navLinks").classList.remove("open");
    $("navToggle").setAttribute("aria-expanded", "false");
  });
});

// Gender toggle
$("sex").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-v]");
  if (!btn) return;
  selectedSex = btn.dataset.v;
  [...$("sex").children].forEach((b) => b.classList.toggle("on", b === btn));
  submitToCppBackend();
});

// Asian cut-off toggle
$("asian").addEventListener("change", () => {
  submitToCppBackend();
});

// Form submit
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  submitToCppBackend();
});

async function checkBackendHealth() {
  const statusEl = $("backendStatus");
  if (!API_BASE_URL && !isLocalhost) {
    statusEl.textContent = "Backend URL not configured";
    statusEl.classList.add("offline");
    return false;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/health`);
    if (res.ok) {
      statusEl.textContent = "C++ OOP Backend Online";
      statusEl.classList.remove("offline");
      return true;
    }
  } catch (_) {
    // Handled below
  }

  statusEl.textContent = "C++ Backend Offline";
  statusEl.classList.add("offline");
  return false;
}

function getFormPayload() {
  return {
    age: Number($("age").value),
    gender: selectedSex,
    height: Number($("height").value),
    weight: Number($("weight").value),
    waist: Number($("waist").value),
    hip: Number($("hip").value),
    neck: Number($("neck").value),
    activityLevel: Number($("act").value),
    useAsianCutoffs: $("asian").checked
  };
}

function getBmiDescription(category) {
  switch (category) {
    case "Underweight":
      return "Your result falls below the standard healthy BMI range.";
    case "Healthy range":
      return "Your result falls within the healthy BMI range.";
    case "Overweight":
      return "Your result falls in the overweight BMI range.";
    case "Obesity range":
      return "Your result falls in the obesity BMI range.";
    default:
      return "General screening estimate.";
  }
}

function renderResults(data) {
  $("err").textContent = "";

  // 9 Dashboard Cards
  $("bmi").textContent = Number(data.bmi).toFixed(1);
  $("bmiDesc").textContent = `Your BMI is ${Number(data.bmi).toFixed(1)}.`;

  $("cat").textContent = data.bmiCategory;
  $("catDesc").textContent = getBmiDescription(data.bmiCategory);

  $("range").textContent = data.healthyWeightRange;

  $("whtr").textContent = Number(data.waistToHeightRatio).toFixed(2);
  $("whtrN").textContent = data.waistToHeightCategory;

  $("whr").textContent = Number(data.waistToHipRatio).toFixed(2);
  $("whrN").textContent = data.waistToHipCategory;

  if (data.bodyFatValid) {
    const fatPct = Number(data.bodyFatPercentage);
    const leanPct = Math.max(0, 100 - fatPct);
    $("fat").textContent = `${fatPct.toFixed(1)}%`;
    $("lean").textContent = `${Number(data.leanBodyMass).toFixed(1)} kg`;

    $("compLeanBar").style.width = `${leanPct.toFixed(1)}%`;
    $("compFatBar").style.width = `${fatPct.toFixed(1)}%`;
    $("compLeanPct").textContent = `${leanPct.toFixed(1)}%`;
    $("compFatPct").textContent = `${fatPct.toFixed(1)}%`;
  } else {
    $("fat").textContent = "n/a";
    $("lean").textContent = "n/a";
    $("compLeanPct").textContent = "n/a";
    $("compFatPct").textContent = "n/a";
  }

  $("bmr").textContent = `${data.bmr} kcal`;
  $("tdee").textContent = `${data.tdee} kcal`;

  // Cut-off label and BMI Scale Marker
  $("cutoffNote").textContent = data.usedAsianCutoffs
    ? "Asian BMI cut-offs (23 / 27.5)"
    : "Standard WHO cut-offs (25 / 30)";

  $("tickOver").textContent = data.usedAsianCutoffs ? "23" : "25";
  $("tickObese").textContent = data.usedAsianCutoffs ? "27.5" : "30";

  const clampedPct = Math.min(98, Math.max(2, ((Number(data.bmi) - 15) / 25) * 100));
  $("bmiMarker").style.left = `${clampedPct}%`;

  // Energy Comparison Bar
  const bmrVal = Number(data.bmr);
  const tdeeVal = Number(data.tdee);
  const bmrPct = tdeeVal > 0 ? Math.min(100, Math.round((bmrVal / tdeeVal) * 100)) : 70;
  $("bmrBar").style.width = `${bmrPct}%`;
  $("tdeeBar").style.width = "100%";
  $("bmrBarVal").textContent = `${bmrVal} kcal`;
  $("tdeeBarVal").textContent = `${tdeeVal} kcal`;
}

async function submitToCppBackend() {
  const errEl = $("err");
  const submitBtn = $("submitBtn");
  const payload = getFormPayload();

  submitBtn.disabled = true;
  submitBtn.textContent = "Calculating via C++...";

  try {
    const response = await fetch(`${API_BASE_URL}/api/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      errEl.textContent = data.error || "Please check your measurements (adults only, in cm and kg).";
      return;
    }

    $("backendStatus").textContent = "C++ OOP Backend Online";
    $("backendStatus").classList.remove("offline");
    renderResults(data);
  } catch (error) {
    $("backendStatus").textContent = "C++ Backend Offline";
    $("backendStatus").classList.add("offline");
    errEl.textContent =
      "Could not reach the C++ backend server. Start the C++ server (port 8080) and try again.";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "View my reflection";
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  await checkBackendHealth();
  await submitToCppBackend();
});
