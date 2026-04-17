

const express        = require("express");
const cors           = require("cors");
const session        = require("express-session");
const bcrypt         = require("bcrypt");
const dotenv         = require("dotenv");
const path           = require("path");
const fs             = require("fs");

dotenv.config(); // must be called before any process.env usage

const app  = express();
const PORT = process.env.PORT || 5000;

// ── CORS ─────────────────────────────────────────────────────

app.use(cors({
  origin: function (origin, callback) {
   
    const allowed = [
      "http://localhost:5500",
      "http://127.0.0.1:5500",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:5000",
    ];
    if (!origin || origin === "null" || allowed.includes(origin)) {
      callback(null, true);
    } else {
      // In development we allow everything — remove this in production
      callback(null, true);
    }
  },
  credentials: true, // required when sending cookies (sessions)
}));

// ── Body Parsers ──────────────────────────────────────────────
app.use(express.json());                        // parse JSON bodies
app.use(express.urlencoded({ extended: true })); // parse form data (text fields)

// ── Session Setup ─────────────────────────────────────────────
app.use(session({
  secret: "prepnest_secret_key",   // change this in production!
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000,  // 1 day in milliseconds
    httpOnly: true,                // prevents JS from reading the cookie
  },
}));

// ── Static Files ──────────────────────────────────────────────

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir); // auto-create /uploads
app.use("/uploads", express.static("uploads"));

// ── Import the existing MySQL callback connection ─────────────

const mysql = require("mysql2");
const connection = mysql.createConnection({
  host:     process.env.DB_HOST     || "localhost",
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "placementprep",
});

connection.connect((err) => {
  if (err) {
    console.error("Legacy DB connection error:", err.message);
  } else {
    console.log("MySQL connected successfully ✅");
  }
});

// ── NEW API ROUTES ────────────────────────────────────────────

const domainRoutes  = require("./routes/domainRoutes");
const profileRoutes = require("./routes/profileRoutes");
const quizRoutes    = require("./routes/quizRoutes");
const resumeRoutes  = require("./routes/resumeRoutes");

app.use("/api/domains", domainRoutes);   
app.use("/api/profile", profileRoutes);   
app.use("/api/quiz",    quizRoutes);      
app.use("/api/resume",  resumeRoutes);    


app.post("/register", async (req, res) => {
  const { name, email, password, branch, graduation_year } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = `
      INSERT INTO users (name, email, password, branch, graduation_year)
      VALUES (?, ?, ?, ?, ?)
    `;
    connection.query(sql, [name, email, hashedPassword, branch, graduation_year], (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: "User already exists or DB error" });
      }
      res.json({ message: "User Registered Successfully ✅" });
    });
  } catch (err) {
    res.status(500).json({ message: "Server Error" });
  }
});

// ── LOGIN ─────────────────────────────────────────────────────
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  const sql = "SELECT * FROM users WHERE email = ?";
  connection.query(sql, [email], async (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    if (result.length === 0) return res.status(400).json({ message: "User not found" });
    const user = result[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Wrong password" });
    req.session.user_id   = user.id;
    req.session.user_name = user.name;
    res.json({ message: "Login successful", user: user });
  });
});

// ── SAVE RESUME  ─────────────────
app.post("/save-resume", (req, res) => {
  try {
    const { content } = req.body;
    const user_id = req.session.user_id;
    if (!user_id || !content) {
      return res.status(400).json({ message: "Missing data" });
    }
    const sql = "INSERT INTO resumes (user_id, content) VALUES (?, ?)";
    connection.query(sql, [user_id, content], (err, result) => {
      if (err) {
        console.log("SQL ERROR:", err);
        return res.status(500).json({ message: "DB Error" });
      }
      res.json({ message: "Resume saved successfully ✅" });
    });
  } catch (error) {
    console.log("SERVER ERROR:", error);
    res.status(500).json({ message: "Server crash" });
  }
});

// ── GET RESUME (legacy) ───────────────────────────────────────
app.get("/get-resume", (req, res) => {
  const user_id = req.session.user_id;
  if (!user_id) return res.status(401).json({ message: "Not logged in" });
  const sql = "SELECT * FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1";
  connection.query(sql, [user_id], (err, result) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    if (result.length === 0) return res.json({ found: false });
    res.json({ found: true, content: result[0].content });
  });
});


app.get("/me", (req, res) => {
  if (req.session.user_id) {
    res.json({ loggedIn: true, user_id: req.session.user_id, name: req.session.user_name });
  } else {
    res.json({ loggedIn: false });
  }
});

// ── LOGOUT ───────────────────────────────────────────────────
app.post("/logout", (req, res) => {
  req.session.destroy();
  res.json({ message: "Logged out ✅" });
});

// ── 404 CATCH-ALL ─────────────────────────────────────────────

app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.url} not found` });
});

// ── GLOBAL ERROR HANDLER ──────────────────────────────────────

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ success: false, error: "Internal Server Error" });
});

// ── START SERVER ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} 🚀`);
  console.log(`API base URL: http://localhost:${PORT}`);
});