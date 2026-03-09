require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });
const bcrypt = require("bcryptjs");
const { v4: uuid } = require("uuid");
const { initializeDatabase } = require("./schema");
const { getDB } = require("../config/database");

initializeDatabase();
const db = getDB();

const run = db.transaction(() => {
  console.log("🌱  Seeding BIDO database...\n");

  /* ── DOMAINS ──────────────────────────────────────────────── */
  const domains = [
    { id: uuid(), name: "Artificial Intelligence & ML",     icon: "🤖", color: "#38BDF8", description: "AI, Machine Learning, Deep Learning, NLP, Computer Vision", opportunities: 35, maturity_score: 85 },
    { id: uuid(), name: "Biotechnology & Drug Discovery",   icon: "🧬", color: "#FB7185", description: "CRISPR, Precision Medicine, Biosensors, Vaccines",           opportunities: 28, maturity_score: 75 },
    { id: uuid(), name: "Renewable Energy",                 icon: "⚡", color: "#FFD700", description: "Solar, Green Hydrogen, Energy Storage, Smart Grids",         opportunities: 32, maturity_score: 70 },
    { id: uuid(), name: "Healthcare Technologies",          icon: "🏥", color: "#00A86B", description: "Remote Diagnostics, Medical Devices, Digital Health",         opportunities: 40, maturity_score: 80 },
    { id: uuid(), name: "Agriculture Technology",           icon: "🌾", color: "#86EFAC", description: "Precision Farming, Drones, Soil Analytics, Cold Chain",       opportunities: 25, maturity_score: 65 },
    { id: uuid(), name: "Advanced Materials",               icon: "⚗️", color: "#A78BFA", description: "Graphene, Nanomaterials, Smart Polymers, Composites",         opportunities: 20, maturity_score: 60 },
    { id: uuid(), name: "Robotics & Automation",            icon: "🦾", color: "#FF6B00", description: "Industrial Robots, Surgical Robots, Autonomous Systems",      opportunities: 30, maturity_score: 72 },
    { id: uuid(), name: "Space & Defense Technologies",     icon: "🛸", color: "#FCD34D", description: "Satellite Tech, Drone Defense, Navigation, Materials R&D",    opportunities: 18, maturity_score: 55 },
  ];
  const insertDomain = db.prepare("INSERT OR IGNORE INTO domains (id,name,icon,color,description,opportunities,maturity_score) VALUES (?,?,?,?,?,?,?)");
  domains.forEach(d => insertDomain.run(d.id, d.name, d.icon, d.color, d.description, d.opportunities, d.maturity_score));
  console.log(`  ✓  ${domains.length} domains`);

  /* ── UNIVERSITIES ─────────────────────────────────────────── */
  const universities = [
    { id: uuid(), name: "Indian Institute of Technology Delhi",   short_name: "IIT Delhi",   type: "IIT",                city: "New Delhi",  state: "Delhi",         zone: "North",  ranking: 2,   club_members: 120, total_fellows: 45 },
    { id: uuid(), name: "Indian Institute of Technology Bombay",  short_name: "IIT Bombay",  type: "IIT",                city: "Mumbai",     state: "Maharashtra",   zone: "West",   ranking: 3,   club_members: 140, total_fellows: 52 },
    { id: uuid(), name: "Indian Institute of Technology Madras",  short_name: "IIT Madras",  type: "IIT",                city: "Chennai",    state: "Tamil Nadu",    zone: "South",  ranking: 1,   club_members: 135, total_fellows: 48 },
    { id: uuid(), name: "National Institute of Technology Trichy",short_name: "NIT Trichy",  type: "NIT",                city: "Tiruchirappalli","state": "Tamil Nadu",zone: "South",  ranking: 8,   club_members: 90,  total_fellows: 30 },
    { id: uuid(), name: "IIIT Hyderabad",                         short_name: "IIIT-H",      type: "IIIT",               city: "Hyderabad",  state: "Telangana",     zone: "South",  ranking: 12,  club_members: 75,  total_fellows: 22 },
    { id: uuid(), name: "Jadavpur University",                    short_name: "JU Kolkata",  type: "State University",   city: "Kolkata",    state: "West Bengal",   zone: "East",   ranking: 18,  club_members: 60,  total_fellows: 18 },
    { id: uuid(), name: "Delhi Technological University",         short_name: "DTU Delhi",   type: "State University",   city: "New Delhi",  state: "Delhi",         zone: "North",  ranking: 25,  club_members: 80,  total_fellows: 25 },
    { id: uuid(), name: "Savitribai Phule Pune University",       short_name: "SPPU Pune",   type: "State University",   city: "Pune",       state: "Maharashtra",   zone: "West",   ranking: 30,  club_members: 55,  total_fellows: 15 },
    { id: uuid(), name: "IIT Kharagpur",                          short_name: "IIT KGP",     type: "IIT",                city: "Kharagpur",  state: "West Bengal",   zone: "East",   ranking: 5,   club_members: 125, total_fellows: 42 },
    { id: uuid(), name: "Indian Institute of Science",            short_name: "IISc",        type: "Central University", city: "Bengaluru",  state: "Karnataka",     zone: "South",  ranking: 1,   club_members: 100, total_fellows: 38 },
  ];
  const insertUniversity = db.prepare("INSERT OR IGNORE INTO universities (id,name,short_name,type,city,state,zone,ranking,innovation_club_active,club_members,total_fellows) VALUES (?,?,?,?,?,?,?,?,1,?,?)");
  universities.forEach(u => insertUniversity.run(u.id, u.name, u.short_name, u.type, u.city, u.state, u.zone, u.ranking, u.club_members, u.total_fellows));
  console.log(`  ✓  ${universities.length} universities`);

  /* ── USERS ────────────────────────────────────────────────── */
  const passwordHash = bcrypt.hashSync("BIDO@2024", 10);
  const users = [
    { id: uuid(), name: "Dr. Arjun Sharma",      email: "admin@bido.in",              role: "admin",           password: passwordHash },
    { id: uuid(), name: "Priya Nair",            email: "manager@bido.in",            role: "manager",         password: passwordHash },
    { id: uuid(), name: "Rahul Gupta",           email: "rahul.gupta@bido.in",        role: "fellow",          password: passwordHash },
    { id: uuid(), name: "Ananya Krishnamurthy",  email: "ananya.k@bido.in",           role: "fellow",          password: passwordHash },
    { id: uuid(), name: "Karan Singh",           email: "karan.singh@bido.in",        role: "startup_founder", password: passwordHash },
    { id: uuid(), name: "Dr. Sunita Patel",      email: "sunita.patel@mentor.bido.in",role: "mentor",          password: passwordHash },
    { id: uuid(), name: "Vikram Malhotra",       email: "vikram@bido.in",             role: "industry_partner",password: passwordHash },
  ];
  const insertUser = db.prepare("INSERT OR IGNORE INTO users (id,name,email,password,role) VALUES (?,?,?,?,?)");
  users.forEach(u => insertUser.run(u.id, u.name, u.email, u.password, u.role));
  console.log(`  ✓  ${users.length} users (default password: BIDO@2024)`);

  /* ── MENTORS ──────────────────────────────────────────────── */
  const mentors = [
    { id: uuid(), name: "Dr. K. Radhakrishnan",   email: "k.radhakrishnan@mentor.bido.in", designation: "Former Chairman", organization: "ISRO", mentor_type: "Technical",  expertise: JSON.stringify(["Space Tech","Satellite Systems","Leadership"]), rating: 4.9, sessions_conducted: 32 },
    { id: uuid(), name: "Bhavish Aggarwal",       email: "bhavish.a@mentor.bido.in",      designation: "Co-Founder & CEO", organization: "Ola Group", mentor_type: "Business", expertise: JSON.stringify(["EV","Mobility","Startup Scaling"]), rating: 4.7, sessions_conducted: 18 },
    { id: uuid(), name: "Dr. Tessy Thomas",       email: "tessy.t@mentor.bido.in",        designation: "Director General", organization: "DRDO", mentor_type: "Technical",  expertise: JSON.stringify(["Defense Tech","Missile Systems","R&D Management"]), rating: 4.8, sessions_conducted: 25 },
    { id: uuid(), name: "Nandan Nilekani",        email: "nandan.n@mentor.bido.in",       designation: "Co-Founder", organization: "Infosys / EkStep", mentor_type: "Business", expertise: JSON.stringify(["Digital Public Infrastructure","Aadhaar","Policy"]), rating: 4.9, sessions_conducted: 15 },
    { id: uuid(), name: "Dr. Priya Chandrasekaran",email: "priya.c@mentor.bido.in",       designation: "Managing Director", organization: "Cisco India", mentor_type: "Industry", expertise: JSON.stringify(["Networking","AI","Digital Transformation"]), rating: 4.6, sessions_conducted: 22 },
    { id: uuid(), name: "Adv. Rajan Mehta",      email: "rajan.m@mentor.bido.in",        designation: "Senior Patent Attorney", organization: "Mehta & Associates", mentor_type: "IP/Legal", expertise: JSON.stringify(["Patent Filing","IP Strategy","Technology Licensing"]), rating: 4.8, sessions_conducted: 40 },
  ];
  const insertMentor = db.prepare("INSERT OR IGNORE INTO mentors (id,name,email,designation,organization,mentor_type,expertise,rating,sessions_conducted) VALUES (?,?,?,?,?,?,?,?,?)");
  mentors.forEach(m => insertMentor.run(m.id, m.name, m.email, m.designation, m.organization, m.mentor_type, m.expertise, m.rating, m.sessions_conducted));
  console.log(`  ✓  ${mentors.length} mentors`);

  /* ── FELLOWS ──────────────────────────────────────────────── */
  const fellows = [
    { id: uuid(), name: "Aryan Verma",      email: "aryan.v@fellow.bido.in",   tier: "Innovation Fellow",  domain_id: domains[0].id, university_id: universities[0].id, batch_year: 2024, degree: "B.Tech CSE",     stipend: 25000, status: "active" },
    { id: uuid(), name: "Sneha Iyer",       email: "sneha.i@fellow.bido.in",   tier: "Innovation Fellow",  domain_id: domains[1].id, university_id: universities[2].id, batch_year: 2024, degree: "M.Sc Biotech",   stipend: 25000, status: "active" },
    { id: uuid(), name: "Rohan Das",        email: "rohan.d@fellow.bido.in",   tier: "Research Associate", domain_id: domains[2].id, university_id: universities[8].id, batch_year: 2023, degree: "PhD Energy",     stipend: 35000, status: "active" },
    { id: uuid(), name: "Kavya Reddy",      email: "kavya.r@fellow.bido.in",   tier: "Innovation Fellow",  domain_id: domains[3].id, university_id: universities[4].id, batch_year: 2024, degree: "B.Tech ECE",     stipend: 25000, status: "active" },
    { id: uuid(), name: "Aditya Kulkarni",  email: "aditya.k@fellow.bido.in",  tier: "Innovation Fellow",  domain_id: domains[4].id, university_id: universities[7].id, batch_year: 2024, degree: "B.Tech AgriEng", stipend: 25000, status: "active" },
    { id: uuid(), name: "Meera Nambiar",    email: "meera.n@fellow.bido.in",   tier: "Research Associate", domain_id: domains[5].id, university_id: universities[9].id, batch_year: 2023, degree: "M.Tech Materials",stipend: 35000, status: "active" },
    { id: uuid(), name: "Siddharth Roy",    email: "siddharth.r@fellow.bido.in",tier:"Innovation Fellow",  domain_id: domains[6].id, university_id: universities[1].id, batch_year: 2024, degree: "B.Tech Mech",    stipend: 25000, status: "active" },
    { id: uuid(), name: "Pooja Banerjee",   email: "pooja.b@fellow.bido.in",   tier: "Research Associate", domain_id: domains[7].id, university_id: universities[5].id, batch_year: 2023, degree: "M.Tech Aero",    stipend: 35000, status: "active" },
    { id: uuid(), name: "Nikhil Agarwal",   email: "nikhil.a@fellow.bido.in",  tier: "Club Member",        domain_id: domains[0].id, university_id: universities[6].id, batch_year: 2025, degree: "B.Tech CSE",     stipend: 0,     status: "active" },
    { id: uuid(), name: "Divya Sharma",     email: "divya.s@fellow.bido.in",   tier: "Innovation Fellow",  domain_id: domains[3].id, university_id: universities[3].id, batch_year: 2024, degree: "B.Tech BioMed",  stipend: 25000, status: "active" },
  ];
  const insertFellow = db.prepare("INSERT OR IGNORE INTO fellows (id,name,email,tier,domain_id,university_id,batch_year,degree,stipend,status) VALUES (?,?,?,?,?,?,?,?,?,?)");
  fellows.forEach(f => insertFellow.run(f.id, f.name, f.email, f.tier, f.domain_id, f.university_id, f.batch_year, f.degree, f.stipend, f.status));
  console.log(`  ✓  ${fellows.length} fellows`);

  /* ── PROJECTS ─────────────────────────────────────────────── */
  const projects = [
    { id: uuid(), title: "AgroVision AI: Crop Disease Detection using Satellite Imagery", domain_id: domains[4].id, stage: "patent_filed",  lead_fellow_id: fellows[4].id, mentor_id: mentors[0].id, university_id: universities[7].id, progress: 75, funding_received: 800000,  funding_required: 1200000, trl_level: 5, impact_potential: "High",   is_featured: 1 },
    { id: uuid(), title: "NanoBio Wound Dressing with Antimicrobial Nanoparticles",       domain_id: domains[5].id, stage: "testing",       lead_fellow_id: fellows[5].id, mentor_id: mentors[2].id, university_id: universities[9].id, progress: 55, funding_received: 600000,  funding_required: 2000000, trl_level: 4, impact_potential: "High",   is_featured: 1 },
    { id: uuid(), title: "DeepMed: AI-Powered Rural Diagnostic Platform",                 domain_id: domains[3].id, stage: "startup",       lead_fellow_id: fellows[3].id, mentor_id: mentors[4].id, university_id: universities[4].id, progress: 90, funding_received: 5000000, funding_required: 0,       trl_level: 7, impact_potential: "Critical",is_featured: 1 },
    { id: uuid(), title: "HydroStore: Low-Cost Flow Battery for Rural Electrification",   domain_id: domains[2].id, stage: "prototype",     lead_fellow_id: fellows[2].id, mentor_id: mentors[0].id, university_id: universities[8].id, progress: 40, funding_received: 300000,  funding_required: 1500000, trl_level: 3, impact_potential: "Critical",is_featured: 0 },
    { id: uuid(), title: "SurgBot: 5-DOF Laparoscopic Surgical Robot",                   domain_id: domains[6].id, stage: "patent_filed",  lead_fellow_id: fellows[6].id, mentor_id: mentors[2].id, university_id: universities[1].id, progress: 70, funding_received: 1500000, funding_required: 3000000, trl_level: 5, impact_potential: "High",   is_featured: 1 },
    { id: uuid(), title: "BharatLang: Multilingual NLP Engine for 22 Indian Languages",  domain_id: domains[0].id, stage: "commercialized",lead_fellow_id: fellows[0].id, mentor_id: mentors[3].id, university_id: universities[0].id, progress: 100,funding_received: 10000000,funding_required: 0,       trl_level: 9, impact_potential: "Critical",is_featured: 1 },
  ];
  const insertProject = db.prepare(`INSERT OR IGNORE INTO projects (id,title,domain_id,stage,lead_fellow_id,mentor_id,university_id,progress,funding_received,funding_required,trl_level,impact_potential,is_featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  projects.forEach(p => insertProject.run(p.id, p.title, p.domain_id, p.stage, p.lead_fellow_id, p.mentor_id, p.university_id, p.progress, p.funding_received, p.funding_required, p.trl_level, p.impact_potential, p.is_featured));
  console.log(`  ✓  ${projects.length} projects`);

  /* ── PATENTS ──────────────────────────────────────────────── */
  const patents = [
    { id: uuid(), project_id: projects[0].id, title: "Method and System for Real-Time Crop Disease Detection Using Multi-Spectral Satellite Imagery and Deep Learning", inventors: JSON.stringify(["Aditya Kulkarni","Dr. K. Radhakrishnan"]), domain_id: domains[4].id, filing_type: "Complete",     jurisdiction: "India",         application_number: "202411001234", filing_date: "2024-03-15", status: "under_examination", patent_office: "Indian Patent Office",  claims_count: 18, licensing_status: "available" },
    { id: uuid(), project_id: projects[4].id, title: "Compact 5-DOF Laparoscopic Surgical Manipulator with Haptic Feedback and Autonomous Tremor Cancellation",       inventors: JSON.stringify(["Siddharth Roy","Dr. Tessy Thomas"]),          domain_id: domains[6].id, filing_type: "PCT",          jurisdiction: "International", application_number: "PCT/IN2024/050892", filing_date: "2024-06-20", status: "complete_filed",    patent_office: "WIPO",                  claims_count: 24, licensing_status: "pending"   },
    { id: uuid(), project_id: projects[5].id, title: "Cross-Lingual Transfer Learning Architecture for Low-Resource Indian Languages with Zero-Shot Translation",       inventors: JSON.stringify(["Aryan Verma","Nandan Nilekani"]),             domain_id: domains[0].id, filing_type: "Complete",     jurisdiction: "India",         application_number: "202411005678", filing_date: "2024-01-10", status: "granted",           patent_office: "Indian Patent Office",  claims_count: 15, licensing_status: "licensed", licensing_revenue: 2500000 },
    { id: uuid(), project_id: projects[1].id, title: "Biodegradable Silver Nanoparticle-Impregnated Hydrogel Wound Dressing with Controlled Release Mechanism",         inventors: JSON.stringify(["Meera Nambiar","Dr. Sunita Patel"]),          domain_id: domains[5].id, filing_type: "Provisional",  jurisdiction: "India",         application_number: "202411008901", filing_date: "2024-08-05", status: "provisional_filed", patent_office: "Indian Patent Office",  claims_count: 8,  licensing_status: "available" },
    { id: uuid(), project_id: projects[2].id, title: "AI-Assisted Tele-Diagnostic System for Multi-Disease Screening in Resource-Limited Healthcare Settings",           inventors: JSON.stringify(["Kavya Reddy","Dr. Priya Chandrasekaran"]),    domain_id: domains[3].id, filing_type: "Complete",     jurisdiction: "India",         application_number: "202411002345", filing_date: "2024-04-22", status: "published",         patent_office: "Indian Patent Office",  claims_count: 20, licensing_status: "licensed", licensing_revenue: 1800000 },
  ];
  const insertPatent = db.prepare(`INSERT OR IGNORE INTO patents (id,project_id,title,inventors,domain_id,filing_type,jurisdiction,application_number,filing_date,status,patent_office,claims_count,licensing_status,licensing_revenue) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  patents.forEach(p => insertPatent.run(p.id, p.project_id, p.title, p.inventors, p.domain_id, p.filing_type, p.jurisdiction, p.application_number, p.filing_date, p.status, p.patent_office, p.claims_count, p.licensing_status, p.licensing_revenue || 0));
  console.log(`  ✓  ${patents.length} patents`);

  /* ── STARTUPS ─────────────────────────────────────────────── */
  const startups = [
    { id: uuid(), project_id: projects[5].id, name: "BharatLang Technologies",  legal_name: "BharatLang Technologies Pvt. Ltd.", tagline: "Building the Language Stack for Bharat", domain_id: domains[0].id, stage: "series_a",     founding_date: "2023-09-01", total_funding: 50000000, valuation: 250000000, revenue_arr: 12000000, employees: 28, patents_count: 2, incubation_status: "active",   is_featured: 1 },
    { id: uuid(), project_id: projects[2].id, name: "DeepMed Health",           legal_name: "DeepMed Health Solutions Pvt. Ltd.",  tagline: "AI Diagnostics for Every Indian",      domain_id: domains[3].id, stage: "seed",         founding_date: "2024-02-15", total_funding: 12000000, valuation: 60000000,  revenue_arr: 2400000,  employees: 12, patents_count: 1, incubation_status: "active",   is_featured: 1 },
    { id: uuid(), project_id: projects[0].id, name: "AgroVision India",         legal_name: "AgroVision India Pvt. Ltd.",          tagline: "Precision Farming from Space",         domain_id: domains[4].id, stage: "pre_seed",     founding_date: "2024-07-01", total_funding: 2500000,  valuation: 15000000,  revenue_arr: 0,        employees: 5,  patents_count: 1, incubation_status: "active",   is_featured: 0 },
    { id: uuid(), project_id: projects[4].id, name: "SurgBot Robotics",         legal_name: "SurgBot Robotics Pvt. Ltd.",          tagline: "Democratizing Surgical Excellence",    domain_id: domains[6].id, stage: "pre_seed",     founding_date: "2024-05-10", total_funding: 3000000,  valuation: 20000000,  revenue_arr: 0,        employees: 7,  patents_count: 1, incubation_status: "active",   is_featured: 1 },
  ];
  const insertStartup = db.prepare(`INSERT OR IGNORE INTO startups (id,project_id,name,legal_name,tagline,domain_id,stage,founding_date,total_funding,valuation,revenue_arr,employees,patents_count,incubation_status,is_featured) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  startups.forEach(s => insertStartup.run(s.id, s.project_id, s.name, s.legal_name, s.tagline, s.domain_id, s.stage, s.founding_date, s.total_funding, s.valuation, s.revenue_arr, s.employees, s.patents_count, s.incubation_status, s.is_featured));
  console.log(`  ✓  ${startups.length} startups`);

  /* ── PROGRAMS ─────────────────────────────────────────────── */
  const programs = [
    { id: uuid(), name: "National Innovation Challenge 2025", type: "competition",  description: "India's largest student innovation competition with ₹5 Crore prize pool.", edition: "2025", status: "registration_open", start_date: "2025-03-01", end_date: "2025-05-31", registration_deadline: "2025-02-28", max_participants: 10000, registered_count: 3240, prize_pool: 50000000, budget: 80000000 },
    { id: uuid(), name: "BIDO Innovation Fellowship – Cohort 3", type: "fellowship", description: "12-month paid fellowship for top undergraduates and postgraduates.", edition: "Cohort 3", status: "ongoing", start_date: "2024-10-01", end_date: "2025-09-30", registration_deadline: "2024-09-15", max_participants: 500, registered_count: 487, prize_pool: null, budget: 150000000 },
    { id: uuid(), name: "Startup Bootcamp India 2025", type: "bootcamp", description: "Intensive 90-day program transforming research ideas into fundable startups.", edition: "2025-01", status: "upcoming", start_date: "2025-04-01", end_date: "2025-06-30", registration_deadline: "2025-03-20", max_participants: 100, registered_count: 67, prize_pool: null, budget: 20000000 },
    { id: uuid(), name: "AgriTech Innovation Sprint", type: "hackathon", description: "48-hour hackathon focused on agriculture technology challenges.", edition: "2024-02", status: "completed", start_date: "2024-11-15", end_date: "2024-11-17", registration_deadline: "2024-11-10", max_participants: 500, registered_count: 412, prize_pool: 5000000, budget: 8000000 },
  ];
  const insertProgram = db.prepare(`INSERT OR IGNORE INTO programs (id,name,type,description,edition,status,start_date,end_date,registration_deadline,max_participants,registered_count,prize_pool,budget) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  programs.forEach(p => insertProgram.run(p.id, p.name, p.type, p.description, p.edition, p.status, p.start_date, p.end_date, p.registration_deadline, p.max_participants, p.registered_count, p.prize_pool, p.budget));
  console.log(`  ✓  ${programs.length} programs`);

  /* ── FUNDING RECORDS ──────────────────────────────────────── */
  const fundings = [
    { id: uuid(), entity_type: "operations", entity_id: "bido-hq", source: "government_grant", source_name: "DST-SERB National Grant", amount: 100000000, grant_date: "2024-01-15", status: "disbursed", purpose: "Infrastructure & Operations Year 1" },
    { id: uuid(), entity_type: "operations", entity_id: "bido-hq", source: "industry_partnership", source_name: "Tata Consultancy Services R&D Fund", amount: 50000000, grant_date: "2024-03-01", status: "disbursed", purpose: "AI Research Labs Setup" },
    { id: uuid(), entity_type: "startup",    entity_id: startups[0].id, source: "venture_capital", source_name: "Sequoia Capital India Seed", amount: 30000000, grant_date: "2024-06-10", status: "disbursed", purpose: "Product Development & Team Expansion" },
    { id: uuid(), entity_type: "startup",    entity_id: startups[1].id, source: "government_grant", source_name: "BIRAC BIG Grant", amount: 5000000,  grant_date: "2024-08-20", status: "disbursed", purpose: "Clinical Trials & Regulatory Compliance" },
    { id: uuid(), entity_type: "project",   entity_id: projects[0].id, source: "government_grant", source_name: "ICAR Innovation Grant", amount: 800000, grant_date: "2024-04-01", status: "disbursed", purpose: "Prototype Satellite Data Acquisition" },
    { id: uuid(), entity_type: "program",   entity_id: programs[0].id, source: "industry_partnership", source_name: "National Innovation Challenge Sponsors", amount: 80000000, grant_date: "2024-12-01", status: "approved", purpose: "NIC 2025 Prize Pool & Operations" },
  ];
  const insertFunding = db.prepare(`INSERT OR IGNORE INTO funding_records (id,entity_type,entity_id,source,source_name,amount,grant_date,status,purpose) VALUES (?,?,?,?,?,?,?,?,?)`);
  fundings.forEach(f => insertFunding.run(f.id, f.entity_type, f.entity_id, f.source, f.source_name, f.amount, f.grant_date, f.status, f.purpose));
  console.log(`  ✓  ${fundings.length} funding records`);

  /* ── EVENTS ───────────────────────────────────────────────── */
  const events = [
    { id: uuid(), title: "BIDO National Demo Day Q1 2025",        type: "demo_day",      description: "Quarterly showcase of top BIDO projects to investors and industry.",  date: "2025-01-25", is_virtual: 0, max_attendees: 300, registered: 247, status: "upcoming" },
    { id: uuid(), title: "IP & Patents Masterclass",              type: "workshop",      description: "Workshop on patent filing, IP strategy and technology commercialization.", date: "2025-02-08", is_virtual: 1, max_attendees: 1000, registered: 678, status: "upcoming" },
    { id: uuid(), title: "India Innovation Summit 2025",          type: "conference",    description: "Annual flagship conference bringing together India's top innovators.",  date: "2025-04-15", is_virtual: 0, max_attendees: 2000, registered: 890, status: "upcoming" },
    { id: uuid(), title: "HealthTech Investor Meetup",            type: "investor_meet", description: "Curated investor meet for BIDO's healthcare technology startups.",      date: "2025-03-05", is_virtual: 1, max_attendees: 150, registered: 89,  status: "upcoming" },
  ];
  const insertEvent = db.prepare(`INSERT OR IGNORE INTO events (id,title,type,description,date,is_virtual,max_attendees,registered,status) VALUES (?,?,?,?,?,?,?,?,?)`);
  events.forEach(e => insertEvent.run(e.id, e.title, e.type, e.description, e.date, e.is_virtual, e.max_attendees, e.registered, e.status));
  console.log(`  ✓  ${events.length} events`);

  console.log("\n✅  Seeding complete!\n");
  console.log("   Default credentials:");
  console.log("   Admin   → admin@bido.in    / BIDO@2024");
  console.log("   Manager → manager@bido.in  / BIDO@2024");
  console.log("   Fellow  → rahul.gupta@bido.in / BIDO@2024\n");
});

try {
  run();
} catch (err) {
  console.error("❌  Seed failed:", err.message);
  process.exit(1);
}
