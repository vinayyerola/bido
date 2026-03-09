const express = require("express");
const { v4: uuid } = require("uuid");
const { body, query, validationResult } = require("express-validator");
const { getDB } = require("../config/database");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const FELLOW_SELECT = `
  SELECT f.*,
    d.name  AS domain_name,  d.icon AS domain_icon, d.color AS domain_color,
    u.name  AS university_name, u.short_name AS university_short, u.city AS university_city, u.state AS university_state, u.zone AS university_zone
  FROM fellows f
  LEFT JOIN domains      d ON f.domain_id      = d.id
  LEFT JOIN universities u ON f.university_id  = u.id`;

// ── GET /api/fellows ───────────────────────────────────────────────────────
router.get("/", [
  query("tier").optional(),
  query("domain_id").optional(),
  query("university_id").optional(),
  query("status").optional(),
  query("zone").optional(),
  query("search").optional(),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
], (req, res, next) => {
  try {
    const db = getDB();
    const { tier, domain_id, university_id, status, zone, search, page = 1, limit = 20 } = req.query;

    let where = [], params = [];

    if (tier)          { where.push("f.tier = ?");          params.push(tier); }
    if (domain_id)     { where.push("f.domain_id = ?");     params.push(domain_id); }
    if (university_id) { where.push("f.university_id = ?"); params.push(university_id); }
    if (status)        { where.push("f.status = ?");        params.push(status); }
    if (zone)          { where.push("u.zone = ?");          params.push(zone); }
    if (search) {
      where.push("(f.name LIKE ? OR f.email LIKE ? OR f.degree LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset = (page - 1) * limit;

    const total = db.prepare(`SELECT COUNT(*) AS count FROM fellows f LEFT JOIN universities u ON f.university_id = u.id ${whereClause}`).get(...params).count;
    const data  = db.prepare(`${FELLOW_SELECT} ${whereClause} ORDER BY f.created_at DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);

    res.json({ success: true, data, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

// ── GET /api/fellows/:id ───────────────────────────────────────────────────
router.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const fellow = db.prepare(`${FELLOW_SELECT} WHERE f.id = ?`).get(req.params.id);
    if (!fellow) return res.status(404).json({ success: false, error: "Fellow not found." });

    // Projects led
    const projects = db.prepare(`
      SELECT p.id, p.title, p.stage, p.progress, p.trl_level, d.name AS domain_name
      FROM projects p LEFT JOIN domains d ON p.domain_id = d.id
      WHERE p.lead_fellow_id = ? ORDER BY p.created_at DESC`).all(req.params.id);

    // Program registrations
    const registrations = db.prepare(`
      SELECT pr.*, prog.name AS program_name, prog.type, prog.status AS program_status
      FROM program_registrations pr
      JOIN programs prog ON pr.program_id = prog.id
      WHERE pr.fellow_id = ? ORDER BY pr.created_at DESC`).all(req.params.id);

    res.json({ success: true, data: { ...fellow, projects, registrations } });
  } catch (err) { next(err); }
});

// ── POST /api/fellows ──────────────────────────────────────────────────────
router.post("/", authorize("admin", "manager"), [
  body("name").trim().notEmpty(),
  body("email").isEmail().normalizeEmail(),
  body("tier").isIn(["Innovation Fellow","Research Associate","Club Member","Mentor","Advisor"]),
  body("domain_id").optional(),
  body("university_id").optional(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { name, email, tier, domain_id, university_id, phone, batch_year, degree, cgpa, stipend, fellowship_type, start_date, end_date, bio, skills, linkedin_url, github_url } = req.body;

    const existing = db.prepare("SELECT id FROM fellows WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ success: false, error: "Email already registered." });

    const id = uuid();
    db.prepare(`
      INSERT INTO fellows (id,name,email,phone,tier,domain_id,university_id,batch_year,degree,cgpa,stipend,fellowship_type,start_date,end_date,bio,skills,linkedin_url,github_url)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, name, email, phone||null, tier, domain_id||null, university_id||null,
        batch_year||null, degree||null, cgpa||null, stipend||null,
        fellowship_type||null, start_date||null, end_date||null, bio||null,
        skills ? JSON.stringify(skills) : null, linkedin_url||null, github_url||null
    );

    const fellow = db.prepare(`${FELLOW_SELECT} WHERE f.id = ?`).get(id);
    res.status(201).json({ success: true, data: fellow, message: "Fellow created successfully." });
  } catch (err) { next(err); }
});

// ── PUT /api/fellows/:id ───────────────────────────────────────────────────
router.put("/:id", authorize("admin", "manager"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM fellows WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Fellow not found." });

    const { name, tier, domain_id, university_id, phone, batch_year, degree, cgpa, stipend, status, fellowship_type, start_date, end_date, bio, skills, linkedin_url, github_url, achievements } = req.body;

    db.prepare(`
      UPDATE fellows SET
        name = COALESCE(?, name), tier = COALESCE(?, tier), domain_id = COALESCE(?, domain_id),
        university_id = COALESCE(?, university_id), phone = COALESCE(?, phone),
        batch_year = COALESCE(?, batch_year), degree = COALESCE(?, degree), cgpa = COALESCE(?, cgpa),
        stipend = COALESCE(?, stipend), status = COALESCE(?, status),
        fellowship_type = COALESCE(?, fellowship_type), start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date), bio = COALESCE(?, bio),
        skills = COALESCE(?, skills), linkedin_url = COALESCE(?, linkedin_url),
        github_url = COALESCE(?, github_url), achievements = COALESCE(?, achievements),
        updated_at = datetime('now')
      WHERE id = ?`).run(
        name||null, tier||null, domain_id||null, university_id||null, phone||null,
        batch_year||null, degree||null, cgpa||null, stipend||null, status||null,
        fellowship_type||null, start_date||null, end_date||null, bio||null,
        skills ? JSON.stringify(skills) : null, linkedin_url||null, github_url||null,
        achievements ? JSON.stringify(achievements) : null,
        req.params.id
    );

    const updated = db.prepare(`${FELLOW_SELECT} WHERE f.id = ?`).get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// ── DELETE /api/fellows/:id ────────────────────────────────────────────────
router.delete("/:id", authorize("admin"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM fellows WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Fellow not found." });
    db.prepare("UPDATE fellows SET status = 'inactive', updated_at = datetime('now') WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Fellow deactivated." });
  } catch (err) { next(err); }
});

// ── GET /api/fellows/stats/summary ────────────────────────────────────────
router.get("/stats/summary", (req, res, next) => {
  try {
    const db = getDB();
    const byTier   = db.prepare("SELECT tier, COUNT(*) AS count FROM fellows GROUP BY tier").all();
    const byDomain = db.prepare("SELECT d.name, d.color, COUNT(f.id) AS count FROM fellows f LEFT JOIN domains d ON f.domain_id = d.id GROUP BY d.id ORDER BY count DESC").all();
    const byZone   = db.prepare("SELECT u.zone, COUNT(f.id) AS count FROM fellows f LEFT JOIN universities u ON f.university_id = u.id GROUP BY u.zone ORDER BY count DESC").all();
    const byStatus = db.prepare("SELECT status, COUNT(*) AS count FROM fellows GROUP BY status").all();
    res.json({ success: true, data: { byTier, byDomain, byZone, byStatus } });
  } catch (err) { next(err); }
});

module.exports = router;
