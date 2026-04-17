/* ============================================================
   resume.js — Premium Resume Page interactivity
   POST /api/resume/upload  ← FormData (the download-bug fix)
   GET  /api/resume/:id     ← show existing
   DELETE /api/resume/:id   ← delete
   ============================================================ */

const API = "http://localhost:5000";
const user = JSON.parse(localStorage.getItem("user"));
if (!user || !user.id) window.location.href = "index.html";
const userId = user.id;

let currentResumeId = null;

// ── Toast ─────────────────────────────────────────────────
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

// ── Load uploaded resume ──────────────────────────────────
async function loadUploadedResume() {
  try {
    const res  = await fetch(`${API}/api/resume/${userId}`);
    const data = await res.json();
    if (!data.success || !data.data.length) { updateUI(null); return; }
    const resume = data.data[0];
    currentResumeId = resume.id;
    updateUI(resume);
  } catch (e) {
    console.warn("Resume load failed:", e.message);
    updateUI(null);
  }
}

function updateUI(resume) {
  const statusVal   = document.getElementById("resumeStatusVal");
  const statusSub   = document.getElementById("resumeStatusSub");
  const statusBadge = document.getElementById("resumeStatusBadge");
  const fileCard    = document.getElementById("uploadedFileCard");
  const dropZone    = document.getElementById("dropZone");
  const viewLink    = document.getElementById("viewResumeLink");
  const viewBtn     = document.getElementById("viewFileBtn");
  const nameEl      = document.getElementById("uploadedFileName");
  const metaEl      = document.getElementById("uploadedFileMeta");

  if (resume) {
    if (statusVal) statusVal.textContent = "Uploaded ✓";
    if (statusSub) {
      const d = new Date(resume.uploaded_at).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
      statusSub.textContent = `Last updated: ${d}`;
    }
    if (statusBadge) {
      statusBadge.textContent = "Active";
      statusBadge.className = "stat-card-badge badge-green";
    }
    if (fileCard) fileCard.style.display = "block";
    if (dropZone) dropZone.style.display = "none";
    if (nameEl)   nameEl.textContent = resume.original_filename;
    if (metaEl)   metaEl.textContent = `Uploaded ${new Date(resume.uploaded_at).toLocaleDateString("en-IN")}`;
    const fileUrl = `${API}/${resume.file_path}`;
    if (viewBtn)  viewBtn.href = fileUrl;
    if (viewLink) { viewLink.href = fileUrl; viewLink.style.display = "inline"; }
  } else {
    if (statusVal)  statusVal.textContent = "Not Uploaded";
    if (statusBadge) {
      statusBadge.textContent = "Action Needed";
      statusBadge.className = "stat-card-badge badge-amber";
    }
    if (fileCard) fileCard.style.display = "none";
    if (dropZone) dropZone.style.display = "block";
    if (viewLink) viewLink.style.display = "none";
  }
}

// ── Delete resume ─────────────────────────────────────────
async function deleteResume() {
  if (!currentResumeId) return;
  if (!confirm("Delete this resume? You can re-upload anytime.")) return;
  try {
    const res  = await fetch(`${API}/api/resume/${currentResumeId}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) { currentResumeId = null; updateUI(null); showToast("Resume deleted."); }
    else showToast(data.error || "Delete failed", "error");
  } catch (e) {
    showToast("Server error", "error");
  }
}

// ── Upload flow ───────────────────────────────────────────
async function uploadResume(file) {
  const allowed = [".pdf", ".doc", ".docx"];
  const ext = "." + file.name.split(".").pop().toLowerCase();
  if (!allowed.includes(ext)) { showToast("Only PDF, DOC, DOCX allowed!", "error"); return; }
  if (file.size > 5 * 1024 * 1024) { showToast("Max 5MB allowed", "error"); return; }

  // Show progress animation
  const progressWrap = document.getElementById("uploadProgress");
  const progressFill = document.getElementById("progressFill");
  const progressLabel = document.getElementById("progressLabel");
  const uploadLabel = document.getElementById("uploadLabel");

  if (progressWrap) progressWrap.classList.add("visible");
  if (uploadLabel) { uploadLabel.textContent = "Uploading..."; uploadLabel.style.opacity = "0.6"; }

  // Fake progress animation (real upload is a single POST with no streaming)
  let fakeProgress = 0;
  const ticker = setInterval(() => {
    fakeProgress = Math.min(fakeProgress + 8, 90);
    if (progressFill) progressFill.style.width = fakeProgress + "%";
    if (progressLabel) progressLabel.textContent = `Uploading... ${fakeProgress}%`;
  }, 80);

  const formData = new FormData();
  formData.append("user_id", userId);
  formData.append("resume", file);

  try {
    const res = await fetch(`${API}/api/resume/upload`, { method: "POST", body: formData });
    const data = await res.json();

    clearInterval(ticker);
    if (progressFill) progressFill.style.width = "100%";
    if (progressLabel) progressLabel.textContent = "Done!";

    if (data.success) {
      showToast("Resume uploaded successfully ✓", "success");
      setTimeout(() => {
        if (progressWrap) progressWrap.classList.remove("visible");
        if (progressFill) progressFill.style.width = "0%";
        loadUploadedResume();
      }, 600);
    } else {
      showToast(data.error || "Upload failed", "error");
      if (progressWrap) progressWrap.classList.remove("visible");
    }
  } catch (e) {
    clearInterval(ticker);
    showToast("Network error — is the server running?", "error");
    if (progressWrap) progressWrap.classList.remove("visible");
  } finally {
    if (uploadLabel) { uploadLabel.textContent = "Choose File"; uploadLabel.style.opacity = "1"; }
    const input = document.getElementById("resumeFile");
    if (input) input.value = "";
  }
}

// ── Wire up events ────────────────────────────────────────
function setupUpload() {
  const fileInput = document.getElementById("resumeFile");
  const dropZone  = document.getElementById("dropZone");
  const delBtn    = document.getElementById("deleteResumeBtn");

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      if (fileInput.files[0]) uploadResume(fileInput.files[0]);
    });
  }

  if (dropZone) {
    dropZone.addEventListener("dragover", e => {
      e.preventDefault(); dropZone.classList.add("dragover");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone.addEventListener("drop", e => {
      e.preventDefault(); dropZone.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (file) uploadResume(file);
    });
  }

  if (delBtn) delBtn.addEventListener("click", deleteResume);
}

// ── Animate score bars on page load ──────────────────────
function animateScoreBars() {
  document.querySelectorAll(".score-metric-fill").forEach(el => {
    const target = el.style.width;
    el.style.width = "0%";
    setTimeout(() => { el.style.width = target; }, 300);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadUploadedResume();
  setupUpload();
  animateScoreBars();
});
