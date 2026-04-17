// ============================================================
// controllers/quizController.js
// Handles quiz categories, question fetching, submission & results
// ============================================================

const pool = require("../config/db"); // shared MySQL pool

// ─────────────────────────────────────────────
// GET /api/quiz/categories
// Returns all distinct category names from quiz_questions
// ─────────────────────────────────────────────
const getCategories = async (req, res) => {
  try {
    // DISTINCT ensures we don't get duplicate category names
    const [rows] = await pool.query(
      "SELECT DISTINCT category FROM quiz_questions ORDER BY category"
    );

    // Map rows to a plain array of strings for convenience
    const categories = rows.map((r) => r.category);

    res.json({ success: true, data: categories });
  } catch (err) {
    console.error("getCategories error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch categories" });
  }
};

// ─────────────────────────────────────────────
// GET /api/quiz/questions?category=DSA&difficulty=easy
// Returns up to 10 random questions matching filters
// Does NOT return correct_answer (to prevent cheating)
// ─────────────────────────────────────────────
const getQuestions = async (req, res) => {
  try {
    const { category, difficulty } = req.query; // read from query string

    if (!category || !difficulty) {
      return res.status(400).json({
        success: false,
        error: "Both category and difficulty query params are required",
      });
    }

    // ORDER BY RAND() gives random questions each time
    // LIMIT 10 ensures we send exactly 10 questions
    const sql = `
      SELECT id, question, options
      FROM quiz_questions
      WHERE category = ? AND difficulty = ?
      ORDER BY RAND()
      LIMIT 10
    `;

    const [rows] = await pool.query(sql, [category, difficulty]);

    // Parse options from JSON string to a real JS array
    // (MySQL stores JSON columns as strings, so we need to parse them)
    const questions = rows.map((q) => ({
      id: q.id,
      question: q.question,
      options: typeof q.options === "string" ? JSON.parse(q.options) : q.options,
    }));

    res.json({ success: true, data: questions });
  } catch (err) {
    console.error("getQuestions error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch questions" });
  }
};

// ─────────────────────────────────────────────
// POST /api/quiz/submit
// Body: { user_id, category, difficulty, answers: [{question_id, selected_answer}] }
// Compares answers against DB, calculates score, saves to quiz_results
// ─────────────────────────────────────────────
const submitQuiz = async (req, res) => {
  try {
    const { user_id, category, difficulty, answers } = req.body;

    // Basic validation
    if (!user_id || !category || !difficulty || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        error: "user_id, category, difficulty, and answers[] are required",
      });
    }

    // Extract just the question IDs from the submitted answers
    const questionIds = answers.map((a) => a.question_id);

    if (questionIds.length === 0) {
      return res.status(400).json({ success: false, error: "No answers provided" });
    }

    // Fetch correct answers from DB for only the submitted question IDs
    // Using IN (?) — mysql2 automatically expands the array into SQL placeholders
    const [correctRows] = await pool.query(
      "SELECT id, correct_answer FROM quiz_questions WHERE id IN (?)",
      [questionIds]
    );

    // Build a lookup map: { question_id: correct_answer }
    const correctMap = {};
    correctRows.forEach((row) => {
      correctMap[row.id] = row.correct_answer;
    });

    // Compare each submitted answer to the correct answer
    let score = 0;
    const correctAnswers = []; // used for the response so user knows what was right

    answers.forEach((ans) => {
      const correct = correctMap[ans.question_id];
      const isCorrect = ans.selected_answer === correct;
      if (isCorrect) score++; // increment score for each correct answer

      correctAnswers.push({
        question_id: ans.question_id,
        selected: ans.selected_answer,
        correct,
        is_correct: isCorrect,
      });
    });

    const total = answers.length; // total questions attempted

    // Save the quiz result to the quiz_results table
    const insertSql = `
      INSERT INTO quiz_results (user_id, category, difficulty, score, total, attempted_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;
    await pool.query(insertSql, [user_id, category, difficulty, score, total]);

    res.json({
      success: true,
      data: {
        score,
        total,
        correct_answers: correctAnswers,
      },
    });
  } catch (err) {
    console.error("submitQuiz error:", err.message);
    res.status(500).json({ success: false, error: "Failed to submit quiz" });
  }
};

// ─────────────────────────────────────────────
// GET /api/quiz/results/:user_id
// Fetch full quiz history for a user, latest first
// ─────────────────────────────────────────────
const getResults = async (req, res) => {
  try {
    const { user_id } = req.params;

    const [rows] = await pool.query(
      "SELECT * FROM quiz_results WHERE user_id = ? ORDER BY attempted_at DESC",
      [user_id]
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error("getResults error:", err.message);
    res.status(500).json({ success: false, error: "Failed to fetch quiz results" });
  }
};

// ─────────────────────────────────────────────
// POST /api/quiz/save-result
// Body: { user_id, category, difficulty, score, total }
// Directly saves a pre-calculated score from the frontend quiz bank
// Used when quiz questions come from the local JS question bank (not DB)
// ─────────────────────────────────────────────
const saveResult = async (req, res) => {
  try {
    const { user_id, category, difficulty, score, total } = req.body;

    if (!user_id || !category || !difficulty || score === undefined || !total) {
      return res.status(400).json({
        success: false,
        error: "user_id, category, difficulty, score, and total are required",
      });
    }

    const sql = `
      INSERT INTO quiz_results (user_id, category, difficulty, score, total, attempted_at)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;
    await pool.query(sql, [user_id, category, difficulty, score, total]);

    res.json({ success: true, message: "Result saved" });
  } catch (err) {
    console.error("saveResult error:", err.message);
    res.status(500).json({ success: false, error: "Failed to save result" });
  }
};

module.exports = { getCategories, getQuestions, submitQuiz, getResults, saveResult };

