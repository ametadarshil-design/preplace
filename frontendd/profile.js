/* ============================================================
   profile.js  — Data-Driven Profile Architecture

   ARCHITECTURE:
   ┌─────────────────────────────────────────────────────┐
   │  GLOBAL STATE                                        │
   │  state.profile  ← single source of truth            │
   ├─────────────────────────────────────────────────────┤
   │  DATA LAYER                                          │
   │  fetchProfile()  → GET /api/profile/:userId         │
   │  saveProfile()   → POST or PUT /api/profile         │
   ├─────────────────────────────────────────────────────┤
   │  RENDER ENGINE                                       │
   │  renderProfile() ← ONLY function that touches DOM   │
   │  showState()     ← switches loading/error/empty/data │
   ├─────────────────────────────────────────────────────┤
   │  UI SYSTEMS                                          │
   │  Custom Cursor   initCursor()                        │
   │  Toast           showToast()                         │
   │  Modal           buildEditModal()                    │
   └─────────────────────────────────────────────────────┘

   RULE: NO direct DOM updates anywhere except renderProfile()
   and the state-switcher showState(). Everything flows through
   the state object.
   ============================================================ */

"use strict";

/* ═══════════════════════════════════════════════════════════
   SECTION 1: CONSTANTS & GUARD
═══════════════════════════════════════════════════════════ */

const API = "http://localhost:5000";

// Get logged-in user from localStorage (set during login)
const user = (() => {
  try {
    const stored = localStorage.getItem("user");
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    // Validate it actually has an id
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
})();

// Guard: if no user in localStorage, redirect to login
if (!user) {
  window.location.replace("index.html");
}

const userId = user.id;

/* ═══════════════════════════════════════════════════════════
   SECTION 2: GLOBAL STATE
   
   This is the SINGLE SOURCE OF TRUTH.
   Never update the DOM directly — always update state
   and then call renderProfile().
═══════════════════════════════════════════════════════════ */

const state = {
  profile:       null,    // profile data object from API (or null)
  profileExists: false,   // true if a row exists in DB for this user
  status:        "loading", // "loading" | "error" | "empty" | "profile"
  error:         null,    // error message string if status === "error"
};

/* ═══════════════════════════════════════════════════════════
   SECTION 3: STATE SWITCHER
   
   showState(name) — shows ONE state layer, hides all others.
   The four layers are: loading, error, empty, profile.
═══════════════════════════════════════════════════════════ */

const STATE_IDS = {
  loading: "stateLoading",
  error:   "stateError",
  empty:   "stateEmpty",
  profile: "stateProfile",
};

function showState(name) {
  state.status = name;

  Object.entries(STATE_IDS).forEach(([key, id]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (key === name) {
      el.classList.remove("hidden");
    } else {
      el.classList.add("hidden");
    }
  });
}

/* ═══════════════════════════════════════════════════════════
   SECTION 4: RENDER ENGINE
   
   renderProfile() is the ONLY function that updates the profile UI.
   It reads from state.profile and writes to specific DOM elements.
   Every element it touches has an id defined in profile.html.
   ============================================================ */

function renderProfile() {
  const p = state.profile;

  if (!p) {
    showState("empty");
    return;
  }

  // Switch the view to the profile content layer
  showState("profile");

  // ── Helper: safely set textContent ──────────────────────
  const setText = (id, text, fallback = "—") => {
    const el = document.getElementById(id);
    if (el) el.textContent = text || fallback;
  };

  // ── 1. Hero: Name ───────────────────────────────────────
  setText("profileName", p.name || user.name);

  // ── 2. Hero: Bio ────────────────────────────────────────
  const bioText = p.bio || "No bio yet — click Edit Profile to add one.";
  setText("profileBio",  bioText);
  setText("aboutText",   bioText);

  // ── 3. Avatar ───────────────────────────────────────────
  const avatar = document.getElementById("profileAvatar");
  if (avatar) {
    if (p.photo_url) {
      // Show the uploaded photo as background-image
      Object.assign(avatar.style, {
        backgroundImage:    `url(${API}/${p.photo_url})`,
        backgroundSize:     "cover",
        backgroundPosition: "center",
      });
      avatar.textContent = "";
      avatar.setAttribute("aria-label", `${p.name || "User"}'s profile photo`);
    } else {
      // Fallback: first letter of name
      avatar.style.backgroundImage = "";
      avatar.textContent = (p.name || user.name || "U").charAt(0).toUpperCase();
      avatar.setAttribute("aria-label", "Profile initial");
    }
  }

  // ── 4. Hero: Tags row ───────────────────────────────────
  const tagsEl = document.getElementById("profileTags");
  if (tagsEl) {
    tagsEl.innerHTML = ""; // clear old chips first

    const addChip = (text, cls = "chip") => {
      if (!text) return;
      const span = document.createElement("span");
      span.className   = cls;
      span.textContent = text;
      tagsEl.appendChild(span);
    };

    addChip(p.branch || "Branch not set");
    addChip(p.year   || "Year not set");
    addChip("Open to Internships", "chip chip-brand");
  }

  // ── 5. Snapshot column ──────────────────────────────────
  // Calculate a simple completion % based on how many fields are filled
  const fields       = ["name", "college", "branch", "year", "skills", "bio", "photo_url"];
  const filledCount  = fields.filter(f => p[f] && String(p[f]).trim() !== "").length;
  const completionPct = Math.round((filledCount / fields.length) * 100);

  setText("snapCompletion", completionPct + "%");
  setText("snapBranch",     p.branch);
  setText("snapYear",       p.year);
  setText("snapCollege",    p.college);

  // ── 6. Personal Details grid ─────────────────────────────
  setText("infoName",    p.name || user.name);
  setText("infoBranch",  p.branch);
  setText("infoYear",    p.year);
  setText("infoCollege", p.college);
  setText("infoEmail",   user.email || "—");  // from localStorage

  // ── 7. Academic timeline college name ───────────────────
  setText("collegeName",  p.college);
  setText("degreeTitle",  p.branch ? `B.Tech in ${p.branch}` : "Degree");

  // ── 8. Skills chips ─────────────────────────────────────
  renderSkillChips(p.skills);

  // ── 9. Progress indicator ────────────────────────────────
  const skillCount = p.skills
    ? p.skills.split(",").map(s => s.trim()).filter(Boolean).length
    : 0;

  setText("skillCount", skillCount);

  // Animate the progress bar: cap it at ~90% based on skills
  // (10 skills = 90%, diminishing returns beyond that)
  const barPct = Math.min(90, skillCount * 9);
  requestAnimationFrame(() => {
    const bar = document.getElementById("skillProgress");
    if (bar) bar.style.width = barPct + "%";
  });
}

/* ─────────────────────────────────────────────────────────── */
/*  Render the skills chip list                                */
/* ─────────────────────────────────────────────────────────── */
function renderSkillChips(skillsString) {
  const chipsEl = document.getElementById("skillsChips");
  if (!chipsEl) return;

  chipsEl.innerHTML = ""; // always clear first — no stale chips

  if (!skillsString || skillsString.trim() === "") {
    // Empty state chip
    const span = document.createElement("span");
    span.className   = "chip chip--empty";
    span.textContent = "No skills added — click Update to add";
    chipsEl.appendChild(span);
    return;
  }

  const skills = skillsString.split(",").map(s => s.trim()).filter(Boolean);

  skills.forEach((skill, i) => {
    const span = document.createElement("span");
    span.className   = "chip";
    span.textContent = skill;
    // Staggered entrance animation
    span.style.animationDelay = `${i * 35}ms`;
    span.style.animation      = "chipIn 0.2s ease both";
    chipsEl.appendChild(span);
  });
}

// Keyframe added dynamically so it doesn't pollute CSS
if (!document.getElementById("chipInStyle")) {
  const style = document.createElement("style");
  style.id = "chipInStyle";
  style.textContent = `
    @keyframes chipIn {
      from { opacity: 0; transform: scale(0.85) translateY(4px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }
  `;
  document.head.appendChild(style);
}

/* ═══════════════════════════════════════════════════════════
   SECTION 5: DATA LAYER
   
   fetchProfile()  — GET /api/profile/:userId
   saveProfile()   — POST or PUT /api/profile
   Both functions update state, then call renderProfile()
═══════════════════════════════════════════════════════════ */

async function fetchProfile() {
  showState("loading");

  try {
    const res  = await fetch(`${API}/api/profile/${userId}`);

    if (!res.ok) {
      throw new Error(`Server returned HTTP ${res.status}`);
    }

    const data = await res.json();

    if (!data.success) {
      throw new Error(data.error || "API returned success:false");
    }

    if (!data.data) {
      // API worked but no profile row exists yet
      state.profile       = null;
      state.profileExists = false;
      renderProfile();    // shows empty state
      return;
    }

    // Store in global state and render
    state.profile       = data.data;
    state.profileExists = true;
    renderProfile();

  } catch (err) {
    state.status = "error";
    state.error  = err.message;
    showState("error");

    const msgEl = document.getElementById("errorMessage");
    if (msgEl) {
      msgEl.textContent =
        err.message.includes("Failed to fetch")
          ? "Cannot reach the server. Is it running on port 5000?"
          : err.message;
    }
  }
}

async function saveProfile(formData) {
  // Choose POST (create) or PUT (update) based on state
  const method = state.profileExists ? "PUT" : "POST";
  const url    = state.profileExists
    ? `${API}/api/profile/${userId}`
    : `${API}/api/profile`;

  // ⚠️ Do NOT set Content-Type — FormData sets it with the multipart boundary
  const res  = await fetch(url, { method, body: formData });
  const data = await res.json();

  if (!data.success) {
    throw new Error(data.error || "Save failed");
  }

  state.profileExists = true;

  // Re-fetch the full profile from DB so state is canonical
  // (we get back any server-side defaults like photo_url)
  await fetchProfile();
}

/* ═══════════════════════════════════════════════════════════
   SECTION 6: EDIT MODAL
   
   Dynamically built and destroyed — never lives in HTML.
   Reads current state.profile to pre-fill fields.
   On success, calls saveProfile() which calls fetchProfile()
   which calls renderProfile(). No stale data possible.
═══════════════════════════════════════════════════════════ */

function buildEditModal() {
  // Destroy any stale modal
  document.getElementById("editProfileModal")?.remove();

  const backdrop = document.createElement("div");
  backdrop.id        = "editProfileModal";
  backdrop.className = "modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "modalTitleText");

  // Use existing state.profile as pre-fill values (no extra fetch needed)
  const p = state.profile || {};

  backdrop.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title" id="modalTitleText">Edit Profile</span>
        <button class="modal-close" id="closeModal" aria-label="Close modal">✕</button>
      </div>

      <div class="modal-form">
        <div class="input-group">
          <label class="input-label" for="ep-name">Full Name</label>
          <input class="input" id="ep-name" type="text"
            placeholder="Your full name"
            value="${escHtml(p.name || user.name || "")}" />
        </div>

        <div class="modal-row">
          <div class="input-group">
            <label class="input-label" for="ep-branch">Branch</label>
            <input class="input" id="ep-branch" type="text"
              placeholder="e.g. CSE, IT"
              value="${escHtml(p.branch || "")}" />
          </div>
          <div class="input-group">
            <label class="input-label" for="ep-year">Year</label>
            <input class="input" id="ep-year" type="text"
              placeholder="e.g. 3rd Year"
              value="${escHtml(p.year || "")}" />
          </div>
        </div>

        <div class="input-group">
          <label class="input-label" for="ep-college">College / University</label>
          <input class="input" id="ep-college" type="text"
            placeholder="e.g. NIT Trichy"
            value="${escHtml(p.college || "")}" />
        </div>

        <div class="input-group">
          <label class="input-label" for="ep-skills">
            Skills
            <span style="font-weight:400;color:var(--text-muted)">(comma separated)</span>
          </label>
          <input class="input" id="ep-skills" type="text"
            placeholder="JavaScript, Python, React, MySQL"
            value="${escHtml(p.skills || "")}" />
        </div>

        <div class="input-group">
          <label class="input-label" for="ep-bio">Bio</label>
          <textarea class="input" id="ep-bio"
            placeholder="A short intro about yourself...">${escHtml(p.bio || "")}</textarea>
        </div>

        <div class="input-group">
          <label class="input-label" for="ep-photo">
            Profile Photo
            <span style="font-weight:400;color:var(--text-muted)">(optional)</span>
          </label>
          <input type="file" id="ep-photo" accept="image/jpeg,image/png,image/webp"
            style="font-size:0.84375rem;color:var(--text-secondary);" />
          <img id="photoPreview" alt="Photo preview" />
          <small style="color:var(--text-muted);">JPG, PNG, WEBP · Max 3MB</small>
        </div>
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" id="cancelModal" data-cursor="hover">Cancel</button>
        <button class="btn btn-primary"   id="saveProfileBtn" data-cursor="hover">
          Save Changes
        </button>
      </div>

      <div id="modalStatus"></div>
    </div>
  `;

  document.body.appendChild(backdrop);

  // ── Photo preview ──────────────────────────────────────
  backdrop.querySelector("#ep-photo").addEventListener("change", function () {
    const file    = this.files[0];
    const preview = backdrop.querySelector("#photoPreview");
    if (file && preview) {
      preview.src          = URL.createObjectURL(file);
      preview.style.display = "block";
    }
  });

  // ── Close behaviours ────────────────────────────────────
  const closeModal = () => backdrop.remove();
  backdrop.querySelector("#closeModal").addEventListener("click", closeModal);
  backdrop.querySelector("#cancelModal").addEventListener("click", closeModal);
  // Click on dim backdrop = close
  backdrop.addEventListener("click", e => { if (e.target === backdrop) closeModal(); });
  // Esc key = close
  const escListener = e => { if (e.key === "Escape") { closeModal(); document.removeEventListener("keydown", escListener); } };
  document.addEventListener("keydown", escListener);

  // ── Save handler ────────────────────────────────────────
  backdrop.querySelector("#saveProfileBtn").addEventListener("click", async () => {
    const saveBtn  = backdrop.querySelector("#saveProfileBtn");
    const statusEl = backdrop.querySelector("#modalStatus");

    // Validate name
    const name = backdrop.querySelector("#ep-name").value.trim();
    if (!name) {
      showModalStatus(statusEl, "Name is required.", "error");
      backdrop.querySelector("#ep-name").focus();
      return;
    }

    // Photo size guard
    const photoFile = backdrop.querySelector("#ep-photo").files[0];
    if (photoFile && photoFile.size > 3 * 1024 * 1024) {
      showModalStatus(statusEl, "Photo is too large. Max 3MB.", "error");
      return;
    }

    // Enter loading state
    saveBtn.textContent = "";
    saveBtn.classList.add("is-loading");
    saveBtn.disabled = true;
    showModalStatus(statusEl, "", "");

    // Build FormData
    const fd = new FormData();
    fd.append("user_id", userId);
    fd.append("name",    name);
    fd.append("college", backdrop.querySelector("#ep-college").value.trim());
    fd.append("branch",  backdrop.querySelector("#ep-branch").value.trim());
    fd.append("year",    backdrop.querySelector("#ep-year").value.trim());
    fd.append("skills",  backdrop.querySelector("#ep-skills").value.trim());
    fd.append("bio",     backdrop.querySelector("#ep-bio").value.trim());
    if (photoFile) fd.append("photo", photoFile);

    try {
      await saveProfile(fd);

      // Success: close modal and toast
      showModalStatus(statusEl, "✓ Saved!", "success");
      setTimeout(() => {
        closeModal();
        showToast("Profile updated successfully ✓");
      }, 500);

    } catch (err) {
      showModalStatus(statusEl, err.message, "error");
      saveBtn.textContent = "Save Changes";
      saveBtn.classList.remove("is-loading");
      saveBtn.disabled = false;
    }
  });

  // Focus the name input for accessibility
  requestAnimationFrame(() => {
    backdrop.querySelector("#ep-name")?.focus();
  });
}

/* ─────────────────────────────────────────────────────────── */
/* Helper: modal status message                                */
/* ─────────────────────────────────────────────────────────── */
function showModalStatus(el, msg, type) {
  if (!el) return;
  el.textContent = msg;
  el.style.color = type === "error"   ? "var(--red)"
                 : type === "success" ? "var(--green)"
                 : "var(--text-muted)";
}

/* ─────────────────────────────────────────────────────────── */
/* Helper: escape HTML chars to prevent XSS in innerHTML       */
/* ─────────────────────────────────────────────────────────── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ═══════════════════════════════════════════════════════════
   SECTION 7: TOAST NOTIFICATION
═══════════════════════════════════════════════════════════ */

function showToast(message, type = "success") {
  // Remove any existing toast first
  document.querySelectorAll(".toast").forEach(t => t.remove());

  const toast = document.createElement("div");
  toast.className   = `toast toast--${type}`;
  toast.textContent = message;
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("is-out");
    setTimeout(() => toast.remove(), 220);
  }, 3400);
}

/* ═══════════════════════════════════════════════════════════
   SECTION 8: CUSTOM CURSOR

   Two-layer system:
   • #cursor-dot  — snap-follows mouse (no delay)
   • #cursor-ring — lags behind slightly (CSS transition does the lag)

   Hover targets: any element with [data-cursor="hover"]
   The cursor ring expands on hover, shrinks on click.
═══════════════════════════════════════════════════════════ */

function initCursor() {
  // Only on desktop (pointer: fine = mouse, not touch)
  const isDesktop = window.matchMedia("(pointer: fine)").matches;
  if (!isDesktop) return;

  const dot  = document.getElementById("cursor-dot");
  const ring = document.getElementById("cursor-ring");
  if (!dot || !ring) return;

  let mouseX = 0, mouseY = 0;   // current mouse position
  let ringX  = 0, ringY  = 0;   // ring lags behind

  // Track mouse — dot snaps immediately
  document.addEventListener("mousemove", e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + "px";
    dot.style.top  = mouseY + "px";
  });

  // Ring follows with smooth lerping in rAF loop
  (function animateRing() {
    // Lerp (linear interpolation): move 18% of the gap each frame
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;

    ring.style.left = ringX + "px";
    ring.style.top  = ringY + "px";

    requestAnimationFrame(animateRing);
  })();

  // Change cursor state on hover of [data-cursor="hover"] elements
  document.addEventListener("mouseover", e => {
    if (e.target.closest("[data-cursor='hover']")) {
      document.body.setAttribute("data-cursor-state", "hover");
    }
  });

  document.addEventListener("mouseout", e => {
    if (e.target.closest("[data-cursor='hover']")) {
      document.body.removeAttribute("data-cursor-state");
    }
  });

  // Compress on mousedown, restore on mouseup
  document.addEventListener("mousedown", () => {
    document.body.setAttribute("data-cursor-state", "click");
  });

  document.addEventListener("mouseup", () => {
    // Check if still hovering something
    const hovering = document.querySelector("[data-cursor='hover']:hover");
    document.body.setAttribute(
      "data-cursor-state",
      hovering ? "hover" : ""
    );
    if (!hovering) document.body.removeAttribute("data-cursor-state");
  });

  // Hide cursor ring when mouse leaves page
  document.addEventListener("mouseleave", () => {
    dot.style.opacity  = "0";
    ring.style.opacity = "0";
  });
  document.addEventListener("mouseenter", () => {
    dot.style.opacity  = "1";
    ring.style.opacity = "0.55";
  });
}

/* ═══════════════════════════════════════════════════════════
   SECTION 9: MICRO-INTERACTION ENHANCEMENTS

   Button press ripple effect — adds a temporary .is-pressing
   class on mousedown which CSS animates, then removes it.
═══════════════════════════════════════════════════════════ */

function initButtonEffects() {
  document.addEventListener("mousedown", e => {
    const btn = e.target.closest(".btn");
    if (!btn) return;
    btn.classList.add("is-pressing");
    setTimeout(() => btn.classList.remove("is-pressing"), 200);
  });
}

/* ═══════════════════════════════════════════════════════════
   SECTION 10: ENTRY POINT

   DOMContentLoaded → everything starts here.
   Order matters:
   1. initCursor         (no network, instant)
   2. initButtonEffects  (no network, instant)
   3. wire up buttons    (no network)
   4. fetchProfile       (network request — shows loading until done)
═══════════════════════════════════════════════════════════ */

document.addEventListener("DOMContentLoaded", () => {

  // ── Start visual systems ───────────────────────────────
  initCursor();
  initButtonEffects();

  // ── Wire up Edit Profile button ─────────────────────────
  document.getElementById("editProfileBtn")?.addEventListener("click", buildEditModal);

  // ── Wire up Update / Skills shortcuts (same modal) ──────
  document.getElementById("editPersonalBtn")?.addEventListener("click", buildEditModal);
  document.getElementById("editSkillsBtn")?.addEventListener("click", buildEditModal);

  // ── Wire up Empty state CTA ──────────────────────────────
  document.getElementById("emptyEditBtn")?.addEventListener("click", buildEditModal);

  // ── Wire up Retry button in error state ─────────────────
  document.getElementById("retryBtn")?.addEventListener("click", fetchProfile);

  // ── Kick off data fetch — this drives everything else ───
  //    fetchProfile → updates state → calls renderProfile → updates DOM
  fetchProfile();

});
