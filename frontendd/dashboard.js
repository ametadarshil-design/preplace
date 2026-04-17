/* ============================================================
   dashboard.js — Premium interactive dashboard
   Connects to: GET /api/quiz/results/:id, /api/resume/:id,
                GET /api/domains/progress/:id
   ============================================================ */

const API = "http://localhost:5000";

const user = JSON.parse(localStorage.getItem("user"));
if (!user || !user.id) window.location.href = "index.html";
const userId = user.id;

// ── Welcome text ─────────────────────────────────────────
const welcomeEl = document.getElementById("welcomeText");
if (welcomeEl) welcomeEl.textContent = `Welcome back, ${user.name || "there"} 👋`;

// ── Toast notification ────────────────────────────────────
function showToast(msg, type = "success") {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("toast-out");
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}

// ── Animated counter ─────────────────────────────────────
function animateCounter(el, target, suffix = "") {
  let start = 0;
  const step = target / 30;
  const timer = setInterval(() => {
    start += step;
    if (start >= target) { el.textContent = target + suffix; clearInterval(timer); }
    else el.textContent = Math.round(start) + suffix;
  }, 16);
}

// ── Animate progress ring ─────────────────────────────────
function setScoreRing(pct) {
  const ring = document.getElementById("dashScoreRing");
  const pctEl = document.getElementById("dashScorePct");
  if (!ring) return;
  const circumference = 314;
  const offset = circumference - (pct / 100) * circumference;
  setTimeout(() => {
    ring.style.strokeDashoffset = offset;
  }, 200);
  if (pctEl) animateCounter(pctEl, pct, "%");
}

// ── Load latest quiz score ────────────────────────────────
async function loadLatestQuizScore() {
  try {
    const res  = await fetch(`${API}/api/quiz/results/${userId}`);
    const data = await res.json();
    if (!data.success || !data.data.length) {
      document.getElementById("latestScore").textContent = "—";
      document.getElementById("latestScoreSub").textContent = "Take your first quiz!";
      document.getElementById("focusArea").textContent = "—";
      return;
    }
    const latest = data.data[0];
    const pct = Math.round((latest.score / latest.total) * 100);

    const scoreEl = document.getElementById("latestScore");
    if (scoreEl) { scoreEl.textContent = "—"; animateCounter(scoreEl, latest.score); }

    const sub = document.getElementById("latestScoreSub");
    if (sub) sub.textContent = `${latest.category} · ${latest.difficulty} · ${new Date(latest.attempted_at).toLocaleDateString("en-IN")}`;

    const badge = document.getElementById("latestScoreBadge");
    if (badge) {
      badge.textContent = `${pct}% — ${pct >= 80 ? "Excellent" : pct >= 60 ? "Good" : "Needs Work"}`;
      badge.className = `stat-card-badge ${pct >= 80 ? "badge-green" : pct >= 60 ? "badge-brand" : "badge-amber"}`;
    }

    setScoreRing(pct);

    // Update breakdown panel
    const breakdown = document.getElementById("quizBreakdown");
    if (breakdown) {
      breakdown.innerHTML = `
        <div class="breakdown-row"><span>Correct</span><strong>${latest.score}</strong></div>
        <div class="breakdown-row"><span>Wrong</span><strong>${latest.total - latest.score}</strong></div>
        <div class="breakdown-row"><span>Category</span><strong>${latest.category}</strong></div>
        <div class="breakdown-row"><span>Difficulty</span><strong>${latest.difficulty}</strong></div>
      `;
    }

    document.getElementById("dashScorePct").textContent = pct + "%";

    // Focus area based on lowest scoring category
    const focusEl = document.getElementById("focusArea");
    if (focusEl) focusEl.textContent = latest.category;

  } catch (err) {
    console.warn("Quiz score load failed:", err.message);
  }
}

// ── Load resume status ────────────────────────────────────
async function loadResumeStatus() {
  try {
    const res  = await fetch(`${API}/api/resume/${userId}`);
    const data = await res.json();

    const statusEl  = document.getElementById("resumeStatus");
    const statusSub = document.getElementById("resumeStatusSub");
    const statusBadge = document.getElementById("resumeBadge");

    if (!data.success || !data.data.length) {
      if (statusEl) statusEl.textContent = "Not Uploaded";
      if (statusBadge) {
        statusBadge.textContent = "Action Needed";
        statusBadge.className = "stat-card-badge badge-amber";
      }
      return;
    }

    const latest = data.data[0];
    const date = new Date(latest.uploaded_at).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric"
    });

    if (statusEl) statusEl.textContent = "Uploaded ✓";
    if (statusSub) statusSub.textContent = `${latest.original_filename} · ${date}`;
    if (statusBadge) {
      statusBadge.textContent = "Up to Date";
      statusBadge.className = "stat-card-badge badge-green";
    }

    // Update the file note inside the upload box
    const fileNote = document.getElementById("dashFileNote");
    if (fileNote) fileNote.textContent = `Currently uploaded: ${latest.original_filename}`;

  } catch (err) {
    console.warn("Resume status load failed:", err.message);
  }
}

// ── Load domain progress ──────────────────────────────────
async function loadDomainProgress() {
  try {
    const res  = await fetch(`${API}/api/domains/progress/${userId}`);
    const data = await res.json();
    if (!data.success) return;
    const domains = data.data;
    if (!domains.length) return;
    const avg = Math.round(domains.reduce((s, d) => s + d.progress_percent, 0) / domains.length);

    const pctEl = document.getElementById("profilePct");
    if (pctEl) { pctEl.textContent = "—"; animateCounter(pctEl, avg, "%"); }

    const bar = document.getElementById("profileProgress");
    if (bar) setTimeout(() => { bar.style.width = `${avg}%`; }, 200);

  } catch (err) {
    console.warn("Domain progress load failed:", err.message);
  }
}

// ── Resume upload from dashboard ──────────────────────────
function setupDashResumeUpload() {
  const fileInput = document.getElementById("resumeUpload");
  const dropZone  = document.getElementById("dashDropZone");
  if (!fileInput) return;

  // Drag-and-drop support
  if (dropZone) {
    dropZone.addEventListener("dragover", e => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone.addEventListener("drop", e => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (file) uploadResume(file);
    });
  }

  fileInput.addEventListener("change", () => {
    if (fileInput.files[0]) uploadResume(fileInput.files[0]);
  });
}

async function uploadResume(file) {
  const allowed = [".pdf", ".doc", ".docx"];
  const ext = "." + file.name.split(".").pop().toLowerCase();
  if (!allowed.includes(ext)) { showToast("Only PDF, DOC, DOCX allowed!", "error"); return; }
  if (file.size > 5 * 1024 * 1024) { showToast("Max 5MB allowed", "error"); return; }

  const label = document.querySelector("label[for='resumeUpload']");
  if (label) { label.textContent = "Uploading..."; }

  const formData = new FormData();
  formData.append("user_id", userId);
  formData.append("resume", file);

  try {
    const res = await fetch(`${API}/api/resume/upload`, { method: "POST", body: formData });
    const data = await res.json();
    if (data.success) {
      showToast("Resume uploaded successfully ✓", "success");
      loadResumeStatus();
    } else {
      showToast(data.error || "Upload failed", "error");
    }
  } catch (e) {
    showToast("Network error — is the server running?", "error");
  } finally {
    if (label) label.textContent = "Choose File";
    const input = document.getElementById("resumeUpload");
    if (input) input.value = "";
  }
}

// ── Animate stat cards on scroll into view ────────────────
function observeStatCards() {
  const cards = document.querySelectorAll(".stat-card");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = "0";
        e.target.style.transform = "translateY(16px)";
        requestAnimationFrame(() => {
          e.target.style.transition = "opacity 0.3s ease, transform 0.3s ease";
          e.target.style.opacity = "1";
          e.target.style.transform = "translateY(0)";
        });
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  cards.forEach(c => observer.observe(c));
}

// ── Init ─────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  loadLatestQuizScore();
  loadResumeStatus();
  loadDomainProgress();
  setupDashResumeUpload();
  observeStatCards();
});
