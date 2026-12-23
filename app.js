/**
 * Beyond BMI — Frontend Controller
 *
 * All health calculations are performed by the C++ OOP Backend (/api/calculate).
 */

const PRODUCTION_API_URL = "";

const isLocalhost =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

const API_BASE_URL =
  window.BEYOND_BMI_API_URL || (isLocalhost ? "http://localhost:8080" : PRODUCTION_API_URL);

const $ = (id) => document.getElementById(id);
let sex = "f";

$("sex").addEventListener("click", (e) => {
  if (!e.target.dataset.v) return;
  sex = e.target.dataset.v;
  [...$("sex").children].forEach((b) => b.classList.toggle("on", b === e.target));
  calculate();
});

async function checkBackendHealth() {
  const pill = $("backendStatus");
  if (!API_BASE_URL && !isLocalhost) {
    pill.textContent = "C++ API URL not set";
    pill.classList.add("offline");
    return false;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`);
    if (res.ok) {
      pill.textContent = "C++ OOP Backend Online";
      pill.classList.remove("offline");
      return true;
    }
  } catch (_) {}
  pill.textContent = "C++ Backend Offline";
  pill.classList.add("offline");
  return false;
}

function renderResults(data) {
  $("err").textContent = "";
  const bmi = Number(data.bmi);

  $("bmi").textContent = bmi.toFixed(1);
  $("cat").textContent = data.bmiCategory;
  $("arc").style.strokeDashoffset =
    100 - Math.min(100, Math.max(3, ((bmi - 15) / 25) * 100));
  $("range").textContent = data.healthyWeightRange;

  $("whtr").textContent = Number(data.waistToHeightRatio).toFixed(2);
  $("whtrN").textContent = data.waistToHeightCategory;

  $("whr").textContent = Number(data.waistToHipRatio).toFixed(2);
  $("whrN").textContent = data.waistToHipCategory;

  $("fat").textContent = data.bodyFatValid
    ? `${Number(data.bodyFatPercentage).toFixed(1)}%`
    : "n/a";
  $("lean").textContent = data.bodyFatValid
    ? `${Number(data.leanBodyMass).toFixed(1)} kg`
    : "n/a";

  $("bmr").textContent = data.bmr;
  $("tdee").textContent = data.tdee;
}

async function calculate() {
  const payload = {
    age: Number($("age").value),
    gender: sex,
    height: Number($("height").value),
    weight: Number($("weight").value),
    waist: Number($("waist").value),
    hip: Number($("hip").value),
    neck: Number($("neck").value),
    activityLevel: Number($("act").value),
    useAsianCutoffs: $("asian").checked
  };

  const btn = $("submitBtn");
  btn.disabled = true;

  try {
    const res = await fetch(`${API_BASE_URL}/api/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      $("err").textContent =
        data.error || "Please check your measurements (adults only, in cm and kg).";
      return;
    }

    $("backendStatus").textContent = "C++ OOP Backend Online";
    $("backendStatus").classList.remove("offline");
    renderResults(data);
  } catch (_) {
    $("backendStatus").textContent = "C++ Backend Offline";
    $("backendStatus").classList.add("offline");
    $("err").textContent =
      "Could not reach the C++ backend server. Start the C++ server (port 8080) and try again.";
  } finally {
    btn.disabled = false;
  }
}

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  calculate();
});
$("asian").addEventListener("change", calculate);

window.addEventListener("DOMContentLoaded", async () => {
  await checkBackendHealth();
  await calculate();
});
