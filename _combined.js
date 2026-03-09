const express = require("express");
const { v4: uuid } = require("uuid");
const { body, validationResult } = require("express-validator");
const { getDB } = require("../config/database");
const { authenticate, authorize } = require("../middleware/auth");

// ─────────────────────────────────────────────────────────────────────────────
//  PROGRAMS
// ─────────────────────────────────────────────────────────────────────────────
const programsRouter = express.Router();
programsRouter.use(authenticate);

programsRouter.get("/", (req, res, next) => {
  try {
    const db = getDB();
    const { type, status, page = 1, limit = 20 } = req.query;
    let where = [], params = [];
    if (type)   { where.push("type = ?");   params.push(type); }
    if (status) { where.push("status = ?"); params.push(status); }
    const wc = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset = (page - 1) * limit;
    const total = db.prepare(`SELECT COUNT(*) AS count FROM programs ${wc}`).get(...params).count;
    const data  = db.prepare(`SELECT * FROM programs ${wc} ORDER BY start_date DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ success: true, data, meta: { total, page: +page, limit: +limit, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
});

programsRouter.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const program = db.prepare("SELECT * FROM programs WHERE id = ?").get(req.params.id);
    if (!program) return res.status(404).json({ success: false, error: "Program not found." });
    const registrations = db.prepare(`
      SELECT pr.*, f.name AS fellow_name, f.email AS fellow_email, f.tier
      FROM program_registrations pr JOIN fellows f ON pr.fellow_id = f.id
      WHERE pr.program_id = ? ORDER BY pr.created_at DESC`).all(req.params.id);
    res.json({ success: true, data: { ...program, registrations } });
  } catch (err) { next(err); }
});

programsRouter.post("/", authorize("admin","manager"), [
  body("name").trim().notEmpty(),
  body("type").isIn(["fellowship","hackathon","bootcamp","competition","research_grant","industry_collab","exchange","conference"]),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const db = getDB();
    const { name, type, description, edition, status = "upcoming", start_date, end_date, registration_deadline, venue, is_virtual, max_participants, prize_pool, budget, eligibility } = req.body;
    const id = uuid();
    db.prepare(`INSERT INTO programs (id,name,type,description,edition,status,start_date,end_date,registration_deadline,venue,is_virtual,max_participants,prize_pool,budget,eligibility)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, name, type, description||null, edition||null, status, start_date||null, end_date||null, registration_deadline||null, venue||null, is_virtual?1:0, max_participants||null, prize_pool||null, budget||null, eligibility||null);
    res.status(201).json({ success: true, data: db.prepare("SELECT * FROM programs WHERE id = ?").get(id) });
  } catch (err) { next(err); }
});

programsRouter.put("/:id", authorize("admin","manager"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM programs WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Program not found." });
    const fields = ["name","description","status","start_date","end_date","max_participants","registered_count","prize_pool","budget"];
    const updates = [], params = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ success: false, error: "Nothing to update." });
    updates.push("updated_at = datetime('now')");
    params.push(req.params.id);
    db.prepare(`UPDATE programs SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    res.json({ success: true, data: db.prepare("SELECT * FROM programs WHERE id = ?").get(req.params.id) });
  } catch (err) { next(err); }
});

// Register fellow in program
programsRouter.post("/:id/register", (req, res, next) => {
  try {
    const db = getDB();
    const program = db.prepare("SELECT * FROM programs WHERE id = ?").get(req.params.id);
    if (!program) return res.status(404).json({ success: false, error: "Program not found." });
    if (!["registration_open","upcoming"].includes(program.status)) return res.status(400).json({ success: false, error: "Program is not open for registration." });
    const { fellow_id, team_name, team_ids, project_id } = req.body;
    const id = uuid();
    db.prepare(`INSERT INTO program_registrations (id,program_id,fellow_id,team_name,team_ids,project_id) VALUES (?,?,?,?,?,?)`)
      .run(id, req.params.id, fellow_id, team_name||null, team_ids ? JSON.stringify(team_ids) : null, project_id||null);
    db.prepare("UPDATE programs SET registered_count = registered_count + 1, updated_at = datetime('now') WHERE id = ?").run(req.params.id);
    res.status(201).json({ success: true, message: "Registration successful.", registration_id: id });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  UNIVERSITIES
// ─────────────────────────────────────────────────────────────────────────────
const universitiesRouter = express.Router();
universitiesRouter.use(authenticate);

universitiesRouter.get("/", (req, res, next) => {
  try {
    const db = getDB();
    const { type, zone, search, page = 1, limit = 30 } = req.query;
    let where = [], params = [];
    if (type)   { where.push("type = ?");   params.push(type); }
    if (zone)   { where.push("zone = ?");   params.push(zone); }
    if (search) { where.push("(name LIKE ? OR short_name LIKE ? OR city LIKE ?)"); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const wc = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset = (page - 1) * limit;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM universities ${wc}`).get(...params).c;
    const data  = db.prepare(`SELECT * FROM universities ${wc} ORDER BY ranking ASC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ success: true, data, meta: { total, page: +page } });
  } catch (err) { next(err); }
});

universitiesRouter.get("/stats", (req, res, next) => {
  try {
    const db = getDB();
    const byType = db.prepare("SELECT type, COUNT(*) AS count, SUM(total_fellows) AS fellows FROM universities GROUP BY type").all();
    const byZone = db.prepare("SELECT zone, COUNT(*) AS count, SUM(club_members) AS members FROM universities GROUP BY zone").all();
    const top    = db.prepare("SELECT * FROM universities ORDER BY total_fellows DESC LIMIT 10").all();
    res.json({ success: true, data: { byType, byZone, top } });
  } catch (err) { next(err); }
});

universitiesRouter.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const u = db.prepare("SELECT * FROM universities WHERE id = ?").get(req.params.id);
    if (!u) return res.status(404).json({ success: false, error: "University not found." });
    const fellows = db.prepare("SELECT f.id, f.name, f.tier, f.status, d.name AS domain FROM fellows f LEFT JOIN domains d ON f.domain_id=d.id WHERE f.university_id = ?").all(req.params.id);
    const projects= db.prepare("SELECT id, title, stage, progress FROM projects WHERE university_id = ?").all(req.params.id);
    res.json({ success: true, data: { ...u, fellows, projects } });
  } catch (err) { next(err); }
});

universitiesRouter.post("/", authorize("admin","manager"), [body("name").trim().notEmpty(), body("type").notEmpty(), body("city").notEmpty(), body("state").notEmpty(), body("zone").notEmpty()], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const db = getDB();
    const { name, short_name, type, city, state, zone, ranking, website } = req.body;
    const id = uuid();
    db.prepare("INSERT INTO universities (id,name,short_name,type,city,state,zone,ranking,website) VALUES (?,?,?,?,?,?,?,?,?)").run(id, name, short_name||null, type, city, state, zone, ranking||null, website||null);
    res.status(201).json({ success: true, data: db.prepare("SELECT * FROM universities WHERE id = ?").get(id) });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  DOMAINS
// ─────────────────────────────────────────────────────────────────────────────
const domainsRouter = express.Router();
domainsRouter.use(authenticate);

domainsRouter.get("/", (req, res, next) => {
  try {
    const db = getDB();
    const data = db.prepare(`
      SELECT d.*,
        COUNT(DISTINCT p.id)  AS project_count,
        COUNT(DISTINCT pt.id) AS patent_count,
        COUNT(DISTINCT s.id)  AS startup_count,
        COUNT(DISTINCT f.id)  AS fellow_count
      FROM domains d
      LEFT JOIN projects  p  ON p.domain_id  = d.id
      LEFT JOIN patents   pt ON pt.domain_id = d.id
      LEFT JOIN startups  s  ON s.domain_id  = d.id
      LEFT JOIN fellows   f  ON f.domain_id  = d.id
      GROUP BY d.id ORDER BY d.opportunities DESC`).all();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

domainsRouter.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const domain = db.prepare("SELECT * FROM domains WHERE id = ?").get(req.params.id);
    if (!domain) return res.status(404).json({ success: false, error: "Domain not found." });
    const projects = db.prepare("SELECT id, title, stage, progress, trl_level FROM projects WHERE domain_id = ? ORDER BY trl_level DESC LIMIT 10").all(req.params.id);
    const patents  = db.prepare("SELECT id, title, status, filing_date FROM patents WHERE domain_id = ? ORDER BY filing_date DESC LIMIT 10").all(req.params.id);
    const startups = db.prepare("SELECT id, name, stage, total_funding FROM startups WHERE domain_id = ? ORDER BY total_funding DESC LIMIT 5").all(req.params.id);
    res.json({ success: true, data: { ...domain, projects, patents, startups } });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  MENTORS
// ─────────────────────────────────────────────────────────────────────────────
const mentorsRouter = express.Router();
mentorsRouter.use(authenticate);

mentorsRouter.get("/", (req, res, next) => {
  try {
    const db = getDB();
    const { mentor_type, search, page = 1, limit = 20 } = req.query;
    let where = [], params = [];
    if (mentor_type) { where.push("mentor_type = ?"); params.push(mentor_type); }
    if (search) { where.push("(name LIKE ? OR organization LIKE ? OR designation LIKE ?)"); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const wc = where.length ? `WHERE ${where.join(" AND ")} AND is_active = 1` : "WHERE is_active = 1";
    const offset = (page - 1) * limit;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM mentors ${wc}`).get(...params).c;
    const data  = db.prepare(`SELECT * FROM mentors ${wc} ORDER BY rating DESC, sessions_conducted DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ success: true, data, meta: { total, page: +page } });
  } catch (err) { next(err); }
});

mentorsRouter.get("/:id", (req, res, next) => {
  try {
    const db = getDB();
    const mentor = db.prepare("SELECT * FROM mentors WHERE id = ?").get(req.params.id);
    if (!mentor) return res.status(404).json({ success: false, error: "Mentor not found." });
    const projects = db.prepare("SELECT p.id, p.title, p.stage, f.name AS lead_fellow FROM projects p LEFT JOIN fellows f ON p.lead_fellow_id=f.id WHERE p.mentor_id = ?").all(req.params.id);
    res.json({ success: true, data: { ...mentor, projects } });
  } catch (err) { next(err); }
});

mentorsRouter.post("/", authorize("admin","manager"), [
  body("name").trim().notEmpty(),
  body("email").isEmail().normalizeEmail(),
  body("designation").notEmpty(),
  body("organization").notEmpty(),
  body("mentor_type").isIn(["Technical","Business","Investment","IP/Legal","Scientific","Industry"]),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const db = getDB();
    const { name, email, phone, designation, organization, mentor_type, bio, expertise, availability, linkedin_url } = req.body;
    const existing = db.prepare("SELECT id FROM mentors WHERE email = ?").get(email);
    if (existing) return res.status(409).json({ success: false, error: "Email already exists." });
    const id = uuid();
    db.prepare("INSERT INTO mentors (id,name,email,phone,designation,organization,mentor_type,bio,expertise,availability,linkedin_url) VALUES (?,?,?,?,?,?,?,?,?,?,?)").run(
      id, name, email, phone||null, designation, organization, mentor_type, bio||null,
      expertise ? JSON.stringify(expertise) : null, availability||null, linkedin_url||null
    );
    res.status(201).json({ success: true, data: db.prepare("SELECT * FROM mentors WHERE id = ?").get(id) });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  FUNDING
// ─────────────────────────────────────────────────────────────────────────────
const fundingRouter = express.Router();
fundingRouter.use(authenticate);

fundingRouter.get("/", (req, res, next) => {
  try {
    const db = getDB();
    const { entity_type, source, status, page = 1, limit = 20 } = req.query;
    let where = [], params = [];
    if (entity_type) { where.push("entity_type = ?"); params.push(entity_type); }
    if (source)      { where.push("source = ?");      params.push(source); }
    if (status)      { where.push("status = ?");      params.push(status); }
    const wc = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const offset = (page - 1) * limit;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM funding_records ${wc}`).get(...params).c;
    const data  = db.prepare(`SELECT * FROM funding_records ${wc} ORDER BY grant_date DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ success: true, data, meta: { total, page: +page } });
  } catch (err) { next(err); }
});

fundingRouter.get("/summary", (req, res, next) => {
  try {
    const db = getDB();
    const bySource = db.prepare("SELECT source, SUM(amount) AS total, COUNT(*) AS count FROM funding_records WHERE status IN ('disbursed','approved') GROUP BY source ORDER BY total DESC").all();
    const byEntity = db.prepare("SELECT entity_type, SUM(amount) AS total, COUNT(*) AS count FROM funding_records GROUP BY entity_type").all();
    const byStatus = db.prepare("SELECT status, SUM(amount) AS total, COUNT(*) AS count FROM funding_records GROUP BY status").all();
    const yearly   = db.prepare("SELECT strftime('%Y', grant_date) AS year, SUM(amount) AS total FROM funding_records WHERE grant_date IS NOT NULL GROUP BY year ORDER BY year").all();
    res.json({ success: true, data: { bySource, byEntity, byStatus, yearly } });
  } catch (err) { next(err); }
});

fundingRouter.post("/", authorize("admin","manager"), [
  body("entity_type").isIn(["project","startup","program","operations"]),
  body("entity_id").notEmpty(),
  body("source").notEmpty(),
  body("source_name").notEmpty(),
  body("amount").isNumeric().toFloat(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const db = getDB();
    const { entity_type, entity_id, source, source_name, amount, currency = "INR", grant_date, disbursement_date, status = "pending", purpose, notes } = req.body;
    const id = uuid();
    db.prepare("INSERT INTO funding_records (id,entity_type,entity_id,source,source_name,amount,currency,grant_date,disbursement_date,status,purpose,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").run(id, entity_type, entity_id, source, source_name, amount, currency, grant_date||null, disbursement_date||null, status, purpose||null, notes||null);
    res.status(201).json({ success: true, data: db.prepare("SELECT * FROM funding_records WHERE id = ?").get(id) });
  } catch (err) { next(err); }
});

fundingRouter.put("/:id", authorize("admin","manager"), (req, res, next) => {
  try {
    const db = getDB();
    const existing = db.prepare("SELECT id FROM funding_records WHERE id = ?").get(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: "Funding record not found." });
    const fields = ["amount","status","grant_date","disbursement_date","purpose","notes","source_name"];
    const updates = [], params = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ success: false, error: "Nothing to update." });
    params.push(req.params.id);
    db.prepare(`UPDATE funding_records SET ${updates.join(", ")} WHERE id = ?`).run(...params);
    res.json({ success: true, data: db.prepare("SELECT * FROM funding_records WHERE id = ?").get(req.params.id) });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
//  EVENTS
// ─────────────────────────────────────────────────────────────────────────────
const eventsRouter = express.Router();
eventsRouter.use(authenticate);

eventsRouter.get("/", (req, res, next) => {
  try {
    const db = getDB();
    const { type, status, page = 1, limit = 20 } = req.query;
    let where = [], params = [];
    if (type)   { where.push("type = ?");   params.push(type); }
    if (status) { where.push("status = ?"); params.push(status); }
    const wc = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const data = db.prepare(`SELECT * FROM events ${wc} ORDER BY date ASC`).all(...params);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

eventsRouter.post("/", authorize("admin","manager"), [
  body("title").trim().notEmpty(),
  body("type").isIn(["hackathon","seminar","workshop","demo_day","investor_meet","awards","conference","webinar"]),
  body("date").notEmpty(),
], (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const db = getDB();
    const { title, type, description, date, end_date, venue, is_virtual, max_attendees } = req.body;
    const id = uuid();
    db.prepare("INSERT INTO events (id,title,type,description,date,end_date,venue,is_virtual,max_attendees) VALUES (?,?,?,?,?,?,?,?,?)").run(id, title, type, description||null, date, end_date||null, venue||null, is_virtual?1:0, max_attendees||null);
    res.status(201).json({ success: true, data: db.prepare("SELECT * FROM events WHERE id = ?").get(id) });
  } catch (err) { next(err); }
});

eventsRouter.put("/:id/register", (req, res, next) => {
  try {
    const db = getDB();
    const event = db.prepare("SELECT * FROM events WHERE id = ?").get(req.params.id);
    if (!event) return res.status(404).json({ success: false, error: "Event not found." });
    if (event.max_attendees && event.registered >= event.max_attendees) {
      return res.status(400).json({ success: false, error: "Event is fully booked." });
    }
    db.prepare("UPDATE events SET registered = registered + 1 WHERE id = ?").run(req.params.id);
    res.json({ success: true, message: "Registered for event." });
  } catch (err) { next(err); }
});

module.exports = { programsRouter, universitiesRouter, domainsRouter, mentorsRouter, fundingRouter, eventsRouter };
