/**
 * Centralized error handling middleware.
 * Ensures all errors are returned in consistent JSON format.
 */
function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ERROR ${req.method} ${req.originalUrl}:`, err.message);

  // SQLite unique constraint violation
  if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
    return res.status(409).json({ success: false, error: "A record with this value already exists.", detail: err.message });
  }

  // SQLite foreign key violation
  if (err.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
    return res.status(400).json({ success: false, error: "Referenced record does not exist.", detail: err.message });
  }

  // Express JSON parse errors
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, error: "Invalid JSON in request body." });
  }

  // Validation errors
  if (err.name === "ValidationError") {
    return res.status(422).json({ success: false, error: err.message });
  }

  // Default 500
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    error: process.env.NODE_ENV === "production" ? "Internal server error." : err.message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
}

module.exports = errorHandler;
