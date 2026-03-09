const Database = require("better-sqlite3");
const path = require("path");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "../../bido.db");

let _db = null;

/**
 * Returns a singleton database connection.
 */
function getDB() {
  if (!_db) {
    _db = new Database(DB_PATH, {
      verbose: process.env.NODE_ENV === "development" ? console.log : null,
    });
    // Enable WAL mode for better concurrent read performance
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    _db.pragma("synchronous = NORMAL");
  }
  return _db;
}

module.exports = { getDB };
