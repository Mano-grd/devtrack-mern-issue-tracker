# DevTrack — Issue Tracking & Bug Management System

> **Engineering Assessment Project — Frigga Cloud Labs**  
> Full-stack MERN application (**MongoDB**, **Express.js**, **React.js + Vite**, **Node.js**) with **Tailwind CSS**, **Mongoose**, **Axios**, **React Router**, and **Lucide React**.

---

## Table of Contents

1. [Project Overview & Problem Statement](#1-project-overview--problem-statement)
2. [Features & Functionality](#2-features--functionality)
3. [Technology Stack](#3-technology-stack)
4. [Application Architecture](#4-application-architecture)
5. [Frontend & Backend Folder Structure](#5-frontend--backend-folder-structure)
6. [MongoDB Database Design & Collections](#6-mongodb-database-design--collections)
7. [API Endpoint Documentation](#7-api-endpoint-documentation)
8. [Setup & Installation Instructions](#8-setup--installation-instructions)
9. [Environment Variable Configuration](#9-environment-variable-configuration)
10. [Commands to Run Frontend & Backend](#10-commands-to-run-frontend--backend)
11. [Testing Instructions](#11-testing-instructions)
12. [QA Verification Results](#12-qa-verification-results)
13. [Known Limitations](#13-known-limitations)
14. [Screenshots & Demonstration Instructions](#14-screenshots--demonstration-instructions)
15. [Code0 AI Development Experience](#15-code0-ai-development-experience)

---

## 1. Project Overview & Problem Statement

Software engineering teams need a reliable, centralized system to capture bug reports, triage severity, assign ownership, track status transitions, and preserve an auditable history of resolution work. Ad-hoc spreadsheets and chat threads scatter reproduction context, obscure critical blockers, and lack consistent workflow enforcement.

**DevTrack** solves this by providing a dark-first, production-style issue tracking and bug management platform backed by **MongoDB** and **Express.js**. Every issue creation, field update, status transition, and deletion is validated on both client and server, persisted in MongoDB Atlas (or local MongoDB), and logged to an immutable activity audit trail.

When MongoDB is unavailable or `MONGODB_URI` is unconfigured, DevTrack explicitly fails safe with HTTP `503 Service Unavailable` and surfaces a clear diagnostic banner rather than silently falling back to mock or `localStorage` data.

---

## 2. Features & Functionality

- **Live Workspace Dashboard (`/`)**:
  - Real-time MongoDB aggregation KPI cards: Total Issues, Open, In Progress, Resolved, Critical, and Resolution Rate (%).
  - Priority Distribution (`Low`, `Medium`, `High`, `Critical`) and Workflow Status Breakdown (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`).
  - Recent Issues quick-navigation list and Recent Activity audit feed.
- **Full Issue Lifecycle Management (CRUD)**:
  - Create Issue (`/issues/new`), Issue Details (`/issues/:id`), Edit Issue (`/issues/:id/edit`), Quick Status Update (`PATCH /api/issues/:id/status`), and Delete with accessible confirmation dialog.
  - Auto-generated sequential human-readable keys (`DT-1`, `DT-2`, ...).
  - Automatic `resolvedAt` timestamp management when transitioning into or out of `Resolved` / `Closed`.
- **Search, Multi-Filtering, Sorting & Pagination (`/issues`)**:
  - Debounced regex-escaped search across `title`, `description`, and `issueKey`.
  - Filter by `status`, `priority`, `category`, and `assignee`.
  - Sort by `newest`, `oldest`, `priority_desc` (severity-ranked `Critical > High > Medium > Low`), `priority_asc`, and `updated`.
  - Server-side pagination (`page`, `limit`) with safe fallback when deleting the last record on a later page.
- **Activity History Audit Trail**:
  - Records `created`, `updated`, `status_changed`, and `deleted` events with actor attribution and field-level `from → to` diffs.
- **JWT Authentication & Role-Based Access Control (RBAC)**:
  - Password hashing with `bcryptjs` (`passwordHash` excluded from queries and JSON serialization via Mongoose `select: false` and `toJSON` transforms).
  - Signed `HS256` JWT Bearer authentication held strictly in client JS/React memory (zero `localStorage` or `sessionStorage` token storage).
  - One-time **Initial Admin Setup** (`/api/auth/bootstrap-admin`) that automatically locks once the first `Admin` account exists; public registration (`/api/auth/register`) provisions `Developer` accounts only.
  - **Admin vs Developer RBAC**: Administrators manage team accounts/roles (`/users`, `/api/users/*`) and permanent issue deletion (`DELETE /api/issues/:id`), while Developers report, triage, edit, and transition issues without administrative or destructive privileges.
- **API & Audit Hardening**:
  - `express-rate-limit` on `/api/*` and stricter limits on `/api/auth/*`.
  - Explicit origin allowlist CORS (`CORS_ORIGIN` + `APP_URL`) without non-production wildcard bypasses.
  - Helmet security headers with Vite-compatible & AI-Studio-iframe-compatible Content Security Policy (`frame-ancestors`), production error sanitization, and server-derived `reporter`/`actor` identity attribution from `req.user`.
- **Diagnostics & UX Polish (`/settings`)**:
  - Live `/api/health` diagnostics showing MongoDB connection state, database name (non-production), security posture, and uptime without exposing credentials.
  - Responsive collapsible sidebar navigation, loading skeletons, empty states, and toast notifications.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, JavaScript (ES Modules), Tailwind CSS v4, React Router DOM v7, Axios, Lucide React |
| **Backend** | Node.js (v20+), Express.js 4, Mongoose 9, `jsonwebtoken`, `bcryptjs`, `express-rate-limit`, Helmet, CORS, Morgan, dotenv |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing** | Vitest 5, Supertest, MongoDB Memory Server (isolated tests only), React Testing Library, JSDOM, Playwright CLI (E2E) |

---

## 4. Application Architecture

DevTrack is structured as separate `/client` and `/server` applications with a unified root full-stack entrypoint (`server.ts`) for single-port environments:

1. **Client Layer (`/client`)**: React SPA organized into `layouts/`, `pages/`, `components/`, `hooks/`, `services/`, and `utils/`. Axios (`client/src/services/api.js`) attaches the in-memory JWT Bearer token on protected requests and triggers SPA logout redirect on `401`.
2. **Server Layer (`/server`)**: Express REST API organized into `config/`, `models/`, `validators/`, `middleware/`, `services/`, `controllers/`, and `routes/`.
   - **Security & Auth Middleware**: `helmet` + CSP (`config/security.js`), strict `cors` allowlist, `express-rate-limit` (`rateLimiter.js`), `authenticate` (JWT verification + active user lookup), and `requireRole('Admin')`.
   - **Validators**: Enforce strict string types (blocking NoSQL `$` operator objects), password complexity, lengths, and enum values, while ignoring client-supplied `reporter` and `actor` identities.
   - **Services**: Perform Mongoose queries, MongoDB `$facet` aggregations, `bcrypt` hashing, and server-attributed `Activity` diff logging.
   - **Middleware**: Enforces DB availability (`503`), ObjectId validity (`400`), 404 route handling, and production-sanitized error responses.
3. **Database Layer (MongoDB)**: Persists `User`, `Issue`, `Activity`, and `Counter` collections with credential-safe connection normalization (`normalizeMongoUri`) and single-flight reconnect handling (`ensureDbConnected`).

---

## 5. Frontend & Backend Folder Structure

```text
devtrack/
├── client/                             # Standalone React + Vite frontend
│   ├── src/
│   │   ├── components/                 # ConfirmDialog, ConnectionErrorBanner, EmptyState, IssueForm, LoadingSkeleton, PriorityIndicator, StatusIndicator
│   │   ├── hooks/                      # useAuth, useDebounce, useToast
│   │   ├── layouts/                    # AppLayout (responsive sidebar, user badge, top header)
│   │   ├── pages/                      # AuthPage, DashboardPage, IssuesListPage, CreateIssuePage, IssueDetailsPage, EditIssuePage, UsersPage, SettingsPage, NotFoundPage
│   │   ├── services/                   # api.js (Axios + memory JWT), authService.js, userService.js, issueService.js
│   │   ├── tests/                      # AppWorkflows.test.jsx, setup.js
│   │   └── utils/                      # constants.js, formatters.js
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── vite.config.js                  # Proxies /api -> http://localhost:5000
├── server/                             # Standalone Express + Mongoose backend
│   ├── src/
│   │   ├── config/                     # db.js, env.js, security.js (Helmet + CSP)
│   │   ├── controllers/                # authController.js, userController.js, dashboardController.js, healthController.js, issueController.js
│   │   ├── middleware/                 # authMiddleware.js, rateLimiter.js, errorHandler.js, notFound.js, requireDb.js, validateObjectId.js
│   │   ├── models/                     # User.js, Activity.js, Issue.js (Issue + Counter)
│   │   ├── routes/                     # authRoutes.js, userRoutes.js, dashboardRoutes.js, healthRoutes.js, issueRoutes.js
│   │   ├── seed/                       # seedIssues.js (explicit backend seed script)
│   │   ├── services/                   # authService.js, userService.js, dashboardService.js, issueService.js
│   │   ├── tests/                      # auth.test.js, issues.test.js (isolated), issues.live.test.js (live MongoDB)
│   │   ├── validators/                 # authValidator.js, issueValidator.js
│   │   ├── app.js                      # Express app & /api router factory
│   │   └── server.js                   # Standalone Express server (port 5000)
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── vitest.config.js
│   └── vitest.live.config.js
├── docs/
│   └── screenshots/                    # Real UI and test verification screenshots
├── src/                                # Root Vite mount bridge for unified server.ts
├── server.ts                           # Unified Express + Vite server (port 3000)
├── .env.example
├── .gitignore
├── package.json
├── vitest.config.ts
└── README.md
```

---

## 6. MongoDB Database Design & Collections

### `users` Collection (`User` model)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `name` | `String` | Required, trimmed, `2–80` characters |
| `email` | `String` | Required, unique, lowercase, regex-validated, indexed |
| `passwordHash` | `String` | Required bcrypt hash (`select: false`, stripped from JSON serialization) |
| `role` | `String` | Enum: `Admin`, `Developer` (default `Developer`, indexed) |
| `isActive` | `Boolean` | Default `true`, indexed (deactivated accounts blocked from login & API access) |
| `lastLoginAt` | `Date \| null` | Updated on successful authentication |
| `createdAt`, `updatedAt` | `Date` | Managed automatically via Mongoose `{ timestamps: true }` |

### `issues` Collection (`Issue` model)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `issueKey` | `String` | Unique, uppercase, auto-generated sequential key (`DT-1`, `DT-2`, ...) |
| `title` | `String` | Required, trimmed, `3–140` characters, text-indexed |
| `description` | `String` | Required, trimmed, `10–5000` characters, text-indexed |
| `status` | `String` | Enum: `Open`, `In Progress`, `In Review`, `Resolved`, `Closed` (default `Open`, indexed) |
| `priority` | `String` | Enum: `Low`, `Medium`, `High`, `Critical` (default `Medium`, indexed) |
| `priorityRank` | `Number` | Derived severity rank (`1=Low`, `2=Medium`, `3=High`, `4=Critical`) for accurate sorting |
| `category` | `String` | Required enum: `Bug`, `Frontend`, `Backend`, `API`, `Database`, `Security`, `Performance`, `UI/UX`, `DevOps`, `Other` |
| `assignee` | `String` | Trimmed, max `80` chars, default `Unassigned`, indexed |
| `reporter` | `String` | Derived server-side from `req.user.name` on issue creation (`2–80` chars) |
| `createdBy` | `ObjectId \| null` | Optional ref to `User` (`req.user._id`), preserving compatibility with pre-auth records |
| `resolutionNotes` | `String` | Trimmed, max `2000` chars, default `""` |
| `resolvedAt` | `Date \| null` | Automatically set on `Resolved`/`Closed`, cleared if reopened |
| `createdAt`, `updatedAt` | `Date` | Managed automatically via Mongoose `{ timestamps: true }` |

### `activities` Collection (`Activity` model)
| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `issueId` | `ObjectId` | Ref `Issue`, required, indexed |
| `issueKey` | `String` | Preserved uppercase key (`DT-xxx`) so audit trails stay legible after deletion |
| `issueTitle` | `String` | Preserved issue title (max `140` chars) |
| `action` | `String` | Enum: `created`, `updated`, `status_changed`, `deleted` |
| `actor` | `String` | Derived server-side from authenticated `req.user.name` |
| `actorId` | `ObjectId \| null` | Optional ref to `User` (`req.user._id`) |
| `summary` | `String` | Required human-readable event summary (max `500` chars) |
| `changes` | `Array` | Array of `{ field, from, to }` diff objects |
| `createdAt`, `updatedAt` | `Date` | Indexed descending by `createdAt` for fast activity feeds |

### `counters` Collection (`Counter` model)
- Stores atomic sequence document `{ _id: 'issueKey', seq: Number }` incremented via `findOneAndUpdate` for collision-free issue keys.

---

## 7. API Endpoint Documentation

Base prefix: `/api`

| Method | Endpoint | Auth / Role | Purpose | Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Check Express API & MongoDB readiness | `200` (connected), `503` (disconnected) |
| `GET` | `/api/auth/bootstrap-status` | Public | Check whether initial Admin exists (`{ hasAdmin }`) | `200`, `503` |
| `POST` | `/api/auth/bootstrap-admin` | Public (1-time) | Create first `Admin` account when none exists | `201`, `400`, `403`, `409`, `429` |
| `POST` | `/api/auth/register` | Public | Register a `Developer` account (Admin escalation rejected) | `201`, `400`, `403`, `409`, `429` |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password & receive JWT | `200`, `400`, `401`, `403`, `429` |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current authenticated user profile | `200`, `401`, `403` |
| `GET` | `/api/users` | `Admin` | List all team user accounts | `200`, `401`, `403` |
| `POST` | `/api/users` | `Admin` | Provision a new `Admin` or `Developer` user | `201`, `400`, `401`, `403`, `409` |
| `PATCH` | `/api/users/:id/role` | `Admin` | Update user `role` or `isActive` status | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/users/:id` | `Admin` | Remove a user account (self/last-admin protected) | `200`, `400`, `401`, `403`, `404` |
| `GET` | `/api/dashboard/stats` | Authenticated | Aggregated counts, distributions, recent issues & activity | `200`, `401`, `503` |
| `GET` | `/api/issues` | Authenticated | List issues with search, filters, sorting, and pagination | `200`, `400`, `401`, `503` |
| `GET` | `/api/issues/:id` | Authenticated | Retrieve single issue + chronological `activities` | `200`, `400`, `401`, `404`, `503` |
| `POST` | `/api/issues` | Authenticated | Create issue (`reporter` & `actor` from JWT) | `201`, `400`, `401`, `503` |
| `PUT` | `/api/issues/:id` | Authenticated | Update issue fields & log server-attributed diff | `200`, `400`, `401`, `404`, `503` |
| `PATCH` | `/api/issues/:id/status` | Authenticated | Transition status & update resolution notes | `200`, `400`, `401`, `404`, `503` |
| `DELETE` | `/api/issues/:id` | `Admin` | Delete issue from MongoDB & record `deleted` activity | `200`, `400`, `401`, `403`, `404`, `503` |

### Query Parameters (`GET /api/issues`)
- `page` (default `1`), `limit` (default `12`, max `50`)
- `search` (case-insensitive escaped regex across `title`, `description`, `issueKey`)
- `status` (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`)
- `priority` (`Low`, `Medium`, `High`, `Critical`)
- `category` (`Bug`, `Frontend`, `Backend`, `API`, `Database`, `Security`, `Performance`, `UI/UX`, `DevOps`, `Other`)
- `assignee` (exact name or `Unassigned`)
- `sort` (`newest`, `oldest`, `priority_desc`, `priority_asc`, `updated`)

---

## 8. Setup & Installation Instructions

### Prerequisites
- **Node.js** `>= 20.x` (verified on `v22.24.0`)
- **npm** `>= 10.x`
- A **MongoDB Atlas** cluster (with IP Access List configured) or local **MongoDB** instance

### Install Dependencies

**Unified workspace (root):**
```bash
npm install
```

**Or standalone `/server` and `/client`:**
```bash
cd server && npm install
cd ../client && npm install
```

### Seed Optional Sample Data
Ensure `MONGODB_URI` is set, then run:
```bash
# Seed 12 sample issues if collection is empty
npm run seed

# Or reset existing issues/activities/counters and re-seed
cd server && npm run seed -- --reset
```

---

## 9. Environment Variable Configuration

Copy `.env.example` files before running locally. **Never commit `.env` files or real credentials.**

### Root `.env` (see `.env.example`)
| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `PORT` | Port for unified `server.ts` | `3000` |
| `NODE_ENV` | Runtime mode (`development`, `production`, `test`) | `development` |
| `MONGODB_URI` | Least-privilege MongoDB Atlas user (`readWrite` scoped only to `devtrack`) | `mongodb+srv://<least-privilege-user>:<password>@<cluster-url>/devtrack?retryWrites=true&w=majority` |
| `CORS_ORIGIN` | Comma-separated allowed browser origins | `http://localhost:3000` |
| `JWT_SECRET` | Cryptographically random signing secret for HS256 JWTs (recommended >= 64 hex chars in production) | `replace_with_a_64_char_cryptographically_random_hex_secret` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `BCRYPT_ROUNDS` | Bcrypt salt cost factor (`8–14`) | `10` |
| `VITE_API_BASE_URL` | Frontend API base path | `/api` |

### Standalone Server (`server/.env.example`) & Client (`client/.env.example`)
- `server/.env`: `PORT=5000`, `NODE_ENV=development`, `MONGODB_URI=...`, `CORS_ORIGIN=http://localhost:5173`, `JWT_SECRET=...`, `JWT_EXPIRES_IN=7d`, `BCRYPT_ROUNDS=10`
- `client/.env`: `VITE_API_BASE_URL=/api` (proxied to `http://localhost:5000` via `client/vite.config.js`)

### Initial Workspace Authentication Setup
1. Start the application and open it in the browser (`/login`).
2. When no `Admin` user exists in MongoDB (`hasAdmin: false`), the **Admin Setup** tab is unlocked so you can create the first `Admin` account securely without hardcoded seed passwords.
3. Once created, one-time Admin bootstrap locks (`403 Forbidden`). Team members can self-register as `Developer`, and Administrators can provision or promote accounts under **Users & Roles** (`/users`).

---

## 10. Commands to Run Frontend & Backend

### Separate Backend & Frontend (Standard Local MERN)
```bash
# Terminal 1 — Express REST API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Vite React Frontend (http://localhost:5173, proxies /api -> :5000)
cd client
npm run dev
```

### Unified Full-Stack Server (Port 3000)
```bash
npm run dev        # Development (tsx server.ts with Vite middleware)
npm run build      # Production frontend bundle (vite build -> dist/)
npm start          # Production server (node server.ts)
```

---

## 11. Testing Instructions

DevTrack separates isolated unit/in-memory tests from live MongoDB Atlas integration tests:

```bash
# 1. Isolated backend (MongoDB Memory Server + Supertest) & frontend (React Testing Library) tests
npm test

# 2. Live Express + MongoDB Atlas integration tests (requires running server & connected MongoDB)
npm run test:live

# 3. TypeScript & Vite production build checks
npm run lint
npm run build
```

You can also run standalone package tests inside `server/` (`cd server && npm test`) or `client/` (`cd client && npm test`).

---

## 12. QA Verification Results

The full verification & security test suite was executed against the codebase and live MongoDB Atlas (`devtrack`):

| Check | Command / Tool | Result | Details |
| :--- | :--- | :--- | :--- |
| **Isolated Automated Suite** | `npm test` | **27 / 27 Passed** | 11 issue API/validation tests (`issues.test.js`) + 7 security/auth/RBAC/rate-limit/CORS/audit tests (`auth.test.js`) + 9 frontend RTL workflow & RBAC tests (`AppWorkflows.test.jsx`) |
| **Live MongoDB Atlas Suite** | `npm run test:live` | **3 / 3 Passed** | Verified `/api/health`, Helmet/CSP headers, `401` unauthenticated enforcement, `403` Admin escalation block, and live Atlas safety (`issues.live.test.js`) |
| **Production Build** | `npm run build` | **Passed** | `vite build` compiled cleanly into `dist/` |
| **Type Check / Lint** | `npm run lint` | **Passed** | `tsc --noEmit` exited with code 0 |

---

## 13. Known Limitations

- **In-Memory JWT Session Persistence:** Access tokens are stored strictly in React/JS memory rather than `localStorage` to mitigate XSS token theft; refreshing the browser tab requires signing back in (a production upgrade would pair short-lived access tokens with `HttpOnly; Secure; SameSite=Strict` refresh cookies).
- **Single-Node Rate Limiter Store:** `express-rate-limit` currently uses the default in-memory store; horizontal multi-instance deployments should configure a shared Redis store.
- **No Email Password Reset Flow:** Account provisioning and deactivation are managed by Administrators under `/users`; self-service email password reset tokens are not implemented.
- **Audit Trail Retention on Delete:** Deleting an issue removes the `Issue` document while intentionally preserving its `Activity` audit records (so deletion events remain visible on the Dashboard activity feed).
- **Polling / Refresh Sync:** Real-time WebSocket push updates are not configured; pages load fresh state on navigation and explicit refresh actions.

---

## 14. Screenshots & Demonstration Instructions

Capture real screenshots from your running instance and place them inside `docs/screenshots/`:

- `docs/screenshots/dashboard.png` — Dashboard metrics, distributions, recent issues, and recent activity
- `docs/screenshots/create-issue.png` — Create Issue form and validation
- `docs/screenshots/issue-details.png` — Issue Details, status transition panel, and Activity History
- `docs/screenshots/all-issues.png` — All Issues search, multi-filter toolbar, and paginated table
- `docs/screenshots/mongodb-status.png` — Settings & About page showing live MongoDB connection status
- `docs/screenshots/testing-results.png` — Terminal output from `npm test` and `npm run test:live`

See [`docs/screenshots/README.md`](docs/screenshots/README.md) for screenshot guidelines.

---

## 15. Code0 AI Development Experience

> **Status Note:** Code0 was **not** used during the automated generation or QA phases in this environment; no fabricated Code0 usage is recorded here. Before final submission, complete the 4 activity templates below with your own actual **Code0** session notes (actual prompts, Code0 suggestions, independent verification, and outcomes).

### Activity 1: Mongoose Schema & Input Validation Audit *(To Document After Code0 Session)*
- **Development Task:** Review `Issue` and `Activity` schemas and input validation rules in `server/src/validators/issueValidator.js`.
- **How Code0 Assisted:** _[Document the actual prompt and Code0 suggestion from your session.]_
- **What I Independently Verified:** _[Document the exact tests or manual edge-case payloads you ran.]_
- **Final Outcome:** _[Document what was accepted, modified, or rejected.]_

### Activity 2: Priority Sorting & Regex-Safe Search Review *(To Document After Code0 Session)*
- **Development Task:** Review `priorityRank` severity sorting and regex-escaped search in `server/src/services/issueService.js`.
- **How Code0 Assisted:** _[Document Code0's analysis or recommendations.]_
- **What I Independently Verified:** _[Document queries tested against MongoDB and observed sort/filter results.]_
- **Final Outcome:** _[Document final implementation decision.]_

### Activity 3: Frontend Error Handling & Accessibility Review *(To Document After Code0 Session)*
- **Development Task:** Audit `ConnectionErrorBanner`, `ConfirmDialog`, and `IssuesListPage` filter workflows.
- **How Code0 Assisted:** _[Document UI/accessibility suggestions provided by Code0.]_
- **What I Independently Verified:** _[Document browser keyboard checks, RTL tests, and error state verification.]_
- **Final Outcome:** _[Document changes applied or kept.]_

### Activity 4: Test Coverage & Debugging Session *(To Document After Code0 Session)*
- **Development Task:** Expand edge-case tests or debug a test/connection failure using Code0.
- **How Code0 Assisted:** _[Document root-cause analysis or test cases suggested by Code0.]_
- **What I Independently Verified:** _[Document exact test commands run and pass/fail results.]_
- **Final Outcome:** _[Document final resolution.]_
