# Inventory & Asset Management System

A full-stack **MERN** application (MongoDB, Express, React, Node.js) to manage products, vendors, purchases, stock movements, issued assets and returns, with a dashboard, reports and exports.

> **There is no login.** The app opens directly on the Dashboard so it is easy to demonstrate in interviews.

> **Important - role simulation limitation.** The three roles (Admin, Store Manager, Staff) are a **frontend demonstration only**. The role is chosen in the top bar, saved in `localStorage`, and only hides or shows screens and buttons. It does **not** secure the backend: anyone who knows the API URL can call it directly. Real security needs authentication and server-side authorization, which were intentionally left out. See [Role simulation](#15-role-simulation-explained).

---

## 1. Features

- **Dashboard** - 6 KPI cards, 3 charts (monthly stock movement, category distribution, top 5 issued products), recent transactions, low / out-of-stock alerts, recent purchases, quick actions. All numbers come from MongoDB.
- **Products** - add, edit, delete, view details, search, filter by category and stock status, sort by name / price / quantity, pagination, duplicate-SKU protection.
- **Categories** - CRUD, product count per category, a category that still has products can only be deleted after moving those products to another category.
- **Vendors** - CRUD, details view with associated purchases, vendors with purchases cannot be deleted.
- **Purchases** - multi-product purchase, automatic totals, auto-generated purchase number, stock increases automatically, filter by vendor and date.
- **Stock In** - add stock to an existing product with history.
- **Stock Out / Issue** - issue items to employees / departments, unique Issue ID, cannot issue more than available, pending / returned tracking, overdue marker. A second tab records plain stock-out (damaged, lost, consumed).
- **Returns** - return against an issue, cannot return more than outstanding, only **Good** items go back into usable stock.
- **Inventory History** - every stock change is logged (previous stock, new stock, reference), with search and filters.
- **Notifications** - low stock, out of stock, new purchase, issue, return. No duplicate unread low-stock alerts. Mark one or all as read. Unread count in the navbar.
- **Reports** - 7 reports with filters, summary cards, tables, **Excel** and **PDF** export.
- **Users** - employee records (not login accounts).
- **Settings** - company details, currency, low-stock threshold, display preferences (saved in MongoDB).
- Collapsible sidebar, responsive layout (works on phones), toasts, loading skeletons, empty states, delete confirmations.

## 2. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), JavaScript, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React, React Hot Toast |
| Backend | Node.js, Express, Mongoose, dotenv, cors |
| Database | MongoDB (local or Atlas) |
| Export | `xlsx` (Excel), `jspdf` + `jspdf-autotable` (PDF) |

## 3. Folder structure

```
inventory-management-system/
├── backend/
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # business logic for each module
│   ├── middleware/               # error handler, ObjectId validation
│   ├── models/                   # 10 Mongoose schemas
│   ├── routes/                   # Express routers
│   ├── seed/seed.js              # demo data (npm run seed)
│   ├── utils/                    # stock engine, helpers, ApiError
│   ├── app.js                    # Express app (routes, CORS, errors)
│   ├── server.js                 # connects to MongoDB and starts the app
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/           # Sidebar, Navbar, Modal, DataTable, ...
│       ├── context/              # Role, Settings, Notification contexts
│       ├── hooks/                # useFetch, useDebounce, useProductOptions
│       ├── layouts/MainLayout.jsx
│       ├── pages/                # one file per screen
│       ├── services/api.js       # Axios instance
│       ├── utils/                # permissions, formatting, export
│       ├── App.jsx
│       └── main.jsx
├── README.md
├── INTERVIEW_GUIDE.md
└── .gitignore
```

## 4. Prerequisites

- **Node.js 18 or newer** (`node -v`)
- **npm** (comes with Node)
- **MongoDB** - either installed locally or a free MongoDB Atlas cluster

## 5. MongoDB local setup

1. Install **MongoDB Community Server** from <https://www.mongodb.com/try/download/community>.
2. Start it:
   - Windows: it runs as a service after install (check *Services* for "MongoDB Server").
   - macOS (Homebrew): `brew services start mongodb-community`
   - Linux: `sudo systemctl start mongod`
3. Your connection string is `mongodb://127.0.0.1:27017/inventory_management`. The database is created automatically.

## 6. MongoDB Atlas setup (cloud)

1. Create a free account at <https://www.mongodb.com/cloud/atlas>.
2. Create a free **M0** cluster.
3. **Database Access** -> add a database user (username + password).
4. **Network Access** -> add IP address `0.0.0.0/0` (allow from anywhere) for learning / deployment.
5. **Connect** -> *Drivers* -> copy the connection string and put your database name in it:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/inventory_management?retryWrites=true&w=majority`
6. If your password has special characters (`@`, `#`, `/`), URL-encode them.

## 7. Backend installation

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env` if needed (see [Environment variables](#9-environment-variables)).

## 8. Frontend installation

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

## 9. Environment variables

**backend/.env**

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | Port of the API | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/inventory_management` |
| `CLIENT_URL` | Frontend URL allowed by CORS (comma separated for several) | `http://localhost:5173` |

**frontend/.env**

| Variable | Meaning | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the API (must end with `/api`) | `http://localhost:5000/api` |

Both sides fall back to these local defaults if no `.env` file exists.

## 10. Seed the database (demo data)

Make sure MongoDB is running, then:

```bash
cd backend
npm run seed
```

It inserts: 8 categories, 10 vendors, 32 products, 19 purchases, ~20 issue records, ~14 returns, about 100 stock history records, 10 employees and sample notifications, all in INR.

**Safe to re-run:** it clears the inventory collections first, then inserts fresh data, so no duplicates. (Your Settings document is kept.)

**Consistency:** the seed *simulates* six months of activity in date order. Every purchase, issue, return and write-off updates a running stock counter and writes a history record, so each product's quantity always equals what its history says. Damaged / Needs-Repair returns are logged but do not add stock.

## 11. Run the project

Open **two terminals**.

```bash
# Terminal 1 - backend
cd backend
npm run dev        # auto-restart with nodemon   (or: npm start)

# Terminal 2 - frontend
cd frontend
npm run dev
```

- Frontend: <http://localhost:5173> (opens directly on the Dashboard)
- API health check: <http://localhost:5000/api/health>

Production build of the frontend: `cd frontend && npm run build` (output in `frontend/dist`).

## 12. API endpoints

All responses look like `{ "success": true, "message": "...", "data": ... }` (lists also include `pagination`). Errors look like `{ "success": false, "message": "..." }`.

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Products | `GET /api/products` (search, category, vendor, stockStatus, sortBy, order, page, limit) · `POST` · `GET /:id` · `PUT /:id` · `DELETE /:id` |
| Categories | `GET /api/categories` · `POST` · `PUT /:id` · `DELETE /:id?reassignTo=<categoryId>` |
| Vendors | `GET /api/vendors` · `POST` · `GET /:id` (with purchases) · `PUT /:id` · `DELETE /:id` |
| Purchases | `GET /api/purchases` (vendor, from, to, search, page) · `POST` · `GET /:id` |
| Stock | `POST /api/stock/in` · `POST /api/stock/out` |
| Issues | `GET /api/issues` (status=Pending/Returned, search, page) · `POST` |
| Returns | `GET /api/returns` · `POST` |
| History | `GET /api/stock-history` (search, type, product, from, to, page) |
| Dashboard | `GET /api/dashboard/stats` · `/charts` · `/recent-transactions` · `/alerts` |
| Notifications | `GET /api/notifications` · `PUT /api/notifications/:id/read` · `PUT /api/notifications/read-all` |
| Reports | `GET /api/reports/stock` · `/purchases` · `/stock-in` · `/issues` · `/returns` · `/vendors` · `/low-stock` |
| Employees | `GET /api/employees` · `POST` · `PUT /:id` · `DELETE /:id` |
| Settings | `GET /api/settings` · `PUT /api/settings` |

Example - create a purchase:

```http
POST /api/purchases
{
  "vendor": "<vendorId>",
  "purchaseDate": "2026-12-01",
  "paymentStatus": "Paid",
  "items": [ { "product": "<productId>", "quantity": 5, "unitPrice": 48000 } ]
}
```

## 13. Database collections

| Collection | Purpose | Key references |
|---|---|---|
| `products` | Items and current quantity | `category`, `vendor` |
| `categories` | Product groups | - |
| `vendors` | Suppliers | - |
| `purchases` | Purchase header + embedded `items[]` | `vendor`, `items.product` |
| `issueitems` | Items issued to people / departments | `product` |
| `returns` | Items coming back | `product`, `issue` |
| `stockhistories` | Audit trail of every stock change | `product` |
| `notifications` | Alerts shown in the app | `product` (optional) |
| `employees` | Employee records (no passwords) | - |
| `settings` | One document of app settings | - |

## 14. How stock stays correct

All stock changes go through one function, `backend/utils/stock.js -> changeStock()`:

1. It changes the quantity with an **atomic** MongoDB update (`$inc`). For removals the filter also requires enough stock, so stock can never go negative, even with two requests at the same time.
2. It writes a `StockHistory` record (previous stock, new stock, reference).
3. Multi-step operations (purchase, issue, return) keep a list of what was applied and **roll back** if a later step fails.
4. Notifications are refreshed afterwards (one unread low-stock alert per product, auto-cleared when stock recovers).

MongoDB transactions need a replica set, which a plain local MongoDB does not have, so this project uses the atomic-update + rollback approach instead. It works on every setup, including Atlas free tier. (On a replica set you could wrap the steps in `session.withTransaction()` for full atomicity.)

## 15. Role simulation explained

- The navbar has a role selector: **Admin**, **Store Manager**, **Staff** (default Admin).
- The choice lives in React Context (`context/RoleContext.jsx`) and is saved in `localStorage`, so it survives a refresh.
- `utils/permissions.js` lists, for each module, which roles can *view* and which can *manage* (create / edit / delete).
- The sidebar hides pages the role cannot open, buttons are hidden for read-only roles, and opening a forbidden URL shows a "No access for this role" message.

| Module | Admin | Store Manager | Staff |
|---|---|---|---|
| Dashboard, Notifications | view | view | view |
| Products | manage | manage | view |
| Categories, Vendors, Purchases, Stock In, Returns | manage | manage | hidden |
| Stock Out / Issue | manage | manage | view issued assets |
| Inventory History | view | view | view |
| Reports | yes | yes | hidden |
| Users | manage | hidden | hidden |
| Settings | edit | view | view |

> **Again: this is UI-level only.** The Express API has no authentication or authorization middleware. Do not use this setup to protect real data.

## 16. Deployment

### Database - MongoDB Atlas
Follow [section 6](#6-mongodb-atlas-setup-cloud). Keep the connection string for the backend.

### Backend - Render
1. Push the project to GitHub.
2. Render -> **New +** -> **Web Service** -> choose your repo.
3. **Root Directory:** `backend` - **Build Command:** `npm install` - **Start Command:** `npm start`
4. Environment variables: `MONGO_URI` (Atlas string), `CLIENT_URL` (your frontend URL, e.g. `https://your-app.vercel.app`), `PORT` is provided by Render.
5. Deploy and open `https://<your-service>.onrender.com/api/health`.
6. Seed the cloud database once from your computer: put the Atlas string in `backend/.env` and run `npm run seed`.
7. The free Render plan sleeps when idle, so the first request can take ~30-60 seconds.

### Frontend - Vercel
1. **Add New Project** -> import the repo -> **Root Directory:** `frontend`.
2. Framework: Vite (auto-detected). Build: `npm run build`, output: `dist`.
3. Environment variable: `VITE_API_URL = https://<your-service>.onrender.com/api`
4. Deploy. `vercel.json` already contains the rewrite needed for React Router.

### Frontend - Netlify (alternative)
Base directory `frontend`, build command `npm run build`, publish directory `frontend/dist`, same `VITE_API_URL`. `public/_redirects` already handles React Router.

> After the frontend is live, set `CLIENT_URL` on Render to the exact frontend URL (no trailing slash) and redeploy, otherwise the browser blocks requests (CORS).
>
> Remember: the role selector is a demonstration feature and **does not secure the backend APIs**.

## 17. Common errors and solutions

| Problem | Solution |
|---|---|
| `MongoDB connection failed` / `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. Start the service (section 5) or check `MONGO_URI`. |
| Atlas: `bad auth` or `ENOTFOUND` | Wrong username / password, special characters not URL-encoded, or your IP is not allowed in *Network Access*. |
| Frontend shows "Cannot reach the server" | Backend is not running, or `VITE_API_URL` is wrong. Open `/api/health` in the browser to test. Restart `npm run dev` after editing `.env` (Vite reads it only at start). |
| Browser console: *blocked by CORS policy* | `CLIENT_URL` in `backend/.env` must exactly match the frontend address (`http://localhost:5173`, no trailing slash). Restart the backend. |
| Dashboard is empty / zeros | Database has no data yet - run `npm run seed`. |
| `Port 5000 already in use` | Change `PORT` in `backend/.env` (and `VITE_API_URL` in the frontend). On macOS, AirPlay can use port 5000 - use 5001. |
| `SKU already exists` | SKUs are unique (and stored in capitals). Choose a different code. |
| Refresh on a deployed page gives 404 | The SPA rewrite is missing - keep `vercel.json` / `public/_redirects`. |
| `npm install` errors | Use Node 18+, delete `node_modules` and `package-lock.json`, run `npm install` again. |
| Seed fails with "Consistency check failed" | Run `npm run seed` again; if it persists, check no other process is writing to the same database. |

## 18. Known limitations

- No authentication / server-side authorization (by design). Roles are UI-only.
- Stock operations use atomic updates plus rollback instead of MongoDB transactions. A server crash in the middle of a multi-product purchase could in rare cases leave partial changes.
- Purchases and issues cannot be edited or cancelled after creation (create a Stock Out / return to correct mistakes) - this keeps the audit history trustworthy.
- Notifications refresh every 30 seconds (polling), not live push.
