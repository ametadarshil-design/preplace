// ============================================================
// routes/profileRoutes.js
// Registers all /api/profile endpoints
// Also sets up Multer middleware for profile photo uploads
// ============================================================

const express = require("express");
const router  = express.Router();
const multer  = require("multer");
const path    = require("path");
const fs      = require("fs");

// ── Multer storage configuration for profile photos ──────────
const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "uploads/"; // all files go into /uploads
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); // auto-create if missing
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Prefix with "photo_" + timestamp + original extension to avoid name collisions
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `photo_${Date.now()}${ext}`);
  },
});

// Only allow common image types for profile photos
const photoFilter = (req, file, cb) => {
  const allowed = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
  if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
    cb(null, true); // accept the file
  } else {
    cb(new Error("Only JPG, JPEG, PNG, WEBP, or GIF images are allowed"));
  }
};

// Multer instance for profile photo — max 3MB
const uploadPhoto = multer({
  storage: photoStorage,
  fileFilter: photoFilter,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB limit
});

// ── Import controller functions ───────────────────────────────
const {
  createProfile,
  updateProfile,
  getProfile,
} = require("../controllers/profileController");

// POST /api/profile → create new profile
// uploadPhoto.single("photo") → Multer processes the "photo" file field
// If no file is sent, req.file will simply be undefined (not an error)
router.post("/", uploadPhoto.single("photo"), createProfile);

// PUT /api/profile/:user_id → update existing profile
router.put("/:user_id", uploadPhoto.single("photo"), updateProfile);

// GET /api/profile/:user_id → fetch profile data
router.get("/:user_id", getProfile);

// ── Multer error handler for this router ─────────────────────
// Catches file size / type errors from Multer and sends a clean JSON response
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ success: false, error: err.message });
  }
  next(err);
});

module.exports = router;
