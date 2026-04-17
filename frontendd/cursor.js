/* ============================================================
   cursor.js — Shared custom cursor for all pages
   
   HOW TO USE IN ANY PAGE:
   1. Add to <head>:  <link rel="stylesheet" href="cursor.css">
   2. Add after <body>:
         <div id="cursor-dot"  aria-hidden="true"></div>
         <div id="cursor-ring" aria-hidden="true"></div>
   3. Add before </body>: <script src="cursor.js"></script>
   
   HOW IT WORKS:
   • #cursor-dot  snaps to mouse instantly
   • #cursor-ring lerps (smooth follows) 18% per animation frame
   • Elements with data-cursor="hover" trigger the expand state
   • <input> / <textarea> trigger the text-cursor state
   ============================================================ */

(function () {
  "use strict";

  // Only activate on real pointer devices (mouse/trackpad), not touch screens
  if (!window.matchMedia("(pointer: fine)").matches) return;

  document.addEventListener("DOMContentLoaded", function () {
    const dot  = document.getElementById("cursor-dot");
    const ring = document.getElementById("cursor-ring");

    // If the HTML divs are missing, bail out gracefully
    if (!dot || !ring) {
      console.warn("cursor.js: #cursor-dot or #cursor-ring not found in HTML.");
      return;
    }

    /* ── Mouse position tracking ────────────────────────── */
    let mouseX = -100; // start off-screen so it doesn't flash at (0,0)
    let mouseY = -100;
    let ringX  = -100;
    let ringY  = -100;

    document.addEventListener("mousemove", function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;

      // Dot follows instantly — no delay
      dot.style.left = mouseX + "px";
      dot.style.top  = mouseY + "px";
    });

    /* ── Ring lerp animation loop ───────────────────────── */
    // Runs on every animation frame (60fps+)
    // Moves 18% of the remaining gap each frame = smooth trailing effect
    (function animateRing() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;

      ring.style.left = ringX + "px";
      ring.style.top  = ringY + "px";

      requestAnimationFrame(animateRing);
    })();

    /* ── Hover state: buttons, links, [data-cursor="hover"] */
    document.addEventListener("mouseover", function (e) {
      const el = e.target;

      // Text input → show a caret-style cursor
      if (el.matches("input[type='text'], input[type='email'], input[type='password'], textarea, [contenteditable]")) {
        document.body.setAttribute("data-cursor-state", "text");
        return;
      }

      // Hoverable interactive element → expand ring
      if (el.closest("a, button, [data-cursor='hover'], label[for], select")) {
        document.body.setAttribute("data-cursor-state", "hover");
      }
    });

    document.addEventListener("mouseout", function (e) {
      const el = e.target;
      if (
        el.matches("input, textarea, [contenteditable]") ||
        el.closest("a, button, [data-cursor='hover'], label[for], select")
      ) {
        document.body.removeAttribute("data-cursor-state");
      }
    });

    /* ── Click state: compress on press ─────────────────── */
    document.addEventListener("mousedown", function () {
      document.body.setAttribute("data-cursor-state", "click");
    });

    document.addEventListener("mouseup", function () {
      // After release, check if still hovering something interactive
      const hoverEl = document.querySelector(
        "a:hover, button:hover, [data-cursor='hover']:hover"
      );
      if (hoverEl) {
        document.body.setAttribute("data-cursor-state", "hover");
      } else {
        document.body.removeAttribute("data-cursor-state");
      }
    });

    /* ── Hide cursor when mouse leaves the window ────────── */
    document.addEventListener("mouseleave", function () {
      dot.style.opacity  = "0";
      ring.style.opacity = "0";
    });

    document.addEventListener("mouseenter", function () {
      dot.style.opacity  = "1";
      ring.style.opacity = "0.5";
    });
  });

})();
