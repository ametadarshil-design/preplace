// ============================================================
// controllers/profileController.js
// Handles create, update, and fetch of user profiles
// Profile photos are uploaded via Multer (not stored as URLs)
// ============================================================

const pool = require("../config/db"); // shared MySQL pool
const fs   = require("fs");           // Node built-in file system module
const path = require("path");         // Node built-in path utility

// ─────────────────────────────────────────────
// POST /api/profile
// Create a new profile for the first time
// Accepts multipart/form-data (because of photo upload)
// Fields: name, college, branch, year, skills, bio + optional photo
// ─────────────────────────────────────────────
const createProfile = async (req, res) => {
  try {
    const { user_id, name, college, branch, year, skills, bio } = req.body;

    // Validate that the essential fields are present
    if (!user_id || !name) {
      return res.status(400).json({ success: false, error: "user_id and name are required" });
    }

    // If a photo was uploaded, req.file will be set by Multer
    // Store the relative path (e.g. "uploads/photo_123.jpg") in the DB
    const photo_url = req.file ? req.file.path.replace(/\\/g, "/") : null;

    const sql = `
      INSERT INTO profiles (user_id, name, college, branch, year, skills, bio, photo_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.query(sql, [
      user_id, name, college, branch, year, skills, bio, photo_url,
    ]);

    res.json({
      success: true,
      message: "Profile created successfully",
      profile_id: result.insertId,
    });
  } catch (err) {
    console.error("createProfile error:", err.message);

    // If a file was uploaded but DB failed, delete the orphan file
    if (req.file) fs.unlink(req.file.path, () => {});

    res.status(500).json({ success: false, error: "Failed to create profile" });
  }
};

// ─────────────────────────────────────────────
// PUT /api/profile/:user_id
// Update existing profile fields
// Also allows replacing the profile photo
// ─────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { name, college, branch, year, skills, bio } = req.body;

    // Check if a new photo was uploaded
    const newPhoto = req.file ? req.file.path.replace(/\\/g, "/") : null;

    // If a new photo was uploaded, delete the old file from disk first
    if (newPhoto) {
      // Fetch old photo_url from DB before overwriting it
      const [existing] = await pool.query(
        "SELECT photo_url FROM profiles WHERE user_id = ?",
        [user_id]
      );

      if (existing.length > 0 && existing[0].photo_url) {
        const oldPath = existing[0].photo_url;
        // Delete old file asynchronously — ignore any error (file may already be gone)
        fs.unlink(oldPath, (err) => {
          if (err) console.warn("Old photo not deleted:", err.message);
        });
      }
    }

    // Build dynamic SQL: only update photo_url if a new photo was provided
    const sql = newPhoto
      ? `UPDATE profiles SET name=?, college=?, branch=?, year=?, skills=?, bio=?, photo_url=?
         WHERE user_id=?`
      : `UPDATE profiles SET name=?, college=?, branch=?, year=?, skills=?, bio=?
         WHERE user_id=?`;

    const params = newPhoto
      ? [name, college, branch, year, skills, bio, newPhoto, user_id]
      : [name, college, branch, year, skills, bio, user_id];

    await pool.query(sql, params);

    res.json({ success: true, message: "Profile updated successfully" });
  } catch (err) {
    console.error("updateProfile error:", err.message);
    if (req.file) fs.unlink(req.file.path, () => {}); // clean up orphan file
    res.status(500).json({ success: false, error: "Failed to update profile" });
  }
};

// ─────────────────────────────────────────────
// GET /api/profile/:user_id
// Fetch complete profile data including photo_url
// ─────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const { user_id } = req.params;

    const [rows] = await pool.query(
      "SELECT * FROM profiles WHERE user_id = ?",
      [user_id]
    );

    if (rows.length === 0) {
      // It's not an error if no profile exists yet — just return empty
      return res.json({ success: true, data: null, message: "No profile found" });
    }

    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("getProfile error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch profile" });
  }
};

module.exports = { createProfile, updateProfile, getProfile };
