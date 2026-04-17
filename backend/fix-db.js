// fix-db.js — Run once to fix the resumes table schema
// Supports older MySQL versions (no IF NOT EXISTS in ALTER TABLE)

const mysql  = require("mysql2/promise");
const dotenv = require("dotenv");

dotenv.config();

async function columnExists(pool, table, column) {
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [process.env.DB_NAME || "placementprep", table, column]
  );
  return rows[0].cnt > 0;
}

(async () => {
  let pool;
  try {
    pool = mysql.createPool({
      host:     process.env.DB_HOST     || "localhost",
      user:     process.env.DB_USER     || "root",
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME     || "placementprep",
    });

    console.log("\n🔍 Current resumes table:");
    const [before] = await pool.query("DESCRIBE resumes");
    before.forEach(c => console.log("  ", c.Field, "—", c.Type));

    // Columns to add to resumes table
    const columnsToAdd = [
      { name: "original_filename", def: "VARCHAR(255)" },
      { name: "file_path",         def: "VARCHAR(500)" },
      { name: "uploaded_at",       def: "TIMESTAMP DEFAULT CURRENT_TIMESTAMP" },
    ];

    console.log("\n🔧 Fixing resumes table...");
    for (const col of columnsToAdd) {
      const exists = await columnExists(pool, "resumes", col.name);
      if (exists) {
        console.log(`  ✅ Column '${col.name}' already exists — skipping`);
      } else {
        await pool.query(`ALTER TABLE resumes ADD COLUMN ${col.name} ${col.def}`);
        console.log(`  ✅ Added column: ${col.name} ${col.def}`);
      }
    }

    console.log("\n✅ resumes table now has:");
    const [after] = await pool.query("DESCRIBE resumes");
    after.forEach(c => console.log("  ", c.Field, "—", c.Type));

    // Verify all other required tables
    const required = ["profiles", "domains", "user_progress", "quiz_results", "quiz_questions"];
    console.log("\n🔍 Checking required tables...");
    const [tables] = await pool.query("SHOW TABLES");
    const existing = tables.map(r => Object.values(r)[0]);
    required.forEach(t => {
      const ok = existing.includes(t);
      console.log(`  ${ok ? "✅" : "❌"} ${t}: ${ok ? "OK" : "MISSING — run CREATE TABLE SQL from the guide!"}`);
    });

    console.log("\n🎉 Database is ready. Now run: node server.js\n");
    process.exit(0);
  } catch (err) {
    console.error("\n❌ Fatal error:", err.message);
    console.error("\nCheck:");
    console.error("  1. MySQL is running (start XAMPP or MySQL service)");
    console.error('  2. DB_PASSWORD in .env matches your MySQL password');
    console.error("  3. Database 'placementprep' exists");
    process.exit(1);
  }
})();
