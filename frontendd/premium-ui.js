/* ============================================================
   premium-ui.js  —  Shared micro-interactions
   
   1. Scroll progress bar (2px brand blue line at top)
   2. Reveal-on-scroll (IntersectionObserver, one-shot)
   3. Navbar scroll shadow (.scrolled class)
   4. Button press feedback

   Add before </body>:
       <script src="premium-ui.js"></script>
   ============================================================ */

(function () {
  "use strict";

  /* ── 1. Scroll Progress Bar ─────────────────────────────── */
  function initScrollProgress() {
    // Create the bar element if it doesn't already exist
    let bar = document.getElementById("scrollProgress");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "scrollProgress";
      document.body.prepend(bar);
    }

    function updateProgress() {
      const scrollTop    = window.scrollY;
      const docHeight    = document.documentElement.scrollHeight - window.innerHeight;
      const pct          = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      bar.style.width    = pct.toFixed(2) + "%";
    }

    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress(); // run once on load
  }

  /* ── 2. Reveal on Scroll ────────────────────────────────── */
  function initRevealOnScroll() {
    // Elements with class .reveal get animated in when they enter the viewport
    const els = document.querySelectorAll(".reveal");
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            // Once revealed, stop observing (one-shot animation)
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold:  0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    els.forEach((el) => observer.observe(el));
  }

  /* ── 3. Navbar Scroll Shadow ────────────────────────────── */
  // Adds .scrolled class to .navbar when page is scrolled down
  function initNavbarScroll() {
    const nav = document.querySelector(".navbar");
    if (!nav) return;

    function toggleShadow() {
      nav.classList.toggle("scrolled", window.scrollY > 10);
    }

    window.addEventListener("scroll", toggleShadow, { passive: true });
    toggleShadow();
  }

  /* ── 4. Button Press Feedback ───────────────────────────── */
  // Adds .is-pressing class on any .btn mousedown for a tactile feel
  function initButtonFeedback() {
    document.addEventListener("mousedown", (e) => {
      const btn = e.target.closest(".btn, .btn-primary, .btn-secondary, .full-btn, .upload-label");
      if (!btn) return;
      btn.classList.add("is-pressing");
      setTimeout(() => btn.classList.remove("is-pressing"), 180);
    });
  }

  /* ── 5. Auto-add .reveal to major sections ──────────────── */
  // If a developer hasn't manually added .reveal class, we can
  // auto-target common sections for the reveal effect.
  function autoReveal() {
    const selectors = [
      ".stat-card",
      ".card",
      ".feature-card",
      ".step",
      ".quiz-card",
      ".welcome-banner",
    ];

    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el, i) => {
        if (!el.classList.contains("reveal")) {
          el.classList.add("reveal");
          // Stagger delay based on index (capped at 5 items)
          el.style.transitionDelay = `${Math.min(i, 5) * 0.05}s`;
        }
      });
    });
  }

  /* ── Init on DOM ready ──────────────────────────────────── */
  document.addEventListener("DOMContentLoaded", function () {
    initScrollProgress();
    autoReveal();           // must come before initRevealOnScroll
    initRevealOnScroll();
    initNavbarScroll();
    initButtonFeedback();
  });

})();
