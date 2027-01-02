# SA_II Midterm Submission Info — MGM ISP Management System

> **Fill in the `( ... )` fields before building the final zip.** Do NOT put any password or database connection string in this file.

## Project

| Item | Value |
| ---- | ----- |
| Course | System Analysis II (SA_II) — Midterm |
| Class / Student code | SV20 |
| Project name | MGM ISP Management System |
| Submission zip | `SV20_SA_II-MGM-ISP_MT.zip` |
| GitHub repository | https://github.com/Savna/midterm_project |
| GitLab repository | https://gitlab.com/n-group140653/n-project |
| Hosting / Live URL | (fill after deploying to Render, e.g. https://mgm-isp.onrender.com) |
| Demo video (YouTube, 1–2 min) | (fill after uploading) |

## Members — MemberName(1,2,3)

| No | Full name | Role / Module | GitHub / GitLab username |
| -- | --------- | ------------- | ------------------------ |
| 1 | (Member 1 name) | (e.g. Backend / Database) | (username) |
| 2 | (Member 2 name) | (e.g. Frontend / UI) | (username) |
| 3 | (Member 3 name) | (e.g. Diagrams / Testing / Docs) | (username) |
| 4 | (optional) | | |
| 5 | (optional) | | |

## Project summary

MGM ISP Management System is a web-based Internet Service Provider management system.

- **Frontend**: HTML, CSS, JavaScript (`backend/public/`)
- **Backend**: Node.js + Express REST API (`backend/server.js`)
- **Database**: MongoDB (NoSQL, database `mgm_isp`)
- **Modules**: Dashboard & Reports, Customers, Packages, Subscriptions, Installations & Network, Routers, Monitoring, Support / Complaints, Payments & Invoices, Staff & Security, Promotions
- **System Flow**: see `docs/diagrams/` (PNG) and `docs/SYSTEM_FLOW.md` / `docs/MODULE_FLOWS.md`

## How to run locally

```powershell
cd backend
npm install
npm start
```

Open http://localhost:3000 (MongoDB must be running on `127.0.0.1:27017`; optional env vars `MONGODB_URI`, `MONGODB_DB`, `PORT`).
The first visit opens `/setup-admin.html` to create the admin account if none exists.
