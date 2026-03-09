const express = require("express");
const { v4: uuid } = require("uuid");
const { body, query, validationResult } = require("express-validator");
const { getDB } = require("../config/database");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const STARTUP_SELECT = `
  SELECT s.*,
    d.name AS domain_name, d.icon AS domain_icon, d.color AS domain_color,
    f.name AS ceo_name, f.email AS ceo_email,
    p.title AS project_title
  FROM startups s
  LEFT JOIN domains  d ON s.domain_id  = d.id
  LEFT JOIN fellows  f ON s.ceo_id     = f.id
  LEFT JOIN projects p ON s.project_id = p.id`;

// ── GET /api/startups ──────────────────────────────────────────────────────
router.get("/", [
  query("stage").optional(),
  query("domain_id").optional(),
  query("incubation_status").optional(),
  query("is_featured").optional().toBoolean(),
  query("search").optional(),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
], (req, res, next) => {
  try {
    const db = getDB();
    const { stage, domain_id, incubation_status, is_featured, search, page = 1, limit = 20 } = req.query;

    let where = [], params = [];
    if (stage)             { where.push("s.stage = ?");             params.push(stage); }
    if (domain_id)         { where.push("s.domain_id = ?");         params.push(domain_id); }
    if (incubation_status) { where.push("s.incubation_status = ?"); params.push(incubation_status); }
    if (is_featured !== undefined) { where.push("s.is_featured = ?"); params.push(is_featured ? 1 : 0); }
    if (search) {
      where.push("(s.name LIKE ? OR s.tagline LIKE ? OR s.description LIKE ?)");
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset      = (page - 1) * limit;

    const total = db.prepare(`SELECT COUNT(*) AS count FROM startups s ${whereClause}`).get(...params).count;
    const data  = db.prepare(`${STARTUP_SELECT} ${whereClause} ORDER BY s.total_funding DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);

    res.json({ success: true, data, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

// ── GET /api/startups/stats ────────────────────────────────────────────────
router.get("/stats/overview", (req, res, next) => {
  try {
    const db = getDB();
    const byStage    = db.prepare("SELECT stage, COUNT(*) AS count, SUM(COALESCE(total_funding,0)) AS funding FROM startups GROUP BY stage").all();
    const byDomain   = db.prepare("SELECT d.name, d.color, COUNT(s.id) AS count, SUM(COALESCE(s.valuation,0)) AS total_valuation FROM startups s LEFT JOIN domains d ON s.domain_id=d.id GROUP BY d.id ORDER BY count DESC").all();
    const topFunded  = db.prepare(`${STARTUP_SELECT} ORDER BY s.total_funding DESC LIMIT 5`).all();
    const topValued  = db.prepare(`${STARTUP_SELECT} WHERE s.valuation IS NOT NULL ORDER BY s.valuation DESC LIMIT 5`).all();
    const totals     = db.prepare("SELECT SUM(total_funding) AS total_raised, SUM(valuation) AS total_valuation, SUM(revenue_arr) AS total_arr, SUM(employees) AS total_jobs FROM startups").get();

    res.json({ success: true, data: { byStage, byDomain, topFunded, topValued, totals } });
  } catch (err) { next(err); }
});

// ── GET /api/startups/:id ──────────────────────────────────────────────────
router.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const startup = db.prepare(`${STARTUP_SELECT} WHERE s.id = ?`).get(req.params.id);
    if (!startup) return res.status(404).json({ success: false, error: "Startup not found." });

    // Funding rounds
    const funding = db.prepare("SELECT * FROM funding_records WHERE entity_type = 'startup' AND entity_id = ? ORDER BY grant_date DESC").all(req.params.id);
    // Patents linked via project
    const patents = startup.project_id
      ? db.prepare("SELECT p.*, d.name AS domain_name FROM patents p LEFT JOIN domains d ON p.domain_id=d.id WHERE p.project_id = ?").all(startup.project_id)
      : [];

    res.json({ success: true, data: { ...startup, funding_rounds: funding, patents } });
  } catch (err) { next(err); }
});

// ── POST /api/startups ─────────────────────────────────────────────────────
router.post("/", authorize("admin","manager"), [
  body("name").trim().notEmpty(),
  body("domain_id").notEmpty(),
  body("stage").isIn(["ideation","pre_seed","seed","series_a","series_b","revenue_stage","acquired","shutdown"]),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const db = getDB();
    const { name, legal_name, tagline, description, domain_id, project_id, stage, founding_date, cin_number, registered_state, founders, co_founders_names, ceo_id, mentor_ids, total_funding, valuation, revenue_arr, employees, patents_count, incubation_status, incubation_start, website, linkedin_url, pitch_deck_url, is_featured } = req.body;

    const id = uuid();
    db.prepare(`
      INSERT INTO startups (id,name,legal_name,tagline,description,domain_id,project_id,stage,founding_date,cin_number,registered_state,founders,co_founders_names,ceo_id,mentor_ids,total_funding,valuation,revenue_arr,employees,patents_count,incubation_status,incubation_start,website,linkedin_url,pitch_deck_url,is_featured)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, name, legal_name||null, tagline||null, description||null,
        domain_id, project_id||null, stage, founding_date||null, cin_number||null,
        registered_state||null,
        founders ? JSON.stringify(founders) : null,
        co_founders_names ? JSON.stringify(co_founders_names) : null,
        ceo_id||null, mentor_ids ? JSON.stringify(mentor_ids) : null,
        total_funding||0, valuation||null, revenue_arr||null,
        employees||1, patents_count||0,
        incubation_status||"pending", incubation_start||null,
        website||null, linkedin_url||null, pitch_deck_url||null, is_featured?1:0
    );

    const startup = db.prepare(`${STARTUP_SELECT} WHERE s.id = ?`).get(id);
    res.status(201).json({ success: true, data: startup, message: "Startup registered." });
  } catch (err) { next(err); }
});

// ── PUT /api/startups/:id ──────────────────────────────────────────────────
router.put("/:id", authorize("admin","manager"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM startups WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Startup not found." });

    const fields = ["name","legal_name","tagline","description","domain_id","stage","founding_date","cin_number","registered_state","ceo_id","total_funding","valuation","revenue_arr","employees","patents_count","incubation_status","incubation_start","incubation_end","website","linkedin_url","pitch_deck_url","is_featured"];
    const updates = [], params = [];

    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); }
    });
    if (req.body.founders)          { updates.push("founders = ?");          params.push(JSON.stringify(req.body.founders)); }
    if (req.body.co_founders_names) { updates.push("co_founders_names = ?"); params.push(JSON.stringify(req.body.co_founders_names)); }
    if (req.body.mentor_ids)        { updates.push("mentor_ids = ?");        params.push(JSON.stringify(req.body.mentor_ids)); }
    if (req.body.investors)         { updates.push("investors = ?");         params.push(JSON.stringify(req.body.investors)); }

    if (updates.length === 0) return res.status(400).json({ success: false, error: "No fields to update." });
    updates.push("updated_at = datetime('now')");
    params.push(req.params.id);

    db.prepare(`UPDATE startups SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    const updated = db.prepare(`${STARTUP_SELECT} WHERE s.id = ?`).get(req.params.id);
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
});

// ── DELETE /api/startups/:id ───────────────────────────────────────────────
router.delete("/:id", authorize("admin"), (req, res, next) => {
  try {
    const db = getDB();
    const r = db.prepare("DELETE FROM startups WHERE id = ?").run(req.params.id);
    if (r.changes === 0) return res.status(404).json({ success: false, error: "Startup not found." });
    res.json({ success: true, message: "Startup record deleted." });
  } catch (err) { next(err); }
});

module.exports = router;
