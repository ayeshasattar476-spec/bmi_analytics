// Frontend API client: all calculations are performed by the C++ OOP backend.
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

async function calculate() {
  const payload = {
    age: +$("age").value,
    gender: sex,
    height: +$("height").value,
    weight: +$("weight").value,
    waist: +$("waist").value,
    hip: +$("hip").value,
    neck: +$("neck").value,
    activityLevel: +$("act").value,
    useAsianCutoffs: $("asian").checked
  };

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
      ? Number(data.bodyFatPercentage).toFixed(1) + "%"
      : "n/a";
    $("lean").textContent = data.bodyFatValid
      ? Number(data.leanBodyMass).toFixed(1) + " kg"
      : "n/a";

    $("bmr").textContent = data.bmr;
    $("tdee").textContent = data.tdee;
  } catch (_) {
    $("err").textContent =
      "Could not reach the C++ backend server. Start the C++ server (port 8080) and try again.";
  }
}

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  calculate();
});
$("asian").addEventListener("change", calculate);
calculate();
