const { openDb } = require("../src/db");

// Default: PostgreSQL in-memory lewat PGlite, jadi npm test tidak butuh instalasi apa pun.
// Jika TEST_DATABASE_URL diisi, tes dijalankan pada PostgreSQL sungguhan (skema direset).
async function makeTestDb() {
  if (process.env.TEST_DATABASE_URL) {
    const { Pool } = require("pg");
    const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
    await pool.query("DROP SCHEMA public CASCADE");
    await pool.query("CREATE SCHEMA public");
    await pool.end();
    return openDb({ url: process.env.TEST_DATABASE_URL });
  }
  return openDb({ url: "", dir: "memory://" });
}

module.exports = { makeTestDb };
