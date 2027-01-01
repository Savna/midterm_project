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

Existing accounts in MongoDB are preserved. On an empty database, create the first administrator from the login page; then add staff accounts under **Security & Access**. Existing plain-text passwords are securely hashed after the account next signs in.

## Staff permissions

Permissions are enforced in both the interface and the API. A successful login issues an eight-hour session token; management API requests require that token.

| Role | Features and actions |
| --- | --- |
| Administrator | Full access to all modules and create, read, update, and delete actions |
| Accountant | View dashboard, customers, packages, subscriptions, payments, invoices, promotions, and reports. Add/edit customers, payments, and invoices; cannot delete records |
| Technician | View dashboard, customers, subscriptions, networks, and monitoring. Add customers and add/edit installations and support cases; cannot edit/delete customer records or access finance features |
| Other staff roles | View dashboard and customers; add customers but cannot edit or delete records |

## API

Locally, the frontend calls `http://localhost:3000/api`; on Vercel, it calls `/api` on the same origin. Login, health checks, and first-administrator setup are public; other API routes require the bearer token returned by `POST /api/login`. `POST /api/logout` invalidates the session. Dashboard financial summaries are only returned to roles with payment or invoice read access. The MongoDB database is `mgm_isp`, with collections named after the endpoint resources.

## Existing MySQL data

`database/schema.sql` is the old MySQL schema and is not used by this MongoDB version. Existing records in MySQL are not automatically copied to MongoDB; import them into MongoDB before using them in the application.
"# mgm-isp" 
"# mgm-isp" 
