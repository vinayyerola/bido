# 🇮🇳 BIDO Backend API
**Bharat Innovation & Development Organization — Node.js / Express / SQLite**

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your values

# 3. Seed the database with sample data
npm run seed

# 4. Start the server
npm run dev         # development (nodemon)
npm start           # production
```

Server runs at: **http://localhost:5000**

---

## 🔐 Default Credentials (after seeding)

| Role    | Email                    | Password   |
|---------|--------------------------|------------|
| Admin   | vinayyerola@gmail.com           | BIDO@2024  |
| Manager | vinayyerola @gmail.com          | BIDO@2024  |
| Fellow  | vinayyerola @gmail.com           | BIDO@2024  |
| Mentor  | vinayyerola @gmail.com           | BIDO@2024 |

---

## 📋 API Reference

All endpoints (except auth) require Bearer token:
```
Authorization: Bearer <token>
```

### Base URL
```
http://localhost:5000/api
```

---

### 🔑 Authentication  `/api/auth`

| Method | Endpoint             | Auth | Description           |
|--------|----------------------|------|-----------------------|
| POST   | `/auth/register`     | No   | Register new user     |
| POST   | `/auth/login`        | No   | Login, get JWT token  |
| GET    | `/auth/me`           | Yes  | Get current profile   |
| PUT    | `/auth/me`           | Yes  | Update profile        |
| POST   | `/auth/change-password` | Yes | Change password     |
| GET    | `/auth/users`        | Admin| List all users        |

**Login Request:**
```json
POST /api/auth/login
{
  "email": "admin@bido.in",
  "password": "BIDO@2024"
}
```
**Response:**
```json
{
  "success": true,
  "token": "eyJhbGci...",
  "user": { "id": "...", "name": "Dr. Arjun Sharma", "role": "admin" }
}
```

---

### 📊 Dashboard  `/api/dashboard`

| Method | Endpoint                       | Description                 |
|--------|--------------------------------|-----------------------------|
| GET    | `/dashboard`                   | Full KPI summary            |
| GET    | `/dashboard/ecosystem-value`   | Total ecosystem valuation   |

**Dashboard Response includes:**
- `kpis` — patents, startups, fellows, projects, universities, funding, programs
- `domainBreakdown` — per-domain counts
- `recentActivity` — latest patents, startups, top projects
- `trends` — monthly patent filing, funding by source
- `fiveYearGoals` — progress towards 5-year targets

---

### 🎓 Fellows  `/api/fellows`

| Method | Endpoint                  | Auth         | Description         |
|--------|---------------------------|--------------|---------------------|
| GET    | `/fellows`                | Yes          | List fellows        |
| GET    | `/fellows/:id`            | Yes          | Get fellow details  |
| GET    | `/fellows/stats/summary`  | Yes          | Stats by tier/domain|
| POST   | `/fellows`                | Admin/Manager| Create fellow       |
| PUT    | `/fellows/:id`            | Admin/Manager| Update fellow       |
| DELETE | `/fellows/:id`            | Admin        | Deactivate fellow   |

**Query Params:** `tier`, `domain_id`, `university_id`, `status`, `zone`, `search`, `page`, `limit`

---

### 📜 Patents  `/api/patents`

| Method | Endpoint                  | Auth         | Description         |
|--------|---------------------------|--------------|---------------------|
| GET    | `/patents`                | Yes          | List patents        |
| GET    | `/patents/:id`            | Yes          | Patent details      |
| GET    | `/patents/stats/overview` | Yes          | Patent analytics    |
| POST   | `/patents`                | Admin/Manager| File new patent     |
| PUT    | `/patents/:id`            | Admin/Manager| Update status/info  |
| DELETE | `/patents/:id`            | Admin        | Delete record       |

**Query Params:** `status`, `filing_type`, `jurisdiction`, `domain_id`, `licensing_status`, `search`, `page`, `limit`

**Patent Status Flow:**
```
draft → provisional_filed → complete_filed → under_examination → published → granted
                                                                           ↘ rejected
```

---

### 🚀 Startups  `/api/startups`

| Method | Endpoint                   | Auth         | Description           |
|--------|----------------------------|--------------|-----------------------|
| GET    | `/startups`                | Yes          | List startups         |
| GET    | `/startups/:id`            | Yes          | Startup + funding     |
| GET    | `/startups/stats/overview` | Yes          | Funding analytics     |
| POST   | `/startups`                | Admin/Manager| Register startup      |
| PUT    | `/startups/:id`            | Admin/Manager| Update startup info   |
| DELETE | `/startups/:id`            | Admin        | Remove record         |

**Stage Flow:** `ideation → pre_seed → seed → series_a → series_b → revenue_stage`

---

### 🔬 Projects  `/api/projects`

| Method | Endpoint          | Auth         | Description           |
|--------|-------------------|--------------|-----------------------|
| GET    | `/projects`       | Yes          | List projects         |
| GET    | `/projects/:id`   | Yes          | Full project details  |
| GET    | `/projects/pipeline` | Yes       | Pipeline view by stage|
| POST   | `/projects`       | Admin/Manager| Create project        |
| PUT    | `/projects/:id`   | Admin/Manager| Update project        |
| DELETE | `/projects/:id`   | Admin        | Delete project        |

---

### 🏆 Programs  `/api/programs`

| Method | Endpoint                   | Auth         | Description            |
|--------|----------------------------|--------------|------------------------|
| GET    | `/programs`                | Yes          | List programs          |
| GET    | `/programs/:id`            | Yes          | Program + registrations|
| POST   | `/programs`                | Admin/Manager| Create program         |
| PUT    | `/programs/:id`            | Admin/Manager| Update program         |
| POST   | `/programs/:id/register`   | Yes          | Register fellow        |

---

### 🏫 Universities  `/api/universities`

| Method | Endpoint                  | Auth         | Description              |
|--------|---------------------------|--------------|--------------------------|
| GET    | `/universities`           | Yes          | List institutions        |
| GET    | `/universities/stats`     | Yes          | Breakdown by type/zone   |
| GET    | `/universities/:id`       | Yes          | University + fellows     |
| POST   | `/universities`           | Admin/Manager| Add institution          |

---

### 🧬 Domains  `/api/domains`

| Method | Endpoint        | Auth | Description             |
|--------|-----------------|------|-------------------------|
| GET    | `/domains`      | Yes  | All domains with counts |
| GET    | `/domains/:id`  | Yes  | Domain detail view      |

---

### 🧑‍🏫 Mentors  `/api/mentors`

| Method | Endpoint        | Auth         | Description     |
|--------|-----------------|--------------|-----------------|
| GET    | `/mentors`      | Yes          | List mentors    |
| GET    | `/mentors/:id`  | Yes          | Mentor + work   |
| POST   | `/mentors`      | Admin/Manager| Add mentor      |

---

### 💰 Funding  `/api/funding`

| Method | Endpoint            | Auth         | Description       |
|--------|---------------------|--------------|-------------------|
| GET    | `/funding`          | Yes          | All funding records|
| GET    | `/funding/summary`  | Yes          | Aggregated stats  |
| POST   | `/funding`          | Admin/Manager| Record funding    |
| PUT    | `/funding/:id`      | Admin/Manager| Update status     |

---

### 📅 Events  `/api/events`

| Method | Endpoint                    | Auth         | Description      |
|--------|-----------------------------|--------------|------------------|
| GET    | `/events`                   | Yes          | List events      |
| POST   | `/events`                   | Admin/Manager| Create event     |
| PUT    | `/events/:id/register`      | Yes          | Register for event|

---

## 🗄️ Database Schema

13 tables — see `src/db/schema.js`:
- `users` — platform accounts with roles
- `fellows` — innovation fellows & researchers
- `mentors` — expert mentors and advisors
- `universities` — partner institutions
- `domains` — technology domains
- `projects` — innovation projects
- `patents` — IP portfolio
- `startups` — incubated companies
- `funding_records` — all funding sources
- `programs` — fellowships, hackathons, bootcamps
- `program_registrations` — fellow registrations
- `events` — upcoming and past events
- `audit_log` — activity tracking

---

## 🏗️ Project Structure

```
bido-backend/
├── server.js               # Express app entry point
├── package.json
├── .env.example
├── bido.db                 # SQLite database (auto-created)
└── src/
    ├── config/
    │   └── database.js     # SQLite singleton connection
    ├── middleware/
    │   ├── auth.js         # JWT authenticate + authorize
    │   └── errorHandler.js # Global error handler
    ├── db/
    │   ├── schema.js       # Table definitions + indexes
    │   ├── seed.js         # Sample data for India
    │   └── reset.js        # Reset + re-seed
    └── routes/
        ├── auth.js
        ├── dashboard.js
        ├── fellows.js
        ├── patents.js
        ├── startups.js
        ├── projects.js
        ├── programs.js
        ├── universities.js
        ├── domains.js
        ├── mentors.js
        ├── funding.js
        └── events.js
```

---

## 🔒 Role Permissions

| Role              | Access Level                                          |
|-------------------|-------------------------------------------------------|
| `admin`           | Full access — create, read, update, delete everything |
| `manager`         | Create + update all records, cannot delete            |
| `fellow`          | Read all, register for programs/events                |
| `mentor`          | Read all, update own mentor profile                   |
| `startup_founder` | Read all, update own startup                          |
| `industry_partner`| Read relevant records                                 |
| `viewer`          | Read-only access                                      |

---

## 📝 Notes

- **Database**: SQLite (via `better-sqlite3`) — zero-config, all data in `bido.db`
- **Auth**: JWT tokens with configurable expiry (default 24h)
- **Validation**: `express-validator` on all write endpoints
- **Rate Limiting**: 300 req/15min global, 20 req/15min on auth routes
- **JSON arrays** stored as text in SQLite (parse in client)

---

*BIDO Backend API — Built for India's Innovation Ecosystem 🇮🇳*
