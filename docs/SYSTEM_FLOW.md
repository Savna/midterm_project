# MGM ISP — System Flow Diagrams

ឯកសារនេះពន្យល់អំពី Diagram ទាំង ៣ ដែលបង្កើតតាមទម្រង់ដែលគ្រូបង្រៀនក្នុងវីដេអូ `SA_II-Midterm-Part2.wmv` និង `SA_II-SystemFlow.wmv`។

- File កែបាន (editable): [`MGM_ISP_Diagrams.drawio`](diagrams/MGM_ISP_Diagrams.drawio) — បើកនៅ https://app.diagrams.net (File → Open from → Device) មាន **17 page**: page 1–3 ជា System Flow, Customers, Deployment ហើយ page 4–17 ជា System Flow ម៉ូឌុលនីមួយៗ (មើល [MODULE_FLOWS.md](MODULE_FLOWS.md))។
- File រូបភាព: `docs/diagrams/*.png` (3 សំខាន់) និង `docs/diagrams/modules/*.png` (14 ម៉ូឌុល)
- បង្កើតឡើងវិញ: `python docs/diagrams/generate_diagrams.py` (ត្រូវការ Python + Chrome/Edge សម្រាប់ export PNG)

## Module Flows (14 ម៉ូឌុល)

System Flow ដាច់ដោយឡែកសម្រាប់រាល់ menu ក្នុង sidebar — សូមមើល [MODULE_FLOWS.md](MODULE_FLOWS.md) (មានតារាង API, collection និងរូបភាពនីមួយៗ)។

---

## Page 1 — System Flow (Login & Main Functions)

![System Flow](diagrams/system-flow.png)

លំហូរតាមឧទាហរណ៍របស់គ្រូ (Login → Show All Functions):

1. **Start** — User (Admin / Staff / Customer) បើក MGM ISP System
2. **Login** → បញ្ចូល Username & Password
3. **Valid User?** (Decision)
   - **No** → Display Error Message → Alert Message → End
   - **Yes** → Show All Functions (Dashboard)
4. បង្ហាញ **Function Modules** 11 ម៉ូឌុលរបស់ MGM ISP
5. ឧទាហរណ៍ **Manage Customers** → បញ្ចូល Customer Data & Login Account → **Data Valid?**
   - **No** → Display Error Message → End
   - **Yes** → Save Record to Database → Display Success Message → End
6. **MongoDB (NoSQL)** — database `mgm_isp` (customers, users, packages, ...)

Legend នៃនិមិត្តសញ្ញា flowchart ស្ថិតនៅខាងស្តាំដៃនៃ diagram៖

| Symbol | ឈ្មោះ | អត្ថន័យ |
| ------ | ----- | -------- |
| Rounded oval | Terminator | Start / End |
| Rectangle | Process | សកម្មភាព / ដំណើរការ |
| Diamond | Decision | សំណួរ Yes / No |
| Parallelogram | Input / Output | បញ្ចូល / បង្ហាញទិន្នន័យ |
| Cylinder | Database | ទិន្នន័យរក្សាទុក (MongoDB) |
| Double-side rectangle | Predefined Process | Module / function |
| Arrow | Flow Line | ទិសដៅនៃលំហូរ |

## Page 2 — Add Customer Flow (detailed module example)

![Add Customer Flow](diagrams/add-customer-flow.png)

តាមឧទាហរណ៍ "Add Enrolment" របស់គ្រូ ប៉ុន្តែប្រើ module ពិតរបស់យើង (Add Customer):

1. Admin/Staff → Dashboard → Customers → Click **+ Add Customer**
2. បញ្ចូលព័ត៌មាន Customer (Name, Phone, Email, Address, Type, Status) + Login (Username, Password)
3. **Valid Input & Password ≥ 12?** → No: Display Validation Error → Alert Message → End
4. **Username already exists?** → Yes: Display "Username Already Used" → End
5. No → Generate Customer Code (`CUS-0001...`) → Insert into `customers` collection
6. Create Login Account (password → scrypt hash) → Insert into `users` collection (role = Customer)
7. Display "Customer Added" → End

## Page 3 — Deployment & Project Architecture

![Deployment Flow](diagrams/deployment-flow.png)

តាម diagram ដែលគ្រូគូសក្នុង Part 2៖

- **Members (Team A / Team B)** → **Frontend (Web UI — HTML/JS)** → **Project Completed**
- **Project Completed** → **Push To Git Server** → **Source Code Project (GitHub / GitLab)**
- **Source Code Project** → **Render / Vercel / AWS (Hosting / Deployment)** → **Go Live to Production (Hosting Link)**
- **SQL / NoSQL Database (MongoDB Atlas)** ↔ Hosting (Read / Write)
- **Go Live** → **Updating** → Modules របស់ MGM ISP
- រាល់ Module ប្រើ **1- UI → 2- Call Service API → 3- System Flow**
- **Submit Formatting**: `SV20_SA_II-MGM-ISP_MT.zip` (Git Link, Hosting Link, Record as VD, MemberName(1,2,3))

### Project mapping

| Architecture node | In MGM ISP |
| ----------------- | ---------- |
| Frontend | `backend/public/` (index.html, login.html, app.js, customer.html, style.css) |
| Call Service API | Express REST API in `backend/server.js` (`/api/login`, `/api/customers`, `/api/packages`, ...) |
| Database | MongoDB — local `mongodb://127.0.0.1:27017` / cloud MongoDB Atlas through `MONGODB_URI` |
| Git | GitLab `origin`: https://gitlab.com/n-group140653/n-project · GitHub `github`: https://github.com/Savna/midterm_project |
| Hosting | `render.yaml` (Render.com blueprint, rootDir `backend`, `npm install` + `npm start`) |
