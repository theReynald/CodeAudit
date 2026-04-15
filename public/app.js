const form = document.getElementById("analyzeForm");
const input = document.getElementById("repoUrl");
const btn = document.getElementById("submitBtn");
const loading = document.getElementById("loading");
const errorEl = document.getElementById("error");
const results = document.getElementById("results");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = input.value.trim();
  if (!url) return;

  show(loading);
  hide(errorEl);
  hide(results);
  btn.disabled = true;

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repoUrl: url }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Analysis failed");

    renderResults(data);
  } catch (err) {
    errorEl.textContent = err.message;
    show(errorEl);
  } finally {
    hide(loading);
    btn.disabled = false;
  }
});

function renderResults(data) {
  // Score ring
  const circle = document.getElementById("ringCircle");
  const circumference = 2 * Math.PI * 54; // r=54
  const offset = circumference - (data.score / 10) * circumference;
  circle.style.strokeDashoffset = offset;
  circle.style.stroke = scoreColor(data.score);

  document.getElementById("scoreValue").textContent = data.score;
  document.getElementById("scoreValue").style.color = scoreColor(data.score);

  // Info
  document.getElementById("repoName").textContent = data.repo;
  document.getElementById("repoDesc").textContent = data.description || "";
  document.getElementById("langTag").textContent = data.language || "Unknown";
  document.getElementById("starsTag").textContent = `★ ${formatNum(data.stars)}`;
  document.getElementById("forksTag").textContent = `🍴 ${formatNum(data.forks)}`;

  // Grade badge
  const badge = document.getElementById("gradeBadge");
  badge.textContent = data.grade;
  badge.className = "grade-badge " + gradeClass(data.grade);

  // Checks
  const list = document.getElementById("checksList");
  list.innerHTML = "";
  data.checks.forEach((c) => {
    const color = scoreColor(c.score);
    const item = document.createElement("div");
    item.className = "check-item";
    item.innerHTML = `
      <div class="check-score" style="background:${color}22;color:${color}">${c.score}</div>
      <div class="check-body">
        <div class="check-name">${esc(c.name)}</div>
        <div class="check-detail">${esc(c.detail)}</div>
        <div class="check-bar">
          <div class="check-bar-fill" style="width:${c.score * 10}%;background:${color}"></div>
        </div>
      </div>
    `;
    list.appendChild(item);
  });

  show(results);
}

function scoreColor(score) {
  if (score >= 8) return "#3fb950";
  if (score >= 6) return "#58a6ff";
  if (score >= 4) return "#d29922";
  return "#f85149";
}

function gradeClass(grade) {
  const g = grade.toLowerCase();
  if (g === "excellent") return "grade-excellent";
  if (g === "good") return "grade-good";
  if (g === "average") return "grade-average";
  if (g.includes("below")) return "grade-below";
  return "grade-poor";
}

function formatNum(n) {
  if (n >= 1000) return (n / 1000).toFixed(1) + "k";
  return n;
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function show(el) {
  el.classList.remove("hidden");
}
function hide(el) {
  el.classList.add("hidden");
}
