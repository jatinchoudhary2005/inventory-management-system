# Interview Guide - Inventory & Asset Management System

Simple explanations so you can understand and confidently explain every part of this project.

---

## 1. The 2-minute explanation (speak this)

> "My project is an **Inventory and Asset Management System** built with the **MERN stack** - MongoDB, Express, React and Node.
>
> Many offices track stock in Excel sheets, which causes mistakes: nobody knows the real quantity, items are issued and never returned, and low stock is noticed too late. My system solves this in one place.
>
> You can manage **products, categories and vendors**. When we buy items, we create a **purchase** and the stock increases automatically. We can also do **Stock In**, and **issue** items to employees or departments - that decreases stock, and it never allows issuing more than what is available. When items come back, we record a **return**; only items in *Good* condition go back into usable stock, damaged ones do not.
>
> The most important design point: **every stock change goes through one function** that updates the quantity safely and writes a record in an **inventory history** table, so there is a full audit trail. The same function triggers **notifications** like low stock and out of stock.
>
> The **dashboard** shows KPIs and charts - monthly stock in versus out, category distribution and top issued products - and all of it is calculated from MongoDB using aggregation queries. There are **reports** that can be exported to **Excel and PDF**.
>
> The frontend uses **React with Tailwind**, talks to a **REST API** built with **Express and Mongoose**. I added **role-based screens** - Admin, Store Manager and Staff - using React Context. I want to be clear that this is only a UI demonstration; I intentionally did not build login, so it doesn't secure the API. If I extended it, I'd add JWT authentication and server-side role checks.
>
> It is deployable: frontend on Vercel, backend on Render and database on MongoDB Atlas."

---

## 2. What is this project?

A web application to keep track of everything a company owns and uses: products in the store, who supplied them, what was purchased, what was issued to employees, and what came back. It always knows the *current stock* and *why* it changed.

## 3. Why did I build it?

To build a realistic, end-to-end project that shows I can design a database, build a REST API with business rules, and create a professional React UI - not just simple CRUD. Inventory is a good domain because it has real rules (stock cannot go negative, returns must match issues).

## 4. What problem does it solve?

| Problem in Excel / paper | How the system fixes it |
|---|---|
| Wrong quantities | Stock changes only through controlled operations |
| No idea who has what | Issue records with person, department, expected return date |
| Items never returned | Pending / overdue issues are visible |
| Low stock noticed late | Automatic notifications and dashboard alerts |
| No history | Inventory History logs every change |
| Manual reports | One-click Excel / PDF reports |

## 5. Why React?

- **Component based** - Sidebar, Modal, DataTable, Pagination are written once and reused on every page.
- **State and re-rendering** - when data changes the screen updates automatically.
- Huge ecosystem (React Router, Recharts) and very common in jobs.
- I used **Vite** because it starts and builds much faster than older tools.

## 6. Why Node.js and Express?

- One language (**JavaScript**) on frontend and backend, so less context switching.
- Node is fast for I/O-heavy work like database APIs.
- **Express** is minimal: routes, middleware and JSON responses with very little code, and I can structure it myself (routes -> controllers -> models).

## 7. Why MongoDB?

- Data is stored as JSON-like documents, which matches JavaScript objects.
- A **purchase** naturally contains a list of items, so I **embed** the items array inside the purchase document - one read gets everything.
- Flexible schema and easy to start with. Aggregation pipelines are great for dashboard numbers.
- Trade-off: no joins like SQL, so I use references + `populate()`, and I have to handle consistency in code (see stock engine).

## 8. What is Mongoose?

A library that sits between Node and MongoDB. It gives me:
- **Schemas** (fields, types, required, min, enum, unique),
- **Validation** before saving,
- **Models** with easy methods (`find`, `create`, `findByIdAndUpdate`),
- **References and populate** (replace an ID with the actual document),
- **Timestamps** (`createdAt`, `updatedAt`) and **indexes**.

## 9. What is a REST API?

A way for the frontend and backend to talk using normal HTTP:

| HTTP method | Meaning | Example |
|---|---|---|
| GET | read | `GET /api/products` |
| POST | create | `POST /api/products` |
| PUT | update | `PUT /api/products/:id` |
| DELETE | delete | `DELETE /api/products/:id` |

Data travels as JSON, and the status code tells the result: `200` OK, `201` created, `400` bad input, `404` not found, `409` conflict (duplicate / blocked delete), `500` server error.

## 10. How does the frontend talk to the backend?

1. A React page calls `api.get('/products')` from `services/api.js` (an **Axios** instance whose base URL comes from `VITE_API_URL`).
2. Express receives the request, the route sends it to a **controller**.
3. The controller uses a **Mongoose model** to read / write MongoDB.
4. The controller replies with JSON `{ success, message, data }`.
5. The page stores the result in state and React re-renders the table.

An Axios **interceptor** converts every error into a friendly message, which pages show using **toast**.

## 11. How does CRUD work (example: Product)?

- **Create** - form validates in the browser (required fields), then `POST /api/products`. Backend validates again, checks category / vendor exist, saves. Duplicate SKU -> MongoDB unique index error `11000` -> my error handler returns `409 "SKU already exists"`.
- **Read** - `GET /api/products?search=&category=&sortBy=&page=` builds a MongoDB filter, sorts, skips/limits for pagination, and returns the total count.
- **Update** - `PUT /api/products/:id`. Quantity is *not* editable here, on purpose.
- **Delete** - confirmation dialog, then `DELETE`. Products that appear in purchases / issues cannot be deleted (use Inactive instead) so history stays valid.

## 12. How is stock updated? (most important question)

All stock changes use **one function**: `changeStock()` in `backend/utils/stock.js`.

```
changeStock({ productId, delta, type, reference })
  1. Atomic update:  Product.findOneAndUpdate(
         { _id, quantity >= needed },   // only if enough stock (for removals)
         { $inc: { quantity: delta } }  // add or subtract
     )
  2. Save a StockHistory record: previousStock, newStock, type, reference
  3. If something later fails -> rollbackStock() reverses the change
```

Why atomic `$inc`? If two people issue the last item at the same moment, a "read quantity, subtract, save" approach could both succeed. With one atomic update with a condition, only one succeeds and the other gets "Insufficient stock".

After the change, `refreshStockAlerts()` creates or clears low-stock / out-of-stock notifications.

## 13. How does the purchase module work?

1. User picks a vendor and adds several product rows (quantity + unit price). The UI shows live subtotal and total.
2. `POST /api/purchases` - the server **recalculates totals itself** (never trusts the browser), generates `PUR-2026-0001`, saves the purchase.
3. For each item it calls `changeStock(+quantity, type "Purchase")`.
4. If any item fails, everything done so far is rolled back and the purchase is deleted.
5. A "New purchase" notification is created and low-stock alerts are refreshed.

## 14. How does stock issue work?

1. Choose product, quantity, person, department, dates.
2. Backend checks quantity `<= available`; creates `ISS-0001`.
3. `changeStock(-quantity, type "Issue")` removes stock.
4. Status starts as **Issued**. It becomes **Partially Returned** and then **Returned** as returns are recorded. If the expected return date has passed and it is not returned, the UI shows **Overdue**.

## 15. How does the return module work?

1. Select the pending issue; the form shows the outstanding quantity.
2. Backend atomically reserves the quantity on the issue (`returnedQuantity += qty` only if it does not exceed the issued quantity) - this blocks over-returning.
3. Condition **Good** -> `changeStock(+qty)`: usable stock increases.
   Condition **Damaged / Needs Repair** -> a history line is written but stock **does not** change (the item is not usable).
4. Issue status is updated and a notification is created.

## 16. How are low-stock alerts generated?

A product is:
- **Out of Stock** if `quantity <= 0`
- **Low Stock** if `quantity <= minStock`
- **In Stock** otherwise

After every stock change, `refreshStockAlerts()` checks the product. It creates a notification only if there is **no unread alert of that type already** (so no duplicates), and it marks old alerts as read when stock recovers. The navbar badge shows the unread count (refreshed every 30 seconds).

## 17. How are the charts populated?

Backend endpoint `GET /api/dashboard/charts` calculates:
- **Monthly stock movement** - reads the last 6 months of history and sums increases (In) and decreases (Out) per month.
- **Category distribution** - MongoDB **aggregation**: `$group` products by category and sum quantity, `$lookup` to get the category name.
- **Top 5 issued** - aggregation on issues: `$group` by product, `$sum` quantity, `$sort`, `$limit: 5`.

The React dashboard passes this JSON to **Recharts** (`LineChart`, `PieChart`, `BarChart`). Nothing is hardcoded in the frontend.

## 18. How does role simulation work?

- `RoleContext` (React Context API) stores the selected role and saves it in `localStorage`.
- `utils/permissions.js` is a table: for each module, which roles may *view* and *manage*.
- Components ask `can('products', 'manage')`. The sidebar hides pages, buttons are hidden, and a `RoleGuard` shows "No access" for forbidden URLs.
- **It is not security.** Anyone can still call the API directly. It only demonstrates role-based UI.

## 19. How would I add real authentication in the future?

1. Add a `User` model with a **hashed password** (`bcrypt`) and role.
2. `POST /api/auth/login` checks the password and returns a **JWT** (or sets an HTTP-only cookie).
3. Add an **auth middleware** that verifies the token and attaches `req.user`.
4. Add an **authorize(...roles)** middleware on routes, e.g. only Admin can `DELETE /api/products/:id`.
5. Frontend: login page, store the token, Axios interceptor adds the `Authorization` header, protected routes, and the role comes from the server instead of a dropdown.
6. Also add rate limiting, `helmet`, and input sanitisation.

## 20. Challenges I faced

- **Keeping stock correct** when several things change it -> solved with one central `changeStock()` and atomic updates.
- **No transactions on a standalone MongoDB** -> used atomic updates + manual rollback.
- **Returns** - preventing over-returning and not adding damaged items back to stock.
- **Consistent demo data** - instead of random numbers, the seed script *simulates* activity so quantities match history.
- **Dropdown menus clipped inside scrolling tables** -> rendered the action menu with a React portal.
- **PDF export can't draw the ₹ symbol** with default fonts -> printed "Rs." in PDFs.

## 21. Improvements that can be added

- Real login + server-side roles (JWT).
- MongoDB transactions on a replica set / Atlas.
- Barcode / QR scanning, product images.
- Purchase orders with approval workflow, editing and cancelling purchases with reversal entries.
- Email / WhatsApp alerts for low stock, live updates with WebSockets.
- Multiple warehouses, batch & expiry tracking, depreciation for assets.
- Automated tests (Jest + Supertest for API, React Testing Library for UI).

---

## 22. Architecture

```
 Browser (React + Vite + Tailwind)
   |  pages -> services/api.js (Axios)  -- HTTP/JSON -->
   v
 Express server (app.js)
   routes/  ->  controllers/  ->  models/ (Mongoose)  ->  MongoDB
                    |
                    +-- utils/stock.js   (the stock engine: update + history + alerts)
   middleware/: validate ObjectId, central error handler
```

Layers and why:
- **Routes** only map URLs to controllers.
- **Controllers** hold business rules (validation, stock rules).
- **Models** describe data and indexes.
- **utils/stock.js** is the single place that changes stock.
- **Middleware** handles errors in one consistent format.

Frontend structure: `pages/` (screens) use `components/` (reusable UI), `context/` (global state: role, settings, notification count), `hooks/` (`useFetch`, `useDebounce`), `utils/` (formatting, permissions, export).

## 23. Database relationships

```
Category 1 ---- * Product * ---- 1 Vendor
Vendor   1 ---- * Purchase  (Purchase embeds items[]: product, quantity, unitPrice, total)
Product  1 ---- * IssueItem
IssueItem 1 --- * Return        (a return belongs to one issue and one product)
Product  1 ---- * StockHistory  (one record for every stock change)
Product  1 ---- * Notification  (optional link)
Employee, Setting are standalone
```

- **Reference** (`ObjectId` + `populate`) is used for Product->Category, Product->Vendor, Issue->Product, Return->Issue.
- **Embedding** is used for purchase items because they never exist without the purchase.
- Important **indexes**: unique `sku`; `product + date` on history; `status` on issues; `isRead + createdAt` on notifications.

## 24. Important API examples

**Create a purchase** (stock +5)
```http
POST /api/purchases
{ "vendor": "665f...", "paymentStatus": "Paid",
  "items": [ { "product": "665a...", "quantity": 5, "unitPrice": 48000 } ] }
-> 201 { "success": true, "message": "Purchase created and stock updated", "data": { "purchaseNumber": "PUR-2026-0020", ... } }
```

**Issue items** (stock -2)
```http
POST /api/issues
{ "product": "665a...", "quantity": 2, "issuedTo": "Rohan Sharma", "department": "IT Department" }
-> 201 ... "Items issued successfully (ISS-0021)"
```

**Insufficient stock**
```http
POST /api/issues   { "product": "665a...", "quantity": 500, "issuedTo": "Amit" }
-> 400 { "success": false, "message": "Insufficient stock. Available: 25, requested: 500" }
```

**Return a damaged item** (stock unchanged)
```http
POST /api/returns
{ "issue": "666b...", "quantity": 1, "condition": "Damaged", "returnedBy": "Rohan Sharma" }
-> 201 ... "Return recorded (not added to usable stock)"
```

**Filter products**
```http
GET /api/products?search=dell&stockStatus=Low Stock&sortBy=quantity&order=asc&page=1&limit=10
```

---

## 25. Twenty interview questions with simple answers

**1. What is the MERN stack?**
MongoDB (database), Express (backend framework), React (frontend library), Node.js (JavaScript runtime). All use JavaScript.

**2. Explain your project in one line.**
A web app that tracks products, purchases, issued assets and returns, and always keeps correct stock with a full history.

**3. How do you make sure stock never goes negative?**
Removals use one atomic MongoDB update with a condition `quantity >= requested`. If the condition fails, nothing changes and the API returns "Insufficient stock". The UI also checks first for a quick message.

**4. Why didn't you use MongoDB transactions?**
Transactions need a replica set; a normal local MongoDB doesn't have one. I used atomic updates plus rollback so it runs everywhere. On Atlas I could wrap it in `session.withTransaction()`.

**5. What is the difference between embedding and referencing?**
Embedding stores related data inside the document (purchase items inside purchase). Referencing stores an ID and uses `populate` (product -> category). Embed when data belongs to the parent and is read together; reference when data is shared or large.

**6. What is `populate()`?**
It replaces a stored ObjectId with the real document from another collection, like a simple join.

**7. What is middleware in Express?**
A function that runs between the request and the response (`req, res, next`). I use `express.json()`, CORS, an ObjectId validator and a central error handler.

**8. How do you handle errors?**
Controllers are wrapped with `asyncHandler`, so any thrown error reaches one error middleware. It converts Mongoose validation errors (400), invalid IDs (400), duplicate keys (409) and unknown errors (500) into the same JSON format.

**9. How did you prevent duplicate SKUs?**
A `unique` index on `sku` in the schema. When MongoDB reports error code 11000, the handler returns "SKU already exists". SKUs are also stored in upper case.

**10. How does pagination work?**
Frontend sends `page` and `limit`. Backend uses `skip((page-1)*limit).limit(limit)` and also `countDocuments` for the total, and returns `pagination: { page, pages, total }`.

**11. What are React hooks you used?**
`useState`, `useEffect`, `useContext`, `useMemo`, `useCallback`, `useRef`, and custom hooks `useFetch` (loading / error / data) and `useDebounce` (wait before searching).

**12. What is Context API and where did you use it?**
A way to share state without passing props through every level. I used it for the selected role, app settings (currency) and the notification count.

**13. Why debounce the search box?**
Without it, every key press would call the API. Debounce waits ~350 ms after typing stops, so fewer requests.

**14. How do you protect against bad input?**
Validation in three places: browser forms (fast feedback), Mongoose schema rules (required, min, enum) and controller checks (valid IDs, quantity is a whole number > 0, enough stock). Regex search text is escaped.

**15. How do you generate IDs like ISS-0001?**
`nextCode()` finds the highest existing code with that prefix, adds one and pads with zeros. (For very high concurrency, a counter collection would be safer.)

**16. How does Excel / PDF export work?**
The report API returns flat rows. On the frontend, the `xlsx` library builds a workbook and `jsPDF + autoTable` builds a PDF. They are loaded only when you click export, which keeps the first page load small.

**17. What is CORS and how did you configure it?**
Browsers block requests from a different origin unless the server allows it. The backend reads `CLIENT_URL` from the environment and only allows that origin.

**18. How is the project deployment-ready?**
Everything environment-specific is in variables: `PORT`, `MONGO_URI`, `CLIENT_URL` (backend) and `VITE_API_URL` (frontend). Backend runs with `npm start`, frontend builds to static files.

**19. Is your role system secure?**
No, and I say so clearly. It is a UI demonstration stored in localStorage. For real security I need login (JWT), and middleware on the server that checks the user's role for each route.

**20. What would you improve first?**
Real authentication with server-side roles, then automated tests, MongoDB transactions, and the ability to cancel or edit purchases using reversal entries so the history stays correct.

---

### Tips for the interview
- Start with the *problem*, then the *flow* (purchase -> stock in -> issue -> return), then the *tech*.
- Open the **Inventory History** page and show how one issue and one return change the stock - it proves the logic works.
- Be honest about limitations (no real auth, no transactions). Interviewers like it when you know what you'd improve.
