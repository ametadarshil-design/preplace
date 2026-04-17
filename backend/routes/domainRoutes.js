// ============================================================
// routes/domainRoutes.js
// Registers all /api/domains endpoints
// ============================================================

const express = require("express");
const router  = express.Router(); // create a mini-app for routing

// Import the controller functions
const {
  getAllDomains,
  getUserProgress,
  updateUserProgress,
} = require("../controllers/domainController");

// GET /api/domains → fetch all domains
router.get("/", getAllDomains);

// GET /api/domains/progress/:user_id → fetch progress for one user
// NOTE: this must come BEFORE any generic "/:id" routes to avoid conflicts
router.get("/progress/:user_id", getUserProgress);

// POST /api/domains/progress → insert or update progress
router.post("/progress", updateUserProgress);

module.exports = router;
