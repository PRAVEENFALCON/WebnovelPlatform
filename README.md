# NovelVerse — Webnovel Publishing & Reading Platform

**NovelVerse** is a security-focused, role-based webnovel publishing and reading platform built with **React**, **Vite**, **Node.js**, **Express**, and **MongoDB**. Designed around **OWASP Top 10** and **Secure Software Development Lifecycle (SSDLC)** principles, it supports full novel and chapter publishing workflows alongside layered protections against NoSQL injection, Cross-Site Scripting (XSS), Cross-Site Request Forgery (CSRF), Insecure Direct Object References (IDOR), and brute-force credential attacks.

---

## 1. Project Overview & Security Objectives

Publishing platforms handle user credentials, session state, role-gated author content, and administrative moderation controls. NovelVerse follows a **3-tier layered architecture** (React Presentation Layer, Express API & Security Layer, and MongoDB/Mongoose Storage Layer) with three distinct user roles (`reader`, `author`, and `admin`).

### Core Security Objectives
- **Confidentiality & Access Control:** Enforce server-side Role-Based Access Control (RBAC) and strict resource ownership checks to prevent horizontal (IDOR) and vertical privilege escalation.
- **Injection & XSS Resistance:** Block MongoDB query operators (`$`, `.`), escape regex search queries, strip HTML tags from user inputs, rely on React JSX auto-escaping, and enforce Content Security Policy (CSP) headers.
- **Authentication & Session Integrity:** Hash passwords with `bcrypt` (12 salt rounds), enforce an 8–64 character mixed-complexity password policy and strict email validation, mitigate brute-force attacks with rate limiting and a 5-attempt account lockout, and protect sessions with `HttpOnly`, `SameSite=Strict` cookies and session regeneration.
- **Safe Failure & Security Logging:** Suppress internal stack traces in API responses and log blocked security events (`NOSQL_INJECTION_BLOCKED`, `RBAC_BLOCKED`, `IDOR_ATTEMPT_BLOCKED`, `LOGIN_LOCKED`).

---

## 2. Features & Role Privileges

| Feature / Capability | Reader | Author | Admin |
|---|:---:|:---:|:---:|
| Register account (choose `reader` or `author`; `admin` blocked) | ✅ | ✅ | — |
| Login / Logout with brute-force lockout & CSRF protection | ✅ | ✅ | ✅ |
| Browse published novels & read published chapters | ✅ | ✅ | ✅ |
| Bookmark / unbookmark published novels (API) | ✅ | ✅ | ✅ |
| Create, edit, publish/draft, and delete own novels | — | ✅ | ✅ |
| Add, edit, publish/draft, and delete chapters in own novels | — | ✅ | ✅ |
| View platform stats (authors, books, readers, chapters) | — | — | ✅ |
| Suspend / activate, unlock locked accounts & change `reader` / `author` roles | — | — | ✅ |
| Publish / unpublish or delete any novel for moderation | — | — | ✅ |
| Inspect & filter persistent Security Audit Trail (`auditlogs`) | — | — | ✅ |

---

## 3. Repository Structure

```text
WebnovelPlatform/
├── backend/
│   ├── .gitignore
│   ├── eslint.config.mjs
│   ├── package.json
│   └── src/
│       ├── config/
│       │   └── db.js                   # MongoDB connection setup
│       ├── controllers/
│       │   ├── adminController.js      # Platform overview, user unlock/moderation, audit logs
│       │   ├── authController.js       # Registration, login, lockout, logout, /me
│       │   ├── bookmarkController.js   # User bookmark CRUD
│       │   ├── chapterController.js    # Chapter CRUD & anti-IDOR ownership checks
│       │   └── novelController.js      # Novel CRUD, escaped search & ownership checks
│       ├── middleware/
│       │   ├── authMiddleware.js       # Session & active-account verification
│       │   ├── csrfMiddleware.js       # Session-bound X-CSRF-Token generation & check
│       │   ├── rateLimitMiddleware.js  # Login (15/min) & registration (10/hr) limiters
│       │   ├── roleMiddleware.js       # RBAC guard + RBAC_BLOCKED logging
│       │   └── sanitizeMiddleware.js   # Blocks NoSQL operators ($ / .) in body & query
│       ├── models/
│       │   ├── AuditLog.js             # Persistent security & admin audit event schema
│       │   ├── Bookmark.js             # User-novel unique bookmark schema
│       │   ├── Chapter.js              # Chapter schema with novel/number unique index
│       │   ├── Novel.js                # Novel schema with status & genre indexes
│       │   └── User.js                 # User schema with bcrypt hook & lockout fields
│       ├── routes/
│       │   ├── adminRoutes.js
│       │   ├── authRoutes.js
│       │   ├── bookmarkRoutes.js
│       │   ├── chapterRoutes.js
│       │   └── novelRoutes.js
│       ├── utils/
│       │   ├── auditLogger.js          # Persists security & moderation events to MongoDB
│       │   └── security.js             # escapeRegex, sanitizeText, URL & operator checks
│       └── server.js                   # Express app, Helmet CSP, CORS, sessions, routes
├── frontend/
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       │   ├── AdminDashboard.jsx      # Admin Control Center (Authors, Readers, Novels, Audit Trail)
│       │   ├── Auth.jsx                # Login / Sign Up modal with role choice & password hints
│       │   ├── AuthorDashboard.jsx     # Novel CRUD & Chapter Manager
│       │   ├── ChapterReader.jsx       # Chapter reading view
│       │   └── NovelDetails.jsx        # Novel overview & published chapter list
│       ├── services/
│       │   └── api.js                  # Axios client with credentials & automatic CSRF token
│       ├── App.css
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── README.md
```

---

## 4. Setup & Installation Instructions

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**
- **MongoDB** (MongoDB Atlas or local MongoDB instance)

### Step-by-Step Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/PRAVEENFALCON/WebnovelPlatform.git
   cd WebnovelPlatform
   ```

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Configure backend environment variables:**
   Create `backend/.env`:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=your_mongodb_connection_string
   SESSION_SECRET=your_long_random_secret_key
   FRONTEND_URL=http://localhost:5173
   ```

4. **Start the backend server:**
   ```bash
   npm run dev
   ```
   The API will run at `http://localhost:5000`.

5. **Install and start the frontend (in a new terminal):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open your browser to `http://localhost:5173`.

---

## 5. Usage Guide

- **Register as Reader or Author:** Click **Sign Up**, enter a username (`3–30` chars), select **Reader** or **Author**, provide a valid email, and choose a password meeting all complexity requirements.
- **Write & Publish (Author):** Log in as an Author, open **Author Dashboard**, create a novel, and click **Chapters** on the novel card to add, edit, and publish chapters. Set both the novel and chapter to **Published** so readers can view them under **Featured Novels**.
- **Admin Setup:** Public registration blocks `"admin"` sign-ups. To create an Admin account, register a normal user first, update its `"role"` to `"admin"` in your MongoDB `users` collection, and log in through the regular **Login** modal to unlock **Admin Dashboard**.

---

## 6. Security Improvements & Defensive Controls

1. **NoSQL Injection & ReDoS Prevention:** All database operations use Mongoose schemas; `blockNoSqlOperators` in `backend/src/middleware/sanitizeMiddleware.js` rejects `$` and `.` operator keys in `req.body` and `req.query` (`400 Bad Request`), and `escapeRegex()` in `backend/src/utils/security.js` escapes search terms before `$regex` queries.
2. **Defense-in-Depth XSS Mitigation:** Plain-text inputs are stripped of HTML tags via `sanitizeText()`, `coverImage` URLs are restricted to `http://` and `https://` via `isValidHttpUrl()`, React auto-escapes JSX output, and `helmet` enforces a strict `Content-Security-Policy`.
3. **CSRF Protection:** `backend/src/middleware/csrfMiddleware.js` issues session-bound tokens at `GET /api/auth/csrf-token` and validates `X-CSRF-Token` with `crypto.timingSafeEqual()` on all `POST`, `PUT`, `PATCH`, and `DELETE` requests—returning `400 Bad Request` when missing or invalid. `frontend/src/services/api.js` attaches and refreshes tokens automatically.
4. **Brute-Force Protection, Rate Limiting & Password Policy:** `express-rate-limit` restricts login requests (`15 per minute`), registrations (`10 per hour`), and general `/api` traffic (`200 per 15 minutes`). Five consecutive failed logins lock the account for **15 minutes**. Registration enforces `8–64` character passwords with uppercase, lowercase, digit, special character, no leading/trailing spaces, and no username/email reuse.
5. **Password Hashing & Credential Protection:** Plaintext passwords are never stored. In `backend/src/models/User.js`, a Mongoose `pre("save")` hook hashes passwords with `bcrypt` (`12` salt rounds) before persisting to MongoDB, `password` is marked `select: false` so queries exclude hashes by default, `comparePassword()` verifies credentials via `bcrypt.compare()`, and failed logins return a generic `"Invalid email or password"` response to prevent user enumeration.
6. **Strict RBAC & Anti-IDOR:** `protect` (`authMiddleware.js`) and `authorizeRoles(...)` (`roleMiddleware.js`) guard protected and admin routes; novel and chapter endpoints verify resource ownership before allowing modifications or deletions, returning `403 Forbidden` and logging `IDOR_ATTEMPT_BLOCKED` otherwise.
7. **Hardened Sessions & Security Headers:** Sessions are stored in MongoDB (`connect-mongo`), regenerated on login (`req.session.regenerate()`), and destroyed on logout (`req.session.destroy()` + `res.clearCookie()`), with `HttpOnly`, `SameSite=Strict`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
8. **Persistent Audit Trail & Account Unlock:** `backend/src/utils/auditLogger.js` records authentication (`REGISTER`, `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGIN_LOCKED`, `LOGOUT`), blocked attacks (`CSRF_BLOCKED`, `NOSQL_INJECTION_BLOCKED`, `RBAC_BLOCKED`, `IDOR_ATTEMPT_BLOCKED`), and admin moderation actions into the `auditlogs` MongoDB collection (`backend/src/models/AuditLog.js`). Admins can filter and search events in the **Audit Trail** tab and unlock brute-force-locked accounts via `PATCH /api/admin/users/:userId/unlock`.

---

## 7. Static Analysis & Build Verification

### Backend Static Security Linting (`ESLint` + `eslint-plugin-security`)
```bash
cd backend
npm run lint
```
**Latest Verified Result:** **0 errors, 0 warnings** across `backend/src/` (checks for object-injection sinks, unsafe regexes, timing-attack patterns, and unused/unsafe JS constructs).

### Frontend Static Linting (`ESLint`)
```bash
cd frontend
npm run lint
```
**Latest Verified Result:** **0 errors, 0 warnings**.

### Frontend Production Build (`Vite`)
```bash
cd frontend
npm run build
```

### Dependency Security Checks
```bash
cd backend && npm audit
cd frontend && npm audit
```

---

## 8. References

1. OWASP Foundation, *"OWASP Top Ten 2021,"* https://owasp.org/Top10/
2. OWASP Foundation, *"OWASP Cheat Sheet Series,"* https://cheatsheetseries.owasp.org/
3. NIST, *"Digital Identity Guidelines (SP 800-63B),"* https://pages.nist.gov/800-63-3/sp800-63b.html
4. Express.js Documentation (v5), https://expressjs.com/
5. Mongoose Documentation, https://mongoosejs.com/
6. React Documentation, https://react.dev/
