# MGM ISP Management System

Full-stack ISP management application with a MongoDB database, Node.js/Express API, and browser frontend.

## Requirements

- Node.js 20.19+
- MongoDB 6+ (local MongoDB service or MongoDB Atlas)

## Run with local MongoDB

The backend connects by default to `mongodb://127.0.0.1:27017` and uses the `mgm_isp` database. On Windows, check that the MongoDB service is running:

```powershell
Get-Service MongoDB
```

If it is stopped, open PowerShell as Administrator and run:

```powershell
Start-Service MongoDB
```

Open a terminal in the project folder and start the backend from its `backend` directory:

```powershell
cd backend
npm install
npm start
```

The backend preserves existing MongoDB records and does not insert sample records. Empty collections stay empty until records are entered through the application.

Check the API and database connection at http://localhost:3000/api/health. A successful response includes `"database":"connected"`.

Open http://localhost:3000. The backend serves the frontend files from `backend/public`, so only one local server is needed. If the database has no user accounts, choose **Create the first administrator** on the login page.

## MongoDB Atlas

Set the connection string and database name in the same terminal before starting the backend:

```powershell
cd "C:\Users\sreyheng\Downloads\Telegram Desktop\MGM_ISP_FullStack\mgm-isp-fullstack\backend"
$env:MONGODB_URI = "mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority"
$env:MONGODB_DB = "mgm_isp"
npm start
```

Replace the placeholders locally; do not commit credentials. If the password contains reserved URI characters, URL-encode it.

## Deploy the full app to Vercel

Create or select a Vercel project connected to this repository and set its **Root Directory** to `backend`. The backend serves the frontend files from `backend/public`, so the same deployment URL serves both the app and its `/api` endpoints. Add these Environment Variables in the Vercel project settings for each deployment environment:

- `MONGODB_URI`: your MongoDB Atlas connection string
- `MONGODB_DB`: `mgm_isp`

In MongoDB Atlas, allow network access from Vercel (or use an appropriately restricted network setup). Redeploy after saving the variables. Open the deployment URL to use the app; `/api/health` checks the database connection. If deployment protection is enabled, allow public access for customers who aren't signed in to Vercel.

## Accounts

Existing accounts in MongoDB are preserved. On an empty database, create the first administrator from the login page; then add user accounts under **Security & Access** (only two roles exist: **Admin** and **Customer**). Existing plain-text passwords are securely hashed after the account next signs in.

## Roles & permissions

Permissions are enforced in both the interface and the API. A successful login issues an eight-hour session token; management API requests require that token.

| Role | Features and actions |
| --- | --- |
| Admin | Full access to all modules — create, read, update and delete on every resource (customers, packages, subscriptions, installations, networks, routers, monitoring, complaints, payments, invoices, staff records, promotions, reports, users), plus Security & Access (create/edit/delete user accounts, reset password, set status Active/Inactive). When the Admin adds a Customer with a login username and password (12–128 characters), the linked Customer account is created automatically. |
| Customer | Customer portal (`customer.html`) only: view own dashboard, own profile (can edit), own subscriptions, payments and invoices; create and view own support requests (complaints). No access to admin pages. |

> Note: `database/schema.sql` (old MySQL schema, not used by the MongoDB app) lists Accountant / Technician / Staff roles. The running Node.js app only supports **Admin** and **Customer** (`POST /api/users` rejects any other role). "Staff Records" is only a data module — it does not create login accounts.

## API

Locally, the frontend calls `http://localhost:3000/api`; on Vercel, it calls `/api` on the same origin. Login, health checks, and first-administrator setup are public; other API routes require the bearer token returned by `POST /api/login`. `POST /api/logout` invalidates the session. Dashboard financial summaries are only returned to roles with payment or invoice read access. The MongoDB database is `mgm_isp`, with collections named after the endpoint resources.

## Existing MySQL data

`database/schema.sql` is the old MySQL schema and is not used by this MongoDB version. Existing records in MySQL are not automatically copied to MongoDB; import them into MongoDB before using them in the application.
"# mgm-isp" 
"# mgm-isp" 

## What Was Done (Git, GitHub, GitLab, Database, Accounts)

### 1. Local Git repository
- បង្កើត `.gitignore` (មិនដាក់ `node_modules/`, `.env`, logs, `build/`, `dist/`, IDE files ក្នុង Git)
- `git init` និងប្តូរឈ្មោះ branch ទៅ `main`
- កំណត់ author សម្រាប់ repo នេះ៖ `Eung Savna <eungsavna123@gmail.com>`
- Commit ដំបូង `4b30e1e` — **Initial version of MGM ISP management system v1.0.0** (19 files, 3,431 insertions)
- បាន push `main` ទៅទាំង GitLab និង GitHub

### 2. Two remotes (GitLab + GitHub)

| Remote | Platform | URL | Push command |
| --- | --- | --- | --- |
| `origin` | GitLab | https://gitlab.com/n-group140653/n-project.git | `git push origin main` |
| `github` | GitHub | https://github.com/Savna/midterm_project.git | `git push github main` |

ទាំងពីរ remote មាន `main` ដូចគ្នា (commit `4b30e1e`)។ ពេល main មានការកែប្រែថ្មី ត្រូវ push ទៅទាំងពីរ platform៖

```powershell
git push origin main
git push github main
```

### 3. Application running + database
- Backend ដំណើរការនៅ http://localhost:3000 (Node.js/Express)
- MongoDB local `mongodb://127.0.0.1:27017`, database `mgm_isp`
- ពិនិត្យទំនាក់ទំនង៖ http://localhost:3000/api/health → `"database":"connected"`
- MongoDB service ត្រូវដំណើរការ (`Get-Service MongoDB`)

### 4. Accounts and first data
- បង្កើត administrator ដំបូងតាម login page → **Create the first administrator** (username `admin`, role `Admin`) — ពាក្យសម្ងាត់រក្សាទុកជា scrypt hash ក្នុង MongoDB មិនមែន plaintext
- បង្កើត customer ដំបូង `CUS-0001` — **Sok Dara** (Individual, Active, Phnom Penh) ជាមួយ customer portal account (`sokdara`, role `Customer`, linked to customer #1)
- Admin អាចបន្ថែម customer ថ្មីតាម **Customers → + Add Customer** ដោយត្រូវបំពេញ Login Username (3–64 chars) និង Login Password (12–128 chars) សម្រាប់ customer portal

### 5. Navicat (viewing MongoDB)
- បង្កើត connection ប្រភេទ **MongoDB** ធម្មតា (មិនមែន **MongoDB Atlas**)
- Host `localhost`, Port `27017`, Authentication `None`, SSL off, SRV record off
- បើជ្រើស MongoDB Atlas នឹងឃើញ error "There are problems initializing connection settings"

## Team Collaboration — ក្រុមការងារពីរអាចចូល គ្រប់គ្រង និងបន្តការងារ

Project នេះអាចឲ្យ **ក្រុមការងារពីរ (Team A / Team B)** ចូលមើល គ្រប់គ្រង បន្តអភិវឌ្ឍន៍ និង fix code បានក្នុងពេលតែមួយ ដោយប្រើ GitLab និង GitHub។

### How to give access
- **GitLab:** Project → **Manage → Members → Invite members** (role `Developer` ឬ `Maintainer`) — https://gitlab.com/n-group140653/n-project
- **GitHub:** Repository → **Settings → Collaborators → Add people** — https://github.com/Savna/midterm_project

### Workflow for two teams (Team A / Team B)
1. **Clone** (លើកដំបូង)៖
   ```powershell
   git clone https://gitlab.com/n-group140653/n-project.git
   # ឬ
   git clone https://github.com/Savna/midterm_project.git
   ```
2. **Pull កូដថ្មីៗ** មុនចាប់ផ្តើមការងារ៖
   ```powershell
   git pull origin main
   ```
3. **បង្កើត branch ផ្ទាល់ខ្លួន** (កុំកែកូដលើ main ដោយផ្ទាល់)៖
   ```powershell
   git switch -c feature/team-a-change
   ```
4. **កែ / បន្ថែម code** រួច stage និង commit៖
   ```powershell
   git add .
   git commit -m "Describe your change"
   ```
5. **Push branch** ទៅ remote៖
   ```powershell
   git push -u origin feature/team-a-change
   ```
6. **បង្កើត Merge Request (GitLab) ឬ Pull Request (GitHub)** ពី branch ទៅ `main` → ក្រុមផ្សេង review → Merge
7. **ក្រោយ merge** update main ក្នុងម៉ាស៊ីនខ្លួន៖
   ```powershell
   git switch main
   git pull origin main
   ```

### Rules for both teams
- Pull មុនពេលចាប់ផ្តើម និង pull មុនពេល push
- ការកែប្រែធំៗ ត្រូវធ្វើតាម branch + Merge/Pull Request ដើម្បីឲ្យក្រុមផ្សេង review
- បើមាន conflict៖ បើក file ជ្រើសរើស code ត្រឹមត្រូវ → `git add .` → `git commit -m "Resolve conflict"` → `git push`
- បើ commit ណាមួយមានបញ្ហា៖
  ```powershell
  git log --oneline
  git revert <commit-id>
  git push
  ```
- Sync ទៅទាំងពីរ remote ពេល main ផ្លាស់ប្តូរ៖
  ```powershell
  git push origin main
  git push github main
  ```

### Run the project after pulling
```powershell
cd backend
npm install
npm start
```
Open http://localhost:3000 — health check at http://localhost:3000/api/health

---

## SA_II Midterm Deliverables — System Flow, Hosting & Submission

ឯកសារសម្រាប់តម្រូវការមីដថឺម (តាមវីដេអូ `SA_II-Midterm-Part2.wmv` និង `SA_II-SystemFlow.wmv`)៖

| តម្រូវការ | ស្ថានភាព | ឯកសារ |
| ---------- | -------- | ------ |
| System Flow Diagram (flowchart symbols + Login flow + module flow) | ✅ បង្កើតរួច ១៧ page | `docs/diagrams/MGM_ISP_Diagrams.drawio` (កែបានក្នុង app.diagrams.net), `docs/diagrams/*.png`, `docs/diagrams/modules/*.png` |
| System Flow ម៉ូឌុលនីមួយៗ (14 ម៉ូឌុលតាម sidebar) | ✅ បង្កើតរួច | `docs/MODULE_FLOWS.md`, `docs/diagrams/modules/` |
| Deployment / Project Architecture (GitHub/GitLab → Hosting → Go Live → DB) | ✅ Diagram រួច / ⏳ Hosting ត្រូវ deploy | `docs/diagrams/deployment-flow.png`, `render.yaml` |
| ពន្យល់ diagram | ✅ | `docs/SYSTEM_FLOW.md` |
| ត្រួតពិនិត្យតម្រូវការទាំងអស់ | ✅ | `docs/REQUIREMENTS_CHECKLIST.md` |
| ព័ត៌មានដាក់ស្នើ (Git link, Hosting link, YouTube, Members) | ⏳ បំពេញឈ្មោះ/links | `docs/SUBMISSION_INFO.md` |
| Script ថតវីដេអូ demo 1–2 នាទី | ✅ | `docs/VIDEO_DEMO_SCRIPT.md` |
| Zip ដាក់ស្នើ `SV20_SA_II-MGM-ISP_MT.zip` | ⏳ បង្កើតដោយ | `python scripts/make_submission.py` → `submission/SV20_SA_II-MGM-ISP_MT.zip` |

### របៀបបង្កើតរូបភាព Diagram ឡើងវិញ
```powershell
python docs/diagrams/generate_diagrams.py
```
បង្កើត `MGM_ISP_Diagrams.drawio`, `*.svg` និង `*.png` (ត្រូវការ Chrome ឬ Edge សម្រាប់ PNG)។

### របៀប Deploy លើ Render (ដើម្បីបាន Hosting Link)
1. បង្កើត MongoDB Atlas cluster (free M0) → database user → allow `0.0.0.0/0` → copy connection string។
2. Render.com → **New → Blueprint** → ជ្រើស repo GitHub នេះ (`render.yaml` នឹងត្រូវបានរកឃើញ)។
3. ដាក់ env var `MONGODB_URI` = Atlas connection string (មិនត្រូវដាក់ក្នុង git ទេ)។
4. បន្ទាប់ពី deploy រួច ពិនិត្យ `https://<your-app>.onrender.com/api/health` ត្រូវបង្ហាញ `"database":"connected"` ហើយបើក `/setup-admin.html` ដើម្បីបង្កើត admin លើ cloud DB។
5. យក link ដាក់ក្នុង `docs/SUBMISSION_INFO.md` ជួរ Hosting / Live URL។

### របៀបបង្កើត Zip ដាក់ស្នើ
1. បំពេញ `docs/SUBMISSION_INFO.md` (ឈ្មោះសមាជិក, Hosting link, YouTube link) — **កុំដាក់ password ឬ connection string**។
2. Run៖
```powershell
python scripts/make_submission.py
```
លទ្ធផល៖ `submission/SV20_SA_II-MGM-ISP_MT.zip` (រាប់បញ្ចូល source code ទាំងអស់ លើកលែង `.git`, `node_modules`, `.env`, logs)។
3. Push docs ទៅទាំងពីរ remote៖
```powershell
git add . && git commit -m "Add SA_II midterm system flow diagrams, docs and submission script"
git push origin main && git push github main
```
