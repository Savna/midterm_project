# MGM ISP — Module System Flows (តាម Sidebar ម៉ូឌុលនីមួយៗ)

បង្កើតតាម menu ពិតរបស់ MGM ISP (`backend/public/index.html`) និង fields/API ពិតក្នុង `backend/public/app.js`, `backend/server.js`, `backend/db.js`។

- Editable ទាំងអស់នៅក្នុង file តែមួយ៖ [`MGM_ISP_Diagrams.drawio`](diagrams/MGM_ISP_Diagrams.drawio) (page 4–17, បើកនៅ https://app.diagrams.net)
- រូបភាព PNG/SVG៖ `docs/diagrams/modules/*.png` / `*.svg`
- បង្កើតឡើងវិញ៖ `python docs/diagrams/generate_diagrams.py`

## តារាងសង្ខេប

| # | Sidebar menu | Page ក្នុង drawio | API | Collection | រូបភាព |
| - | ------------ | ----------------- | --- | ---------- | ------ |
| 4 | Dashboard | 4. Dashboard | `GET /api/dashboard` | aggregate: customers, subscriptions, payments, networks, complaints, invoices | [module-dashboard.png](diagrams/modules/module-dashboard.png) |
| 5 | Internet Packages | 5. Internet Packages | `GET/POST/PUT/DELETE /api/packages` | `packages` | [module-packages.png](diagrams/modules/module-packages.png) |
| 6 | Subscriptions | 6. Subscriptions | `/api/subscriptions` | `subscriptions` | [module-subscriptions.png](diagrams/modules/module-subscriptions.png) |
| 7 | Installations | 7. Installations | `/api/installations` | `installations` | [module-installations.png](diagrams/modules/module-installations.png) |
| 8 | Network | 8. Network | `/api/networks` | `networks` | [module-network.png](diagrams/modules/module-network.png) |
| 9 | Routers | 9. Routers | `/api/routers` | `routers` | [module-routers.png](diagrams/modules/module-routers.png) |
| 10 | Service Monitoring | 10. Service Monitoring | `/api/monitoring` | `monitoring` | [module-monitoring.png](diagrams/modules/module-monitoring.png) |
| 11 | Call Center & Support | 11. Call Center & Support | `/api/complaints` | `complaints` | [module-support.png](diagrams/modules/module-support.png) |
| 12 | Payments | 12. Payments | `/api/payments` | `payments` | [module-payments.png](diagrams/modules/module-payments.png) |
| 13 | Invoices | 13. Invoices | `/api/invoices` | `invoices` | [module-invoices.png](diagrams/modules/module-invoices.png) |
| 14 | Staff Records | 14. Staff Records | `/api/staff` | `staff` | [module-staff.png](diagrams/modules/module-staff.png) |
| 15 | Security & Access | 15. Security & Access | `/api/users` | `users` | [module-security.png](diagrams/modules/module-security.png) |
| 16 | Promotions | 16. Promotions | `/api/promotions` | `promotions` | [module-promotions.png](diagrams/modules/module-promotions.png) |
| 17 | Reports | 17. Reports | `GET /api/reports` | aggregate by status | [module-reports.png](diagrams/modules/module-reports.png) |

ម៉ូឌុល **Customers** មាន flow លម្អិតរួចហើយនៅ page 2 (`diagrams/add-customer-flow.png`) ហើយ Login flow នៅ page 1 (`diagrams/system-flow.png`)។

## រចនាសម្ព័ន្ធរួមនៃរាល់ Module Flow

រាល់ module ប្រើលំនាំដូចគ្នា (ស្របតាមបែបគ្រូក្នុងវីដេអូ `SA_II-SystemFlow.wmv`)៖

1. **Start** — Admin (ឬ Customer សម្រាប់ Dashboard និង Support)
2. បើក menu ពី sidebar → **Call API: `GET /api/...`** (ជាមួយ Bearer token)
3. **Display list** (Input/Output parallelogram) ជាមួយទិន្នន័យពី MongoDB (join ឈ្មោះ Customer / Package / Network តាម link)
4. ចុច **+ Add** → បញ្ចូលព័ត៌មាន (Input/Output)
5. **Decision: Valid Input?** → No: Display Error Message → End · Yes: បន្ត
6. **Call API: `POST /api/...`** → រក្សាទុកក្នុង **MongoDB** (Cylinder)
7. បង្ហាញ Success → Refresh list → **End**

បន្ថែមលើនេះ ម៉ូឌុលខាងក្រោមមាន decision ពិសេសតាម business logic ពិត៖

- **Service Monitoring** — Connection OK? (latency / packet loss) → No: បង្កើតបញ្ហាតាមដាននៅ Call Center & Support
- **Call Center & Support** — Case Resolved? → Yes: Resolved/Closed · No: រក្សា Open/In Progress
- **Payments** — Status = Paid? → Yes: បញ្ចូល Amount ទៅ Monthly Revenue & Paid This Month លើ Dashboard
- **Invoices** — Status = Paid? → Yes: បង្កើន Invoices Paid progress លើ Dashboard
- **Security & Access** — ពិនិត្យ role rules (Customer ត្រូវ link customer · Admin មិនមាន customer link) → hash password ដោយ scrypt → save
- **Reports** — Records found? → Yes: បង្ហាញ summary · No: បង្ហាញ "No data"
- **Dashboard** — Session valid? → No: redirect Login · Yes: aggregate តាម role (Admin ឃើញទាំងអស់ · Customer ឃើញតែរបស់ខ្លួន)

## Roles និង API (យោងពី `backend/server.js`)

- **Admin** — សិទ្ធិពេញលេញលើគ្រប់ resource (read / create / update / delete) រួមទាំង `users` (បង្កើត / កែ / លុប account, reset password, ប្តូរ status)
- **Customer** — ចូលបានតែ customer portal (`customer.html`): ឃើញ dashboard របស់ខ្លួន, profile (កែបាន), subscriptions, payments, invoices, complaints របស់ខ្លួន និងបង្កើត complaint ថ្មីបាន
- ⚠️ មិនមាន role **Staff / Accountant / Technician** ក្នុង app នេះទេ (មានតែ Admin និង Customer — `POST /api/users` ទាក់ទាញតែ ២ role នេះ)។ "Staff Records" គ្រាន់តែជា module ទិន្នន័យបុគ្គលិក មិនមែន login account ទេ។ ឈ្មោះ role ផ្សេងទៀតមានតែក្នុង `database/schema.sql` (MySQL ចាស់ មិនប្រើទៀត)។
- រាល់ API (លើកលែង `/api/login`, `/api/health`, `/api/setup/*`) ត្រូវការ `Authorization: Bearer <token>`
