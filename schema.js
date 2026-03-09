const { getDB } = require("../config/database");

function initializeDatabase() {
  const db = getDB();

  db.exec(`
    /* ── USERS ─────────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password    TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'fellow'
                  CHECK(role IN ('admin','manager','fellow','mentor','startup_founder','industry_partner','viewer')),
      avatar_url  TEXT,
      phone       TEXT,
      is_active   INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── UNIVERSITIES / INSTITUTIONS ───────────────────────────── */
    CREATE TABLE IF NOT EXISTS universities (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      short_name  TEXT,
      type        TEXT NOT NULL CHECK(type IN ('IIT','NIT','IIIT','Central University','State University','Private','IIM','AIIMS','Other')),
      city        TEXT NOT NULL,
      state       TEXT NOT NULL,
      zone        TEXT NOT NULL CHECK(zone IN ('North','South','East','West','Central')),
      ranking     INTEGER,
      partner_since TEXT,
      innovation_club_active INTEGER NOT NULL DEFAULT 0,
      club_members INTEGER NOT NULL DEFAULT 0,
      total_fellows INTEGER NOT NULL DEFAULT 0,
      website     TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── TECHNOLOGY DOMAINS ─────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS domains (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL UNIQUE,
      icon        TEXT,
      color       TEXT,
      description TEXT,
      opportunities INTEGER NOT NULL DEFAULT 0,
      maturity_score INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── FELLOWS ────────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS fellows (
      id              TEXT PRIMARY KEY,
      user_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
      name            TEXT NOT NULL,
      email           TEXT UNIQUE NOT NULL,
      phone           TEXT,
      tier            TEXT NOT NULL CHECK(tier IN ('Innovation Fellow','Research Associate','Club Member','Mentor','Advisor')),
      domain_id       TEXT REFERENCES domains(id),
      university_id   TEXT REFERENCES universities(id),
      batch_year      INTEGER,
      degree          TEXT,
      cgpa            REAL,
      stipend         REAL,
      status          TEXT NOT NULL DEFAULT 'active'
                      CHECK(status IN ('active','inactive','graduated','on_leave')),
      fellowship_type TEXT,
      start_date      TEXT,
      end_date        TEXT,
      linkedin_url    TEXT,
      github_url      TEXT,
      bio             TEXT,
      skills          TEXT,   -- JSON array
      achievements    TEXT,   -- JSON array
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── MENTORS ────────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS mentors (
      id              TEXT PRIMARY KEY,
      user_id         TEXT REFERENCES users(id) ON DELETE SET NULL,
      name            TEXT NOT NULL,
      email           TEXT UNIQUE NOT NULL,
      phone           TEXT,
      designation     TEXT NOT NULL,
      organization    TEXT NOT NULL,
      mentor_type     TEXT NOT NULL CHECK(mentor_type IN ('Technical','Business','Investment','IP/Legal','Scientific','Industry')),
      domain_ids      TEXT,   -- JSON array of domain IDs
      bio             TEXT,
      expertise       TEXT,   -- JSON array
      availability    TEXT,
      linkedin_url    TEXT,
      sessions_conducted INTEGER NOT NULL DEFAULT 0,
      rating          REAL,
      is_active       INTEGER NOT NULL DEFAULT 1,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── PROJECTS / INNOVATIONS ─────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS projects (
      id              TEXT PRIMARY KEY,
      title           TEXT NOT NULL,
      description     TEXT,
      domain_id       TEXT REFERENCES domains(id),
      stage           TEXT NOT NULL DEFAULT 'idea'
                      CHECK(stage IN ('idea','prototype','testing','patent_filed','product','startup','commercialized')),
      lead_fellow_id  TEXT REFERENCES fellows(id),
      team_ids        TEXT,   -- JSON array of fellow IDs
      mentor_id       TEXT REFERENCES mentors(id),
      university_id   TEXT REFERENCES universities(id),
      problem_statement TEXT,
      proposed_solution TEXT,
      technology_stack  TEXT,
      funding_received  REAL NOT NULL DEFAULT 0,
      funding_required  REAL,
      start_date        TEXT,
      target_date       TEXT,
      progress          INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
      tags              TEXT,   -- JSON array
      impact_potential  TEXT CHECK(impact_potential IN ('Low','Medium','High','Critical')),
      trl_level         INTEGER DEFAULT 1 CHECK(trl_level BETWEEN 1 AND 9),
      is_featured       INTEGER NOT NULL DEFAULT 0,
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── PATENTS ────────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS patents (
      id                TEXT PRIMARY KEY,
      project_id        TEXT REFERENCES projects(id),
      title             TEXT NOT NULL,
      abstract          TEXT,
      inventors         TEXT NOT NULL,   -- JSON array of names
      inventor_ids      TEXT,            -- JSON array of fellow IDs
      domain_id         TEXT REFERENCES domains(id),
      filing_type       TEXT NOT NULL CHECK(filing_type IN ('Provisional','Complete','PCT','International','Design','Utility')),
      jurisdiction      TEXT NOT NULL DEFAULT 'India',
      application_number TEXT,
      filing_date       TEXT,
      publication_date  TEXT,
      grant_date        TEXT,
      status            TEXT NOT NULL DEFAULT 'draft'
                        CHECK(status IN ('draft','provisional_filed','complete_filed','under_examination','published','granted','rejected','abandoned','licensed')),
      patent_office     TEXT,
      attorney_name     TEXT,
      claims_count      INTEGER,
      ipc_codes         TEXT,   -- JSON array
      licensing_status  TEXT CHECK(licensing_status IN ('available','licensed','exclusive','pending')),
      licensing_revenue REAL NOT NULL DEFAULT 0,
      valuation         REAL,
      notes             TEXT,
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── STARTUPS ───────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS startups (
      id                TEXT PRIMARY KEY,
      project_id        TEXT REFERENCES projects(id),
      name              TEXT NOT NULL,
      legal_name        TEXT,
      tagline           TEXT,
      description       TEXT,
      domain_id         TEXT REFERENCES domains(id),
      stage             TEXT NOT NULL DEFAULT 'ideation'
                        CHECK(stage IN ('ideation','pre_seed','seed','series_a','series_b','revenue_stage','acquired','shutdown')),
      founding_date     TEXT,
      cin_number        TEXT,
      registered_state  TEXT,
      founders          TEXT,  -- JSON array of fellow IDs
      co_founders_names TEXT,  -- JSON array of names
      ceo_id            TEXT REFERENCES fellows(id),
      mentor_ids        TEXT,  -- JSON array of mentor IDs
      total_funding     REAL NOT NULL DEFAULT 0,
      valuation         REAL,
      revenue_arr       REAL,
      employees         INTEGER NOT NULL DEFAULT 1,
      patents_count     INTEGER NOT NULL DEFAULT 0,
      sector_tags       TEXT,  -- JSON array
      incubation_status TEXT NOT NULL DEFAULT 'pending'
                        CHECK(incubation_status IN ('pending','active','graduated','rejected','on_hold')),
      incubation_start  TEXT,
      incubation_end    TEXT,
      website           TEXT,
      linkedin_url      TEXT,
      pitch_deck_url    TEXT,
      logo_url          TEXT,
      investors         TEXT,  -- JSON array
      is_featured       INTEGER NOT NULL DEFAULT 0,
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── FUNDING RECORDS ────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS funding_records (
      id              TEXT PRIMARY KEY,
      entity_type     TEXT NOT NULL CHECK(entity_type IN ('project','startup','program','operations')),
      entity_id       TEXT NOT NULL,
      source          TEXT NOT NULL CHECK(source IN ('government_grant','industry_partnership','venture_capital','technology_licensing','international_grant','csr','angel','self','other')),
      source_name     TEXT NOT NULL,
      amount          REAL NOT NULL,
      currency        TEXT NOT NULL DEFAULT 'INR',
      grant_date      TEXT,
      disbursement_date TEXT,
      status          TEXT NOT NULL DEFAULT 'pending'
                      CHECK(status IN ('pending','approved','disbursed','rejected','partial')),
      purpose         TEXT,
      notes           TEXT,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── PROGRAMS ───────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS programs (
      id              TEXT PRIMARY KEY,
      name            TEXT NOT NULL,
      type            TEXT NOT NULL CHECK(type IN ('fellowship','hackathon','bootcamp','competition','research_grant','industry_collab','exchange','conference')),
      description     TEXT,
      edition         TEXT,
      status          TEXT NOT NULL DEFAULT 'upcoming'
                      CHECK(status IN ('upcoming','registration_open','ongoing','completed','cancelled')),
      start_date      TEXT,
      end_date        TEXT,
      registration_deadline TEXT,
      venue           TEXT,
      is_virtual      INTEGER NOT NULL DEFAULT 0,
      target_domains  TEXT,  -- JSON array
      max_participants INTEGER,
      registered_count INTEGER NOT NULL DEFAULT 0,
      prize_pool      REAL,
      budget          REAL,
      coordinator_id  TEXT REFERENCES users(id),
      eligibility     TEXT,
      benefits        TEXT,  -- JSON array
      sponsors        TEXT,  -- JSON array
      jury_ids        TEXT,  -- JSON array of mentor IDs
      outcomes        TEXT,  -- JSON (post-completion)
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── PROGRAM REGISTRATIONS ──────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS program_registrations (
      id          TEXT PRIMARY KEY,
      program_id  TEXT NOT NULL REFERENCES programs(id),
      fellow_id   TEXT NOT NULL REFERENCES fellows(id),
      team_name   TEXT,
      team_ids    TEXT,  -- JSON array
      status      TEXT NOT NULL DEFAULT 'registered'
                  CHECK(status IN ('registered','shortlisted','selected','rejected','withdrawn','completed')),
      rank        INTEGER,
      prize_won   REAL,
      project_id  TEXT REFERENCES projects(id),
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── EVENTS ─────────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS events (
      id            TEXT PRIMARY KEY,
      title         TEXT NOT NULL,
      type          TEXT NOT NULL CHECK(type IN ('hackathon','seminar','workshop','demo_day','investor_meet','awards','conference','webinar')),
      description   TEXT,
      date          TEXT NOT NULL,
      end_date      TEXT,
      venue         TEXT,
      is_virtual    INTEGER NOT NULL DEFAULT 0,
      organizer_id  TEXT REFERENCES users(id),
      domain_ids    TEXT,  -- JSON array
      max_attendees INTEGER,
      registered    INTEGER NOT NULL DEFAULT 0,
      status        TEXT NOT NULL DEFAULT 'upcoming'
                    CHECK(status IN ('upcoming','ongoing','completed','cancelled')),
      registration_link TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── INNOVATION PIPELINE TASKS ──────────────────────────────── */
    CREATE TABLE IF NOT EXISTS pipeline_tasks (
      id            TEXT PRIMARY KEY,
      project_id    TEXT NOT NULL REFERENCES projects(id),
      stage         TEXT NOT NULL,
      task_name     TEXT NOT NULL,
      description   TEXT,
      assignee_id   TEXT REFERENCES fellows(id),
      due_date      TEXT,
      completed_at  TEXT,
      status        TEXT NOT NULL DEFAULT 'pending'
                    CHECK(status IN ('pending','in_progress','completed','blocked','skipped')),
      notes         TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── NOTIFICATIONS ──────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS notifications (
      id            TEXT PRIMARY KEY,
      user_id       TEXT REFERENCES users(id) ON DELETE CASCADE,
      title         TEXT NOT NULL,
      message       TEXT NOT NULL,
      type          TEXT NOT NULL CHECK(type IN ('info','success','warning','error','milestone')),
      is_read       INTEGER NOT NULL DEFAULT 0,
      link          TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── AUDIT LOG ──────────────────────────────────────────────── */
    CREATE TABLE IF NOT EXISTS audit_log (
      id          TEXT PRIMARY KEY,
      user_id     TEXT REFERENCES users(id),
      action      TEXT NOT NULL,
      entity_type TEXT,
      entity_id   TEXT,
      old_data    TEXT,  -- JSON
      new_data    TEXT,  -- JSON
      ip_address  TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    /* ── INDEXES ────────────────────────────────────────────────── */
    CREATE INDEX IF NOT EXISTS idx_fellows_university   ON fellows(university_id);
    CREATE INDEX IF NOT EXISTS idx_fellows_domain       ON fellows(domain_id);
    CREATE INDEX IF NOT EXISTS idx_fellows_status       ON fellows(status);
    CREATE INDEX IF NOT EXISTS idx_patents_status       ON patents(status);
    CREATE INDEX IF NOT EXISTS idx_patents_domain       ON patents(domain_id);
    CREATE INDEX IF NOT EXISTS idx_startups_stage       ON startups(stage);
    CREATE INDEX IF NOT EXISTS idx_projects_stage       ON projects(stage);
    CREATE INDEX IF NOT EXISTS idx_projects_domain      ON projects(domain_id);
    CREATE INDEX IF NOT EXISTS idx_funding_entity       ON funding_records(entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user   ON notifications(user_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_audit_user           ON audit_log(user_id);
  `);

  console.log("✅  Database schema initialized.");
}

module.exports = { initializeDatabase };
