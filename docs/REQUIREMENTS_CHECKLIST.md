# SA_II Midterm Requirements Checklist

ត្រួតពិនិត្យតាមវីដេអូរបស់គ្រូ ២ វីដេអូ៖

| Video | What the teacher shows |
| --- | --- |
| `SA_II-Midterm-Part2.wmv` | System Flow architecture: Members → Frontend → Project Completed → Source Code (GitHub/GitLab) → Hosting (Render/Vercel/AWS) → Go Live → SQL/NoSQL Database; UI → Call Service API → System Flow; module list; **Submit Formatting** note |
| `SA_II-SystemFlow.wmv` | Flowchart symbols (Terminator, Process, Decision, Input/Output, Database, Predefined Process, Flow Line, Document, Manual Input) and a sample Login → Show All Functions → Enrolment flow drawn in app.diagrams.net |

Submit note shown at the end of Part 2 (exact text):

```
Submit Formatting:
SV20_SA_II-ProjectName_MT.zip
(Git Link, Hosting Link, Record as VD, MemberName(1,2,3))
```

For MGM ISP the zip name is therefore **`SV20_SA_II-MGM-ISP_MT.zip`**.

---

## 1. Requirement vs. Project status

| # | Requirement (from video) | Status | Where in this project |
| - | ------------------------ | ------ | --------------------- |
| 1 | **System Flow diagram** drawn with standard flowchart symbols (start/end, process, decision, input/output, database, predefined process, flow line) | ✅ Done — **17 pages** | `docs/diagrams/MGM_ISP_Diagrams.drawio` (page 1 = Login flow, page 2 = Customer flow, page 3 = Deployment, **pages 4–17 = one System Flow per sidebar module**), PNGs in `docs/diagrams/` and `docs/diagrams/modules/` |
| 2 | **Login flow**: User → Login → Input Username & Password → Valid User? → No: Display Error → Alert → End; Yes: Show All Functions | ✅ Done | Page 1 of `MGM_ISP_Diagrams.drawio` / `system-flow.png` |
| 3 | **Function flow example** (teacher used Add Enrolment; we use Add Customer with validation, duplicate check, save to DB) | ✅ Done | Page 2 `add-customer-flow.png` |
| 4 | **System architecture / deployment flow**: Members → Frontend → Project Completed → Source Code Project (GitHub/GitLab) → Render/Vercel/AWS (Hosting) → Go Live to Production → SQL/NoSQL DB | ✅ Diagram done / ⏳ hosting not deployed yet | Page 3 `deployment-flow.png`; `render.yaml` is ready for Render deployment |
| 5 | **Source code hosted on Git server** (GitHub and/or GitLab) | ✅ Done | GitLab: https://gitlab.com/n-group140653/n-project · GitHub: https://github.com/Savna/midterm_project |
| 6 | **Database (SQL / NoSQL)** | ✅ Local / ⏳ cloud | MongoDB `mgm_isp` on `127.0.0.1:27017` works locally; for hosting, create a free **MongoDB Atlas** cluster and set `MONGODB_URI` |
| 7 | **Modules / functions** (teacher's example: Manage Employee, Attendance, Leave, Overtime, Payroll) | ✅ Done — **System Flow ដាច់ដោយឡែក 14 ទៀត** | MGM ISP has 14 sidebar pages: Dashboard, Customers, Internet Packages, Subscriptions, Installations, Network, Routers, Service Monitoring, Call Center & Support, Payments, Invoices, Staff Records, Security & Access, Promotions, Reports. Flow ម៉ូឌុលនីមួយៗ៖ `docs/MODULE_FLOWS.md`, `docs/diagrams/modules/*.png` |
| 8 | **Web UI → Call Service API → System Flow** | ✅ Done | Frontend `backend/public/*` calls REST API in `backend/server.js` (`/api/...`), stored in MongoDB |
| 9 | **Hosting Link** (live production URL) | ⏳ To do by you | Deploy to Render (see below) → paste URL into `docs/SUBMISSION_INFO.md` |
| 10 | **Record as VD / YouTube (1–2 min)** | ⏳ To do by you | Script + shot list ready: `docs/VIDEO_DEMO_SCRIPT.md`; upload to YouTube then paste link into `docs/SUBMISSION_INFO.md` |
| 11 | **Member names** `MemberName(1,2,3)` | ⏳ Fill in | Table in `docs/SUBMISSION_INFO.md` |
| 12 | **Submit zip `SV20_SA_II-MGM-ISP_MT.zip`** with Git link, Hosting link, video, member names | ⏳ Almost | Run `python scripts/make_submission.py` → creates `submission/SV20_SA_II-MGM-ISP_MT.zip` (after you fill info + deploy + video) |

Legend: ✅ done · ⏳ still needs your action (needs your accounts/voice) · ⚠️ optional

---

## 2. What is already in the repo (added for the midterm)

```
docs/
  REQUIREMENTS_CHECKLIST.md      <- this file
  SYSTEM_FLOW.md                 <- explains the main 3 diagrams (login, customer, deployment)
  MODULE_FLOWS.md                <- one system flow per sidebar module (14 flows) with API/collection mapping
  SUBMISSION_INFO.md             <- fill in member names, hosting link, video link
  VIDEO_DEMO_SCRIPT.md           <- 1–2 minute demo video script (Khmer)
  diagrams/
    generate_diagrams.py         <- regenerates .drawio + .svg + .png (17 pages)
    MGM_ISP_Diagrams.drawio      <- open at https://app.diagrams.net (17 pages, editable)
    system-flow.png / .svg       <- Login & main functions flow
    add-customer-flow.png / .svg <- Detailed Customers module example
    deployment-flow.png / .svg   <- Git → Hosting → Go Live architecture
    modules/                     <- 14 module flows PNG + SVG:
      module-dashboard, module-packages, module-subscriptions, module-installations,
      module-network, module-routers, module-monitoring, module-support,
      module-payments, module-invoices, module-staff, module-security,
      module-promotions, module-reports
scripts/
  make_submission.py             <- builds submission/SV20_SA_II-MGM-ISP_MT.zip
render.yaml                      <- Render.com deployment blueprint (backend service)
```

## 3. Steps left for you (we cannot do these without your accounts)

1. **Deploy the backend** (Render.com recommended; free):
   - Create a free MongoDB Atlas cluster (M0), database user, allow access from `0.0.0.0/0`, copy connection string.
   - In Render: **New → Blueprint** → select this GitHub repo (`render.yaml` is detected) → set `MONGODB_URI` = your Atlas connection string → Deploy.
   - App URL will look like `https://mgm-isp.onrender.com`; check `/api/health` returns `database: connected`.
   - First visit: open `/setup-admin.html` to create the admin account on the cloud database.
2. **Record a 1–2 minute demo video** following `docs/VIDEO_DEMO_SCRIPT.md` (OBS / PowerPoint / Xbox Game Bar), upload to YouTube, copy the link.
3. **Fill `docs/SUBMISSION_INFO.md`** with member names, hosting link, and YouTube link.
4. **Build the zip**: `python scripts/make_submission.py` → submit `submission/SV20_SA_II-MGM-ISP_MT.zip`.
5. Commit + push the updated docs: `git add . && git commit -m "Add midterm docs and submission info" && git push origin main && git push github main`.

> Do **not** write your admin password or Atlas connection string into `SUBMISSION_INFO.md`, README or the zip. The teacher can create an account or you can send demo credentials separately when submitting.
