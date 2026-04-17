// ============================================================
// routes/quizRoutes.js
// Registers all /api/quiz endpoints
// No file upload needed — all JSON in/out
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  getCategories,
  getQuestions,
  submitQuiz,
  getResults,
  saveResult,
} = require("../controllers/quizController");

// GET /api/quiz/categories → list all distinct categories
router.get("/categories", getCategories);

// GET /api/quiz/questions?category=DSA&difficulty=easy → fetch 10 random questions
router.get("/questions", getQuestions);

// POST /api/quiz/submit → submit answers, get score back
router.post("/submit", submitQuiz);

// POST /api/quiz/save-result → save pre-calculated score from local question bank
router.post("/save-result", saveResult);

// GET /api/quiz/results/:user_id → full quiz history for a user
router.get("/results/:user_id", getResults);

module.exports = router;
