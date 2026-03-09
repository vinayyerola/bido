const express = require("express");
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const { v4: uuid } = require("uuid");
const { body, validationResult } = require("express-validator");
const { getDB } = require("../config/database");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const JWT_SECRET  = process.env.JWT_SECRET  || "bido-super-secret-jwt-key-change-in-production";
const JWT_EXPIRES = process.env.JWT_EXPIRES || "24h";

// ── Helpers ────────────────────────────────────────────────────────────────
function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function safeUser(u) {
  const { password, ...rest } = u;
  return rest;
}

// ── POST /api/auth/register ────────────────────────────────────────────────
router.post("/register", [
  body("name").trim().notEmpty().withMessage("Name is required."),
  body("email").isEmail().normalizeEmail().withMessage("Valid email is required."),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters."),
  body("role").optional().isIn(["admin","manager","fellow","mentor","startup_founder","industry_partner","viewer"]).withMessage("Invalid role."),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { name, email, password, role = "fellow", phone } = req.body;

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ success: false, error: "Email already registered." });

    const hashed = bcrypt.hashSync(password, 12);
    const id = uuid();
    db.prepare("INSERT INTO users (id, name, email, password, role, phone) VALUES (?, ?, ?, ?, ?, ?)").run(id, name, email, hashed, role, phone || null);

    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    const token = signToken(user);

    res.status(201).json({ success: true, token, user: safeUser(user), message: "Registration successful." });
  } catch (err) { next(err); }
});

// ── POST /api/auth/login ───────────────────────────────────────────────────
router.post("/login", [
  body("email").isEmail().normalizeEmail(),
  body("password").notEmpty(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { email, password } = req.body;

    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) return res.status(401).json({ success: false, error: "Invalid email or password." });
    if (!user.is_active) return res.status(403).json({ success: false, error: "Account is deactivated. Contact admin." });

    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) return res.status(401).json({ success: false, error: "Invalid email or password." });

    const token = signToken(user);
    res.json({ success: true, token, user: safeUser(user), message: "Login successful." });
  } catch (err) { next(err); }
});

// ── GET /api/auth/me ───────────────────────────────────────────────────────
router.get("/me", authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: "User not found." });

    // Attach fellow/mentor profile if applicable
    let profile = null;
    if (["fellow","startup_founder"].includes(user.role)) {
      profile = db.prepare(`
        SELECT f.*, d.name AS domain_name, u.short_name AS university_short_name
        FROM fellows f
        LEFT JOIN domains d ON f.domain_id = d.id
        LEFT JOIN universities u ON f.university_id = u.id
        WHERE f.user_id = ?`).get(user.id);
    } else if (user.role === "mentor") {
      profile = db.prepare("SELECT * FROM mentors WHERE user_id = ?").get(user.id);
    }

    res.json({ success: true, user: safeUser(user), profile });
  } catch (err) { next(err); }
});

// ── PUT /api/auth/me ───────────────────────────────────────────────────────
router.put("/me", authenticate, [
  body("name").optional().trim().notEmpty(),
  body("phone").optional(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { name, phone, avatar_url } = req.body;

    db.prepare("UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), avatar_url = COALESCE(?, avatar_url), updated_at = datetime('now') WHERE id = ?")
      .run(name || null, phone || null, avatar_url || null, req.user.id);

    const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
    res.json({ success: true, user: safeUser(updated) });
  } catch (err) { next(err); }
});

// ── POST /api/auth/change-password ────────────────────────────────────────
router.post("/change-password", authenticate, [
  body("currentPassword").notEmpty(),
  body("newPassword").isLength({ min: 8 }),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { currentPassword, newPassword } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);

    if (!bcrypt.compareSync(currentPassword, user.password)) {
      return res.status(401).json({ success: false, error: "Current password is incorrect." });
    }

    const hashed = bcrypt.hashSync(newPassword, 12);
    db.prepare("UPDATE users SET password = ?, updated_at = datetime('now') WHERE id = ?").run(hashed, req.user.id);
    res.json({ success: true, message: "Password changed successfully." });
  } catch (err) { next(err); }
});

// ── GET /api/auth/users — Admin only ──────────────────────────────────────
router.get("/users", authenticate, (req, res, next) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, error: "Admin only." });
    const db = getDB();
    const users = db.prepare("SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC").all();
    res.json({ success: true, data: users, total: users.length });
  } catch (err) { next(err); }
});

module.exports = router;
