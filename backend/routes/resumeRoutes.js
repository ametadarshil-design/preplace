// ============================================================
// routes/resumeRoutes.js
// Registers all /api/resume endpoints
// Also sets up Multer middleware for resume file uploads
//
// ROOT CAUSE FIX: The original code caused "download instead of upload"
// because the frontend was using JSON.stringify(file) instead of FormData.
// This route correctly receives files via multipart/form-data using Multer.
// ============================================================

const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const path    = require("path");
const fs      = require("fs");

// ── Multer storage configuration for resumes ─────────────────
const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/"; // store resumes in the same uploads folder
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Use timestamp prefix to ensure unique filenames even if same name is uploaded twice
    cb(null, `${Date.now()}_${file.originalname}`);
  },
});

// Only allow PDF, DOC, DOCX for resumes
const resumeFilter = (req, file, cb) => {
  const allowed = [".pdf", ".doc", ".docx"];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true); // accept file
  } else {
    // Pass error — will be caught by the error handler below
    cb(new Error("Only PDF, DOC, DOCX files are allowed"));
  }
};

// Multer instance for resumes — max 5MB
const uploadResume = multer({
  storage: resumeStorage,
  fileFilter: resumeFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// ── Import controller functions ───────────────────────────────
const {
  uploadResume: uploadResumeCtrl,
  getResume,
  deleteResume,
} = require("../controllers/resumeController");

// POST /api/resume/upload → upload resume file
// Field name in form-data MUST be "resume" (matching the Multer config)
router.post("/upload", uploadResume.single("resume"), uploadResumeCtrl);

// GET /api/resume/:user_id → get all resumes for a user
router.get("/:user_id", getResume);

// DELETE /api/resume/:id → delete resume by row ID (not user_id)
router.delete("/:id", deleteResume);

// ── Multer error handler for this router ─────────────────────
// If Multer rejects the file (wrong type or too large), this sends a clean response
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // MulterError codes: LIMIT_FILE_SIZE, LIMIT_UNEXPECTED_FILE, etc.
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ success: false, error: "File too large. Maximum size is 5MB" });
    }
    return res.status(400).json({ success: false, error: err.message });
  }
  if (err && err.message) {
    // fileFilter errors (wrong type)
    return res.status(400).json({ success: false, error: err.message });
  }
  next(err);
});

module.exports = router;
