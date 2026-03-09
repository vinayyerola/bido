const express = require("express");
const { v4: uuid } = require("uuid");
const { body, query, validationResult } = require("express-validator");
const { getDB } = require("../config/database");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const PATENT_SELECT = `
  SELECT p.*,
    d.name AS domain_name, d.icon AS domain_icon, d.color AS domain_color,
    pr.title AS project_title, pr.stage AS project_stage
  FROM patents p
  LEFT JOIN domains  d  ON p.domain_id  = d.id
  LEFT JOIN projects pr ON p.project_id = pr.id`;

// ── GET /api/patents ───────────────────────────────────────────────────────
router.get("/", [
  query("status").optional(),
  query("filing_type").optional(),
  query("jurisdiction").optional(),
  query("domain_id").optional(),
  query("licensing_status").optional(),
  query("search").optional(),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
], (req, res, next) => {
  try {
    const db = getDB();
    const { status, filing_type, jurisdiction, domain_id, licensing_status, search, page = 1, limit = 20 } = req.query;

    let where = [], params = [];
    if (status)           { where.push("p.status = ?");           params.push(status); }
    if (filing_type)      { where.push("p.filing_type = ?");      params.push(filing_type); }
    if (jurisdiction)     { where.push("p.jurisdiction = ?");     params.push(jurisdiction); }
    if (domain_id)        { where.push("p.domain_id = ?");        params.push(domain_id); }
    if (licensing_status) { where.push("p.licensing_status = ?"); params.push(licensing_status); }
    if (search) {
      where.push("(p.title LIKE ? OR p.inventors LIKE ? OR p.application_number LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset      = (page - 1) * limit;

    const total = db.prepare(`SELECT COUNT(*) AS count FROM patents p ${whereClause}`).get(...params).count;
    const data  = db.prepare(`${PATENT_SELECT} ${whereClause} ORDER BY p.filing_date DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);

    res.json({ success: true, data, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

// ── GET /api/patents/stats ─────────────────────────────────────────────────
router.get("/stats/overview", (req, res, next) => {
  try {
    const db = getDB();
    const byStatus      = db.prepare("SELECT status, COUNT(*) AS count FROM patents GROUP BY status ORDER BY count DESC").all();
    const byDomain      = db.prepare("SELECT d.name, d.color, COUNT(p.id) AS count, SUM(COALESCE(p.licensing_revenue,0)) AS revenue FROM patents p LEFT JOIN domains d ON p.domain_id=d.id GROUP BY d.id ORDER BY count DESC").all();
    const byJurisdiction= db.prepare("SELECT jurisdiction, COUNT(*) AS count FROM patents GROUP BY jurisdiction").all();
    const byFilingType  = db.prepare("SELECT filing_type, COUNT(*) AS count FROM patents GROUP BY filing_type").all();
    const revenue       = db.prepare("SELECT SUM(COALESCE(licensing_revenue,0)) AS total, COUNT(CASE WHEN licensing_status='licensed' THEN 1 END) AS licensed_count FROM patents").get();
    const monthly       = db.prepare(`
      SELECT strftime('%Y-%m', filing_date) AS month, COUNT(*) AS count
      FROM patents WHERE filing_date IS NOT NULL
      GROUP BY month ORDER BY month DESC LIMIT 12`).all();

    res.json({ success: true, data: { byStatus, byDomain, byJurisdiction, byFilingType, revenue, monthly } });
  } catch (err) { next(err); }
});

// ── GET /api/patents/:id ───────────────────────────────────────────────────
router.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const patent = db.prepare(`${PATENT_SELECT} WHERE p.id = ?`).get(req.params.id);
    if (!patent) return res.status(404).json({ success: false, error: "Patent not found." });
    res.json({ success: true, data: patent });
  } catch (err) { next(err); }
});

// ── POST /api/patents ──────────────────────────────────────────────────────
router.post("/", authorize("admin","manager"), [
  body("title").trim().notEmpty().withMessage("Patent title is required."),
  body("inventors").isArray({ min: 1 }).withMessage("At least one inventor required."),
  body("filing_type").isIn(["Provisional","Complete","PCT","International","Design","Utility"]),
  body("domain_id").notEmpty(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { title, abstract, inventors, inventor_ids, domain_id, project_id, filing_type, jurisdiction = "India", application_number, filing_date, status = "draft", patent_office, claims_count, ipc_codes, attorney_name, notes } = req.body;

    const id = uuid();
    db.prepare(`
      INSERT INTO patents (id,title,abstract,inventors,inventor_ids,domain_id,project_id,filing_type,jurisdiction,application_number,filing_date,status,patent_office,claims_count,ipc_codes,attorney_name,notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, title, abstract||null, JSON.stringify(inventors),
        inventor_ids ? JSON.stringify(inventor_ids) : null,
        domain_id, project_id||null, filing_type, jurisdiction,
        application_number||null, filing_date||null, status,
        patent_office||null, claims_count||null,
        ipc_codes ? JSON.stringify(ipc_codes) : null, attorney_name||null, notes||null
    );

    const patent = db.prepare(`${PATENT_SELECT} WHERE p.id = ?`).get(id);
    res.status(201).json({ success: true, data: patent, message: "Patent record created." });
  } catch (err) { next(err); }
});

// ── PUT /api/patents/:id ───────────────────────────────────────────────────
router.put("/:id", authorize("admin","manager"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM patents WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Patent not found." });

    const fields = ["title","abstract","filing_type","jurisdiction","application_number","filing_date","publication_date","grant_date","status","patent_office","attorney_name","claims_count","licensing_status","licensing_revenue","valuation","notes"];
    const updates = [], params = [];

    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (req.body.inventors)  { updates.push("inventors = ?");  params.push(JSON.stringify(req.body.inventors)); }
    if (req.body.ipc_codes)  { updates.push("ipc_codes = ?");  params.push(JSON.stringify(req.body.ipc_codes)); }

    if (updates.length === 0) return res.status(400).json({ success: false, error: "No fields to update." });
    updates.push("updated_at = datetime('now')");
    params.push(req.params.id);

    db.prepare(`UPDATE patents SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    const updated = db.prepare(`${PATENT_SELECT} WHERE p.id = ?`).get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// ── DELETE /api/patents/:id ────────────────────────────────────────────────
router.delete("/:id", authorize("admin"), (req, res, next) => {
  try {
    const db = getDB();
    const r = db.prepare("DELETE FROM patents WHERE id = ?").run(req.params.id);
    if (r.changes === 0) return res.status(404).json({ success: false, error: "Patent not found." });
    res.json({ success: true, message: "Patent record deleted." });
  } catch (err) { next(err); }
});

module.exports = router;
