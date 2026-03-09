// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  PROJECTS ROUTE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const express  = require("express");
const { v4: uuid } = require("uuid");
const { body, query, validationResult } = require("express-validator");
const { getDB } = require("../config/database");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();
router.use(authenticate);

const PROJECT_SELECT = `
  SELECT pr.*,
    d.name AS domain_name, d.icon AS domain_icon, d.color AS domain_color,
    f.name AS lead_fellow_name, f.email AS lead_fellow_email,
    m.name AS mentor_name, m.organization AS mentor_org,
    u.short_name AS university_short, u.city AS university_city
  FROM projects pr
  LEFT JOIN domains      d ON pr.domain_id      = d.id
  LEFT JOIN fellows      f ON pr.lead_fellow_id  = f.id
  LEFT JOIN mentors      m ON pr.mentor_id       = m.id
  LEFT JOIN universities u ON pr.university_id   = u.id`;

// GET /api/projects
router.get("/", [
  query("stage").optional(),
  query("domain_id").optional(),
  query("impact_potential").optional(),
  query("is_featured").optional(),
  query("search").optional(),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
], (req, res, next) => {
  try {
    const db = getDB();
    const { stage, domain_id, impact_potential, is_featured, search, page = 1, limit = 20 } = req.query;

    let where = [], params = [];
    if (stage)           { where.push("pr.stage = ?");           params.push(stage); }
    if (domain_id)       { where.push("pr.domain_id = ?");       params.push(domain_id); }
    if (impact_potential){ where.push("pr.impact_potential = ?");params.push(impact_potential); }
    if (is_featured !== undefined) { where.push("pr.is_featured = ?"); params.push(is_featured === "true" ? 1 : 0); }
    if (search) {
      where.push("(pr.title LIKE ? OR pr.description LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset      = (page - 1) * limit;
    const total = db.prepare(`SELECT COUNT(*) AS count FROM projects pr ${whereClause}`).get(...params).count;
    const data  = db.prepare(`${PROJECT_SELECT} ${whereClause} ORDER BY pr.trl_level DESC, pr.progress DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);

    res.json({ success: true, data, meta: { total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

router.get("/pipeline", (req, res, next) => {
  try {
    const db = getDB();
    const stages = ["idea","prototype","testing","patent_filed","product","startup","commercialized"];
    const pipeline = stages.map(stage => ({
      stage,
      count: db.prepare("SELECT COUNT(*) AS c FROM projects WHERE stage = ?").get(stage).c,
      projects: db.prepare(`${PROJECT_SELECT} WHERE pr.stage = ? ORDER BY pr.progress DESC LIMIT 5`).all(stage),
    }));
    res.json({ success: true, data: pipeline });
  } catch (err) { next(err); }
});

router.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const project = db.prepare(`${PROJECT_SELECT} WHERE pr.id = ?`).get(req.params.id);
    if (!project) return res.status(404).json({ success: false, error: "Project not found." });

    const patents  = db.prepare("SELECT * FROM patents WHERE project_id = ?").all(req.params.id);
    const startup  = db.prepare("SELECT * FROM startups WHERE project_id = ?").get(req.params.id);
    const tasks    = db.prepare("SELECT * FROM pipeline_tasks WHERE project_id = ? ORDER BY created_at ASC").all(req.params.id);
    const funding  = db.prepare("SELECT * FROM funding_records WHERE entity_type='project' AND entity_id = ?").all(req.params.id);

    res.json({ success: true, data: { ...project, patents, startup, tasks, funding } });
  } catch (err) { next(err); }
});

router.post("/", authorize("admin","manager"), [
  body("title").trim().notEmpty(),
  body("domain_id").notEmpty(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const db = getDB();
    const { title, description, domain_id, stage = "idea", lead_fellow_id, mentor_id, university_id, problem_statement, proposed_solution, technology_stack, funding_required, start_date, target_date, trl_level, impact_potential, tags, is_featured } = req.body;

    const id = uuid();
    db.prepare(`INSERT INTO projects (id,title,description,domain_id,stage,lead_fellow_id,mentor_id,university_id,problem_statement,proposed_solution,technology_stack,funding_required,start_date,target_date,trl_level,impact_potential,tags,is_featured)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, title, description||null, domain_id, stage,
        lead_fellow_id||null, mentor_id||null, university_id||null,
        problem_statement||null, proposed_solution||null, technology_stack||null,
        funding_required||null, start_date||null, target_date||null,
        trl_level||1, impact_potential||"Medium",
        tags ? JSON.stringify(tags) : null, is_featured ? 1 : 0
    );

    const project = db.prepare(`${PROJECT_SELECT} WHERE pr.id = ?`).get(id);
    res.status(201).json({ success: true, data: project });
  } catch (err) { next(err); }
});

router.put("/:id", authorize("admin","manager"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM projects WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Project not found." });

    const fields = ["title","description","stage","lead_fellow_id","mentor_id","university_id","problem_statement","proposed_solution","technology_stack","funding_received","funding_required","start_date","target_date","progress","impact_potential","trl_level","is_featured"];
    const updates = [], params = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); } });
    if (req.body.tags) { updates.push("tags = ?"); params.push(JSON.stringify(req.body.tags)); }
    if (!updates.length) return res.status(400).json({ success: false, error: "No fields to update." });
    updates.push("updated_at = datetime('now')");
    params.push(req.params.id);

    db.prepare(`UPDATE projects SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    res.json({ success: true, data: db.prepare(`${PROJECT_SELECT} WHERE pr.id = ?`).get(req.params.id) });
  } catch (err) { next(err); }
});

router.delete("/:id", authorize("admin"), (req, res, next) => {
  try {
    const db = getDB();
    const r = db.prepare("DELETE FROM projects WHERE id = ?").run(req.params.id);
    if (r.changes === 0) return res.status(404).json({ success: false, error: "Project not found." });
    res.json({ success: true, message: "Project deleted." });
  } catch (err) { next(err); }
});

module.exports = router;
