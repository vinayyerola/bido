const express = require("express");
const { getDB } = require("../config/database");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// ── GET /api/dashboard — Main KPI summary ─────────────────────────────────
router.get("/", authenticate, (req, res, next) => {
  try {
    const db = getDB();

    const patentStats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'granted' THEN 1 ELSE 0 END) AS granted,
        SUM(CASE WHEN status IN ('complete_filed','provisional_filed','under_examination','published') THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN jurisdiction = 'International' THEN 1 ELSE 0 END) AS international,
        SUM(COALESCE(licensing_revenue, 0)) AS total_licensing_revenue
      FROM patents`).get();

    const startupStats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN incubation_status = 'active' THEN 1 ELSE 0 END) AS active_incubation,
        SUM(COALESCE(total_funding, 0)) AS total_funding_raised,
        SUM(COALESCE(valuation, 0)) AS total_valuation,
        SUM(COALESCE(revenue_arr, 0)) AS total_arr,
        SUM(COALESCE(employees, 0)) AS total_jobs_created
      FROM startups`).get();

    const fellowStats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN tier = 'Innovation Fellow' THEN 1 ELSE 0 END) AS innovation_fellows,
        SUM(CASE WHEN tier = 'Research Associate' THEN 1 ELSE 0 END) AS research_associates,
        SUM(CASE WHEN tier = 'Club Member' THEN 1 ELSE 0 END) AS club_members
      FROM fellows`).get();

    const projectStats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN stage = 'commercialized' THEN 1 ELSE 0 END) AS commercialized,
        SUM(CASE WHEN stage = 'startup' THEN 1 ELSE 0 END) AS at_startup,
        SUM(CASE WHEN stage = 'patent_filed' THEN 1 ELSE 0 END) AS at_patent,
        SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) AS featured,
        AVG(progress) AS avg_progress
      FROM projects`).get();

    const universityStats = db.prepare(`
      SELECT COUNT(*) AS total, SUM(innovation_club_active) AS clubs_active, SUM(club_members) AS total_club_members
      FROM universities`).get();

    const fundingStats = db.prepare(`
      SELECT
        SUM(CASE WHEN status = 'disbursed' THEN amount ELSE 0 END) AS total_disbursed,
        SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END) AS total_approved,
        COUNT(DISTINCT source) AS funding_sources
      FROM funding_records`).get();

    const programStats = db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'ongoing' THEN 1 ELSE 0 END) AS ongoing,
        SUM(registered_count) AS total_registrations,
        SUM(COALESCE(prize_pool, 0)) AS total_prize_pool
      FROM programs`).get();

    // Domain-wise breakdown
    const domainBreakdown = db.prepare(`
      SELECT d.name, d.icon, d.color,
        COUNT(DISTINCT p.id) AS projects,
        COUNT(DISTINCT pt.id) AS patents,
        COUNT(DISTINCT s.id) AS startups,
        COUNT(DISTINCT f.id) AS fellows
      FROM domains d
      LEFT JOIN projects p ON p.domain_id = d.id
      LEFT JOIN patents pt ON pt.domain_id = d.id
      LEFT JOIN startups s ON s.domain_id = d.id
      LEFT JOIN fellows f ON f.domain_id = d.id
      GROUP BY d.id
      ORDER BY projects DESC`).all();

    // Recent activity - last 5 patents
    const recentPatents = db.prepare(`
      SELECT p.title, p.status, p.filing_date, d.name AS domain, p.filing_type
      FROM patents p LEFT JOIN domains d ON p.domain_id = d.id
      ORDER BY p.created_at DESC LIMIT 5`).all();

    // Recent startups
    const recentStartups = db.prepare(`
      SELECT s.name, s.stage, s.total_funding, s.founding_date, d.name AS domain
      FROM startups s LEFT JOIN domains d ON s.domain_id = d.id
      ORDER BY s.created_at DESC LIMIT 5`).all();

    // Top projects by TRL
    const topProjects = db.prepare(`
      SELECT p.title, p.stage, p.progress, p.trl_level, p.impact_potential, d.name AS domain
      FROM projects p LEFT JOIN domains d ON p.domain_id = d.id
      ORDER BY p.trl_level DESC, p.progress DESC LIMIT 5`).all();

    // Monthly patent filing trend (current year)
    const patentTrend = db.prepare(`
      SELECT strftime('%Y-%m', filing_date) AS month, COUNT(*) AS count
      FROM patents
      WHERE filing_date >= date('now', '-12 months')
      GROUP BY month ORDER BY month`).all();

    // Funding by source
    const fundingBySource = db.prepare(`
      SELECT source, SUM(amount) AS total, COUNT(*) AS count
      FROM funding_records WHERE status IN ('disbursed','approved')
      GROUP BY source ORDER BY total DESC`).all();

    // Five-year goal progress
    const fiveYearGoals = [
      { goal: "Patented Technologies", target: 100, current: patentStats.total,   unit: "patents" },
      { goal: "Incubated Startups",    target: 50,  current: startupStats.total,  unit: "startups" },
      { goal: "Innovation Fellows",    target: 5000,current: fellowStats.total,   unit: "people" },
      { goal: "Partner Universities",  target: 200, current: universityStats.total,unit: "institutions" },
    ];

    res.json({
      success: true,
      data: {
        kpis: {
          patents:      patentStats,
          startups:     startupStats,
          fellows:      fellowStats,
          projects:     projectStats,
          universities: universityStats,
          funding:      fundingStats,
          programs:     programStats,
        },
        domainBreakdown,
        recentActivity: {
          patents:  recentPatents,
          startups: recentStartups,
          projects: topProjects,
        },
        trends: {
          patentFiling:  patentTrend,
          fundingBySource,
        },
        fiveYearGoals,
      },
    });
  } catch (err) { next(err); }
});

// ── GET /api/dashboard/ecosystem-value ────────────────────────────────────
router.get("/ecosystem-value", authenticate, (req, res, next) => {
  try {
    const db = getDB();
    const { total_valuation }    = db.prepare("SELECT SUM(COALESCE(valuation,0)) AS total_valuation FROM startups").get();
    const { total_ip_value }     = db.prepare("SELECT SUM(COALESCE(valuation,0)) AS total_ip_value FROM patents").get();
    const { total_disbursed }    = db.prepare("SELECT SUM(CASE WHEN status='disbursed' THEN amount ELSE 0 END) AS total_disbursed FROM funding_records").get();
    const { total_licensing }    = db.prepare("SELECT SUM(COALESCE(licensing_revenue,0)) AS total_licensing FROM patents").get();
    const total = (total_valuation || 0) + (total_ip_value || 0) + (total_licensing || 0);

    res.json({
      success: true,
      data: {
        startup_valuations:  total_valuation  || 0,
        ip_portfolio_value:  total_ip_value   || 0,
        total_funding_deployed: total_disbursed || 0,
        licensing_revenue:   total_licensing  || 0,
        total_ecosystem_value: total,
        target_5yr: 1000000000, // ₹100 Cr = 1B INR
        progress_percent: ((total / 1000000000) * 100).toFixed(2),
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
