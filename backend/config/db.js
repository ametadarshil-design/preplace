// ============================================================
// config/db.js — MySQL Connection Pool using mysql2/promise
// This file creates a reusable pool so we don't reconnect
// every time a route is called.
// ============================================================

const mysql = require("mysql2/promise"); // promise-based mysql2 driver
const dotenv = require("dotenv");

dotenv.config(); // load variables from .env file into process.env

// Create a connection POOL (not a single connection).
// A pool manages multiple connections automatically — much better for production.
const pool = mysql.createPool({
  host: process.env.DB_HOST,         // e.g. localhost
  user: process.env.DB_USER,         // e.g. root
  password: process.env.DB_PASSWORD, // your MySQL password
  database: process.env.DB_NAME,     // e.g. placementprep
  waitForConnections: true,          // queue requests if all connections are busy
  connectionLimit: 10,               // max 10 simultaneous connections
  queueLimit: 0,                     // unlimited queue size
});

// Test the connection once at startup so we know it works
pool.getConnection()
  .then((conn) => {
    console.log("MySQL connected successfully ✅");
    conn.release(); // always release the connection back to the pool
  })
  .catch((err) => {
    console.error("MySQL connection failed ❌:", err.message);
    process.exit(1); // crash early if DB is unreachable
  });

module.exports = pool; // export the pool so routes can use it
