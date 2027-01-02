# Demo Video Script — MGM ISP (1–2 នាទី)

គ្រូតម្រូវឱ្យមាន **Record as VD** (វីដេអូ demo) ដាក់ link ក្នុងការដាក់ស្នើ។ វីដេអូខ្លី 1–2 នាទី គ្រប់គ្រាន់។

## ឧបករណ៍ថតអេក្រង់ (ជ្រើសយកមួយ)

- **Xbox Game Bar** (មានស្រាប់ក្នុង Windows): `Win + G` → Record (បាន video MP4)
- **OBS Studio** (free): Screen Capture + Microphone
- **PowerPoint**: Insert → Screen Recording (បាន MP4)
- ឬប្រើ `ffmpeg` / Zoom record screen

> ដាក់ resolution 1920x1080 បើអាច, បើក app និង browser ត្រៀមទុកមុនថត។

## រចនាសម្ព័ន្ធវីដេអូ (សរុប ~1:45)

| ពេលវេលា | អេក្រង់បង្ហាញ | អ្វីដែលត្រូវនិយាយ (Khmer) |
| -------- | ------------- | --------------------------- |
| 0:00–0:10 | Slide ឬ browser tab ផ្ទាំងស្វាគមន៍ (Project name + ឈ្មោះសមាជិក) | "សួស្តីលោកគ្រូអ្នកគ្រូ ខ្ញុំឈ្មោះ ... ក្រុមយើងខ្ញុំសូមបង្ហាញគម្រោង MGM ISP Management System ដែលជាប្រព័ន្ធគ្រប់គ្រងអ្នកប្រើប្រាស់ Internet មាន Frontend, Backend API និង Database MongoDB។" |
| 0:10–0:30 | បើក `docs/diagrams/system-flow.png` (System Flow Diagram) | "នេះជា System Flow របស់យើង៖ អ្នកប្រើ Login បញ្ចូល Username និង Password ប្រព័ន្ធពិនិត្យ Valid User? បើខុសបង្ហាញ Error ហើយចប់ បើត្រឹមត្រូវបង្ហាញ Dashboard និងម៉ូឌុលទាំង ១១ ដូចជា Customers, Packages, Subscriptions, Payments និង Reports។" |
| 0:30–0:40 | បង្ហាញ `deployment-flow.png` ឬ tab GitHub/GitLab | "Source code ត្រូវបាន push ទៅ GitHub និង GitLab ហើយ deploy លើ Render ដោយប្រើ MongoDB Atlas ជា Database។" (បង្ហាញ link hosting ពិត) |
| 0:40–0:55 | បើក Hosting URL → `/login.html` → Login ជា Admin | "ឥឡូវនេះយើងចូលទៅក្នុងប្រព័ន្ធជាអ្នកគ្រប់គ្រង។" (កុំបង្ហាញ password ច្បាស់ ពេលវាយ) |
| 0:55–1:15 | Dashboard → Customers (បង្ហាញ CUS-0001 Sok Dara) → Add Customer ថ្មីមួយ (បំពេញ form → Save) | "នេះជា Dashboard បង្ហាញស្ថិតិ។ នៅ Customers យើងអាចបន្ថែម កែប្រែ លុប និងបង្កើតគណនី Login ឱ្យអតិថិជន។ ខ្ញុំសាកបន្ថែមអតិថិជនថ្មីម្នាក់ ... រួច Save ប្រព័ន្ធបង្កើតលេខកូដ CUS ដោយស្វ័យប្រវត្តិ។" |
| 1:15–1:30 | Packages → បង្ហាញ package ដែលមាន → បន្ថែម package ថ្មីមួយ → Subscriptions / Payments បង្ហាញយ៉ាងខ្លី | "នេះជាការគ្រប់គ្រង Package Internet ដូចជា Home 50 Mbps, Home 100 Mbps, Business 200 Mbps និង VIP 500 Mbps។ បន្ទាប់មក Subscriptions និង Payments សម្រាប់គិតប្រាក់អតិថិជន។" |
| 1:30–1:45 | បង្ហាញ MongoDB (Compass/Atlas) collection `customers` មាន record ថ្មី → បញ្ចប់ដោយស្លាយ Thanks | "ទិន្នន័យទាំងអស់ត្រូវបានរក្សាទុកក្នុង MongoDB។ អរគុណលោកគ្រូអ្នកគ្រូសម្រាប់ការទស្សនា។" |

## Checklist មុន Upload

- [ ] វីដេអូវែង 1–2 នាទី, សំឡេងច្បាស់, អេក្រង់ 1080p
- [ ] ឃើញច្បាស់៖ System Flow diagram, Hosting URL ដែលដំណើរការ, ការបន្ថែមទិន្នន័យ និង DB មានទិន្នន័យពិត
- [ ] មិនមាន password, connection string ឬ secrets ផ្សេងៗនៅក្នុងវីដេអូ
- [ ] Upload ទៅ YouTube (Unlisted ក៏បាន) → copy link → ដាក់ក្នុង `docs/SUBMISSION_INFO.md` ជួរ "Demo video"
