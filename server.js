require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

const { initializeDatabase } = require("./src/db/schema");
const errorHandler = require("./src/middleware/errorHandler");

// ── Route imports ──────────────────────────────────────────────────────────
const authRoutes         = require("./src/routes/auth");
const dashboardRoutes    = require("./src/routes/dashboard");
const fellowRoutes       = require("./src/routes/fellows");
const patentRoutes       = require("./src/routes/patents");
const startupRoutes      = require("./src/routes/startups");
const projectRoutes      = require("./src/routes/projects");
const programRoutes      = require("./src/routes/programs");
const universityRoutes   = require("./src/routes/universities");
const fundingRoutes      = require("./src/routes/funding");
const domainRoutes       = require("./src/routes/domains");
const mentorRoutes       = require("./src/routes/mentors");
const eventRoutes        = require("./src/routes/events");

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security & Middleware ──────────────────────────────────────────────────
app.use(helmet());
app.use(compression());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(cors({
  origin: process.env.CORS_ORIGIN || "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ── Global Rate Limiter ────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Too many requests, please try again later." },
});
app.use("/api", globalLimiter);

// ── Auth Rate Limiter ──────────────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, error: "Too many auth attempts. Try again in 15 minutes." },
});

// ── Initialize Database ────────────────────────────────────────────────────
initializeDatabase();

// ── API Health Check ───────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    success: true,
    name: "BIDO API",
    version: "1.0.0",
    description: "Bharat Innovation & Development Organization — Backend API",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "operational",
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    timestamp: new Date().toISOString(),
  });
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.use("/api/auth",         authLimiter, authRoutes);
app.use("/api/dashboard",    dashboardRoutes);
app.use("/api/fellows",      fellowRoutes);
app.use("/api/patents",      patentRoutes);
app.use("/api/startups",     startupRoutes);
app.use("/api/projects",     projectRoutes);
app.use("/api/programs",     programRoutes);
app.use("/api/universities", universityRoutes);
app.use("/api/funding",      fundingRoutes);
app.use("/api/domains",      domainRoutes);
app.use("/api/mentors",      mentorRoutes);
app.use("/api/events",       eventRoutes);

// ── 404 Handler ────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.originalUrl} not found.` });
});

// ── Global Error Handler ───────────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ───────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║   BIDO Backend API — Running on port ${PORT}           ║
║   Environment : ${(process.env.NODE_ENV || "development").padEnd(36)}║
║   DB          : ${(process.env.DB_PATH || "./bido.db").padEnd(36)}║
╚══════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
