// ============================================================
// controllers/resumeController.js
// Handles resume file upload, fetch, and delete
// This FIXES the "downloading instead of uploading" bug:
//   - Uses Multer to properly receive the file on the server
//   - Saves metadata to the resumes table
//   - Supports delete so users can re-upload
// ============================================================

const pool = require("../config/db"); // shared MySQL pool
const fs   = require("fs");           // for deleting files from disk
const path = require("path");         // for building file paths

// ─────────────────────────────────────────────
// POST /api/resume/upload
// Accepts: multipart/form-data, field name = "resume"
// Saves file to /uploads, saves metadata to resumes table
// ─────────────────────────────────────────────
const uploadResume = async (req, res) => {
  try {
    // req.file is set by Multer middleware in the route
    // If it's undefined, something went wrong before reaching this controller
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file uploaded" });
    }

    const { user_id } = req.body; // get user_id from the form data body

    if (!user_id) {
      // Clean up the file Multer already saved since we can't proceed
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ success: false, error: "user_id is required" });
    }

    // Normalize the path separator for cross-platform compatibility
    const filePath = req.file.path.replace(/\\/g, "/");
    const originalFilename = req.file.originalname;

    // Insert into the existing resumes table
    const sql = `
      INSERT INTO resumes (user_id, original_filename, file_path, uploaded_at)
      VALUES (?, ?, ?, NOW())
    `;

    const [result] = await pool.query(sql, [user_id, originalFilename, filePath]);

    res.json({
      success: true,
      message: "Resume uploaded successfully",
      data: {
        resume_id: result.insertId,
        filePath,
        original_filename: originalFilename,
      },
    });
  } catch (err) {
    console.error("uploadResume error:", err.message);
    // If DB insert failed, delete the already-saved file to avoid orphan files
    if (req.file) fs.unlink(req.file.path, () => {});
    res.status(500).json({ success: false, error: "Failed to upload resume" });
  }
};

// ─────────────────────────────────────────────
// GET /api/resume/:user_id
// Fetch all uploaded resume info for a user
// ─────────────────────────────────────────────
const getResume = async (req, res) => {
  try {
    const { user_id } = req.params;

    const [rows] = await pool.query(
      "SELECT * FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC",
      [user_id]
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("getResume error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch resumes" });
  }
};

// ─────────────────────────────────────────────
// DELETE /api/resume/:id
// Deletes resume DB record AND the actual file from disk
// Allows the user to re-upload a fresh resume
// ─────────────────────────────────────────────
const deleteResume = async (req, res) => {
  try {
    const { id } = req.params; // resume row ID (not user_id)

    // First, fetch the file path from DB so we can delete the file
    const [rows] = await pool.query(
      "SELECT file_path FROM resumes WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: "Resume not found" });
    }

    const filePath = rows[0].file_path;

    // Delete the actual file from the uploads folder
    // fs.unlink is async — we use a callback to handle errors
    fs.unlink(filePath, (fsErr) => {
      if (fsErr) {
        // File may already be gone — just log it, don't crash the route
        console.warn("File delete warning:", fsErr.message);
      }
    });

    // Delete the DB record after scheduling file deletion
    await pool.query("DELETE FROM resumes WHERE id = ?", [id]);

    res.json({ success: true, message: "Resume deleted successfully" });
  } catch (err) {
    console.error("deleteResume error:", err.message);
    res.status(500).json({ success: false, error: "Failed to delete resume" });
  }
};

module.exports = { uploadResume, getResume, deleteResume };
