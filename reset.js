require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const fs   = require("fs");
const path = require("path");

const DB_PATH = process.env.DB_PATH || path.join(__dirname, "../../bido.db");

if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
  console.log("✅  Database deleted:", DB_PATH);
} else {
  console.log("ℹ️   No database found at:", DB_PATH);
}

// Re-run schema + seed
require("./schema").initializeDatabase();
require("./seed");
