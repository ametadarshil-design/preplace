// ============================================================
// controllers/domainController.js
// Handles all business logic for domains and user progress
// ============================================================

const pool = require("../config/db"); // import the shared MySQL pool

// ─────────────────────────────────────────────
// GET /api/domains
// Returns all rows from the domains table
// ─────────────────────────────────────────────
const getAllDomains = async (req, res) => {
  try {
    // Run a simple SELECT — pool.query() returns [rows, fields]
    const [rows] = await pool.query("SELECT * FROM domains");

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("getAllDomains error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch domains" });
  }
};

// ─────────────────────────────────────────────
// GET /api/domains/progress/:user_id
// Returns domain name + progress % for a specific user
// ─────────────────────────────────────────────
const getUserProgress = async (req, res) => {
  try {
    const { user_id } = req.params; // get user_id from URL parameter

    // JOIN user_progress with domains to get domain name alongside progress
    const sql = `
      SELECT
        d.id          AS domain_id,
        d.name        AS domain_name,
        d.description,
        d.icon_url,
        COALESCE(up.progress_percent, 0) AS progress_percent,
        up.last_updated
      FROM domains d
      LEFT JOIN user_progress up
        ON d.id = up.domain_id AND up.user_id = ?
      ORDER BY d.id
    `;

    const [rows] = await pool.query(sql, [user_id]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("getUserProgress error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch progress" });
  }
};

// ─────────────────────────────────────────────
// POST /api/domains/progress
// Body: { user_id, domain_id, progress_percent }
// INSERT if new, UPDATE if row already exists
// ─────────────────────────────────────────────
const updateUserProgress = async (req, res) => {
  try {
    const { user_id, domain_id, progress_percent } = req.body;

    // Validate required fields
    if (!user_id || !domain_id || progress_percent === undefined) {
      return res.status(400).json({
        success: false,
        error: "user_id, domain_id, and progress_percent are required",
      });
    }

    // INSERT ... ON DUPLICATE KEY UPDATE:
    // If (user_id, domain_id) pair already exists → update progress_percent
    // Otherwise → insert a new row
    // This requires a UNIQUE constraint on (user_id, domain_id) in user_progress table
    const sql = `
      INSERT INTO user_progress (user_id, domain_id, progress_percent, last_updated)
      VALUES (?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        progress_percent = VALUES(progress_percent),
        last_updated     = NOW()
    `;

    await pool.query(sql, [user_id, domain_id, progress_percent]);

    res.json({ success: true, message: "Progress updated successfully" });
  } catch (err) {
    console.error("updateUserProgress error:", err.message);
    res.status(500).json({ success: false, error: "Failed to update progress" });
  }
};

// Export all three controllers so routes can use them
module.exports = { getAllDomains, getUserProgress, updateUserProgress };
