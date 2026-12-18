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

**DevTrack** solves this by providing a dark-first, production-style issue tracking and bug management platform backed by **MongoDB** and **Express.js**. Every issue creation, field update, status transition, and deletion is validated on both client and server, persisted in MongoDB Atlas (or local MongoDB), and logged to an activity audit trail.

When MongoDB is unavailable or `MONGODB_URI` is unconfigured, DevTrack explicitly fails safely with HTTP `503 Service Unavailable` and displays a diagnostic banner rather than silently falling back to mock or `localStorage` data.

---

## 2. Features & Functionality

- **Live Workspace Dashboard (`/`)**
  - MongoDB aggregation KPI cards: Total Issues, Open, In Progress, Resolved, Critical, and Resolution Rate.
  - Priority Distribution (`Low`, `Medium`, `High`, `Critical`) and Workflow Status Breakdown (`Open`, `In Progress`, `In Review`, `Resolved`, `Closed`).
  - Recent Issues quick-navigation list and Recent Activity audit feed.

- **Full Issue Lifecycle Management (CRUD)**
  - Create Issue (`/issues/new`), Issue Details (`/issues/:id`), Edit Issue (`/issues/:id/edit`), Quick Status Update (`PATCH /api/issues/:id/status`), and Delete with confirmation.
  - Auto-generated sequential human-readable keys (`DT-1`, `DT-2`, ...).
  - Automatic `resolvedAt` timestamp management when transitioning into or out of `Resolved` / `Closed`.

- **Search, Multi-Filtering, Sorting & Pagination (`/issues`)**
  - Debounced regex-escaped search across `title`, `description`, and `issueKey`.
  - Filter by `status`, `priority`, `category`, and `assignee`.
  - Sort by `newest`, `oldest`, `priority_desc`, `priority_asc`, and `updated`.
  - Server-side pagination with safe handling when deleting the last record on a later page.

- **Activity History Audit Trail**
  - Records `created`, `updated`, `status_changed`, and `deleted` events.
  - Includes actor attribution and field-level `from → to` changes.

- **JWT Authentication & Role-Based Access Control (RBAC)**
  - Password hashing using `bcryptjs`.
  - Password hashes excluded from normal queries and JSON serialization.
  - Signed `HS256` JWT authentication held in React memory rather than `localStorage` or `sessionStorage`.
  - One-time Initial Admin Setup that locks after the first Admin account is created.
  - Public registration provisions Developer accounts only.
  - Administrators manage team accounts, roles, and permanent issue deletion.
  - Developers can report, triage, edit, and transition issues without administrative privileges.

- **API & Security**
  - `express-rate-limit` on API routes and stricter limits on authentication endpoints.
  - Explicit CORS origin allowlist using `CORS_ORIGIN` and `APP_URL`.
  - Helmet security headers and Content Security Policy.
  - Production error sanitization.
  - Reporter and audit actor identities derived from the authenticated server-side user.

- **Diagnostics & User Experience**
  - Settings page with live MongoDB connection diagnostics.
  - Responsive collapsible sidebar navigation.
  - Loading skeletons, empty states, confirmation dialogs, and toast notifications.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | React 19, Vite 8, JavaScript ES Modules, Tailwind CSS v4, React Router DOM v7, Axios, Lucide React |
| Backend | Node.js, Express.js 4, Mongoose 9, JSON Web Token, bcryptjs, express-rate-limit, Helmet, CORS, Morgan, dotenv |
| Database | MongoDB / MongoDB Atlas |
| Testing | Vitest, Supertest, MongoDB Memory Server, React Testing Library, JSDOM, Playwright CLI |

---

## 4. Application Architecture

DevTrack is organized into separate `/client` and `/server` applications, with a unified root entrypoint (`server.ts`) for single-port environments.

1. **Client Layer (`/client`)**
   - React single-page application.
   - Organized into layouts, pages, components, hooks, services, and utilities.
   - Axios handles API communication and attaches the in-memory JWT Bearer token to protected requests.
   - Authentication failures trigger session clearing and the login flow.

2. **Server Layer (`/server`)**
   - Express REST API organized into configuration, models, validators, middleware, services, controllers, and routes.
   - Authentication middleware verifies JWTs and checks the active user.
   - Role middleware protects administrator-only operations.
   - Validators enforce input types, lengths, and allowed enum values.
   - Services handle database operations and activity logging.
   - Centralized middleware handles database availability, invalid ObjectIds, missing routes, and errors.

3. **Database Layer (MongoDB)**
   - Stores User, Issue, Activity, and Counter data.
   - Mongoose models enforce schema-level validation.
   - Counter documents support sequential issue-key generation.
   - Database connection utilities handle connection configuration and reconnection.

---

## 5. Frontend & Backend Folder Structure

```text
devtrack/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── tests/
│   │   └── utils/
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── vitest.config.js
│   └── vitest.live.config.js
│
├── docs/
│   └── screenshots/
│
├── src/
├── server.ts
├── .env.example
├── .gitignore
├── package.json
├── vitest.config.ts
└── README.md
```

---

## 6. MongoDB Database Design & Collections

### `users` Collection

| Field | Type | Description |
| :--- | :--- | :--- |
| `name` | String | Required user name |
| `email` | String | Unique, lowercase email address |
| `passwordHash` | String | Bcrypt password hash |
| `role` | String | `Admin` or `Developer` |
| `isActive` | Boolean | Account activation status |
| `lastLoginAt` | Date | Last successful login |
| `createdAt`, `updatedAt` | Date | Automatically managed timestamps |

### `issues` Collection

| Field | Type | Description |
| :--- | :--- | :--- |
| `issueKey` | String | Unique sequential key such as `DT-1` |
| `title` | String | Issue title |
| `description` | String | Detailed issue description |
| `status` | String | Open, In Progress, In Review, Resolved, Closed |
| `priority` | String | Low, Medium, High, Critical |
| `priorityRank` | Number | Numeric severity ranking |
| `category` | String | Bug, Frontend, Backend, API, Database, Security, Performance, UI/UX, DevOps, Other |
| `assignee` | String | Assigned team member |
| `reporter` | String | Authenticated issue creator |
| `createdBy` | ObjectId | Optional reference to User |
| `resolutionNotes` | String | Resolution details |
| `resolvedAt` | Date | Resolution timestamp |
| `createdAt`, `updatedAt` | Date | Automatically managed timestamps |

### `activities` Collection

| Field | Type | Description |
| :--- | :--- | :--- |
| `issueId` | ObjectId | Reference to Issue |
| `issueKey` | String | Preserved issue key |
| `issueTitle` | String | Preserved issue title |
| `action` | String | Created, updated, status_changed, deleted |
| `actor` | String | Authenticated user name |
| `actorId` | ObjectId | Optional reference to User |
| `summary` | String | Human-readable event summary |
| `changes` | Array | Field-level change records |
| `createdAt`, `updatedAt` | Date | Activity timestamps |

### `counters` Collection

Stores the atomic sequence document used to generate unique issue keys.

Example:

```json
{
  "_id": "issueKey",
  "seq": 1
}
```

---

## 7. API Endpoint Documentation

Base prefix: `/api`

### Health & Authentication

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| GET | `/api/health` | Public | Check API and database readiness |
| GET | `/api/auth/bootstrap-status` | Public | Check whether initial Admin exists |
| POST | `/api/auth/bootstrap-admin` | Public, one-time | Create the first Admin |
| POST | `/api/auth/register` | Public | Register a Developer |
| POST | `/api/auth/login` | Public | Authenticate and receive JWT |
| GET | `/api/auth/me` | Authenticated | Retrieve current user profile |

### User Management

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| GET | `/api/users` | Admin | List team accounts |
| POST | `/api/users` | Admin | Create an Admin or Developer |
| PATCH | `/api/users/:id/role` | Admin | Update role or account status |
| DELETE | `/api/users/:id` | Admin | Delete a user account |

### Dashboard & Issue Management

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| GET | `/api/dashboard/stats` | Authenticated | Retrieve dashboard statistics |
| GET | `/api/issues` | Authenticated | List, filter, sort, and paginate issues |
| GET | `/api/issues/:id` | Authenticated | Retrieve issue details and activity |
| POST | `/api/issues` | Authenticated | Create an issue |
| PUT | `/api/issues/:id` | Authenticated | Update issue fields |
| PATCH | `/api/issues/:id/status` | Authenticated | Change issue status |
| DELETE | `/api/issues/:id` | Admin | Delete an issue and record its audit event |

### Issue List Query Parameters

- `page` — Page number (default: 1).
- `limit` — Items per page (default: 12, maximum: 50).
- `search` — Search title, description, and issue key.
- `status` — Filter by workflow status.
- `priority` — Filter by priority.
- `category` — Filter by issue category.
- `assignee` — Filter by assigned user.
- `sort` — `newest`, `oldest`, `priority_desc`, `priority_asc`, or `updated`.

---

## 8. Setup & Installation Instructions

### Prerequisites

- Node.js 20 or later.
- npm 10 or later.
- MongoDB Atlas cluster or local MongoDB instance.

### Clone the Repository

```bash
git clone https://github.com/Mano-grd/devtrack-mern-issue-tracker.git
cd devtrack-mern-issue-tracker
```

### Install Dependencies

For the root workspace:

```bash
npm install
```

Alternatively, install the frontend and backend separately:

```bash
cd server
npm install

cd ../client
npm install
```

### Configure Environment Variables

Copy the relevant `.env.example` files into `.env` files and provide your own local configuration.

Do not commit `.env` files or real credentials.

### Optional Sample Data

Ensure `MONGODB_URI` is configured before running the seed script.

```bash
npm run seed
```

To reset existing issue data and seed again:

```bash
cd server
npm run seed -- --reset
```

---

## 9. Environment Variable Configuration

### Root `.env`

| Variable | Description |
| :--- | :--- |
| `PORT` | Unified application port |
| `NODE_ENV` | Runtime environment |
| `MONGODB_URI` | MongoDB connection URI |
| `CORS_ORIGIN` | Allowed frontend origins |
| `JWT_SECRET` | JWT signing secret |
| `JWT_EXPIRES_IN` | JWT token lifetime |
| `BCRYPT_ROUNDS` | Password hashing cost factor |
| `VITE_API_BASE_URL` | Frontend API base path |

Example placeholders:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://<username>:<password>@<host>/<database>
CORS_ORIGIN=http://localhost:3000
JWT_SECRET=<your-strong-random-secret>
JWT_EXPIRES_IN=7d
BCRYPT_ROUNDS=10
VITE_API_BASE_URL=/api
```

### Standalone Server

The standalone server uses `server/.env` with its own port and allowed frontend origin.

### Standalone Client

The client uses `client/.env` for `VITE_API_BASE_URL`. The Vite development server proxies API requests to the backend.

### Initial Admin Setup

1. Start the application and open `/login`.
2. If no Admin exists, the initial Admin setup option becomes available.
3. Create the first Admin account.
4. The one-time bootstrap process locks after the first Admin is created.
5. Developers can register through the registration flow.
6. Administrators can manage accounts through **Users & Roles**.

---

## 10. Commands to Run Frontend & Backend

### Separate Backend & Frontend

**Terminal 1 — Backend**

```bash
cd server
npm run dev
```

Backend address:

```text
http://localhost:5000
```

**Terminal 2 — Frontend**

```bash
cd client
npm run dev
```

Frontend address:

```text
http://localhost:5173
```

### Unified Full-Stack Server

```bash
npm run dev
```

Build the frontend:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

---

## 11. Testing Instructions

DevTrack uses Vitest for automated tests, Supertest for backend API testing, React Testing Library for frontend workflows, and MongoDB Memory Server for isolated database tests.

### Run Automated Tests

```bash
npm test
```

### Run Live MongoDB Integration Tests

```bash
npm run test:live
```

Live integration tests require the appropriate database configuration and credentials.

### Run Build and Lint Checks

```bash
npm run lint
npm run build
```

Tests can also be run independently inside the `server/` and `client/` directories.

---

## 12. QA Verification Results

The following results were reported during the project's QA verification process.

| Check | Command / Tool | Reported Result |
| :--- | :--- | :--- |
| Automated Test Suite | `npm test` | 27 / 27 passed during the reported QA run |
| Live MongoDB Integration | `npm run test:live` | 3 / 3 passed during the reported QA run |
| Production Build | `npm run build` | Passed |
| Type Check / Lint | `npm run lint` | Passed |
| Browser Workflow Testing | Playwright Chromium | 10 / 10 workflows passed during the reported QA run |

The reported checks covered issue operations, validation, authentication, role-based access, frontend workflows, database connectivity, and security-related behavior.

**Note:** These are results from the reported QA runs, not a claim that every test was rerun after every subsequent code change. The live integration suite is separate from the default automated test command.

---

## 13. Known Limitations

- **In-Memory JWT Sessions:** Access tokens are stored in React memory. Refreshing the browser tab requires signing in again.
- **Single-Node Rate Limiting:** The default rate limiter uses an in-memory store. Multi-instance deployments should use a shared store such as Redis.
- **No Email Password Reset:** Self-service password reset through email is not implemented.
- **Audit Trail Retention:** Deleting an issue preserves its activity records so deletion history remains available.
- **No WebSocket Updates:** Real-time push updates are not configured. Pages refresh their data through navigation and explicit refresh actions.
- **Frontend and Backend Test Separation:** Component tests use mocked API services, so they do not independently verify every real frontend/backend HTTP interaction.

---

## 14. Screenshots & Demonstration Instructions

Screenshots can be added to `docs/screenshots/` to demonstrate the application.

Suggested screenshots:

- `dashboard.png` — Dashboard metrics, issue distribution, and recent activity.
- `create-issue.png` — Create Issue form and validation.
- `issue-details.png` — Issue details, status controls, and activity history.
- `all-issues.png` — Search, filters, and issue table.
- `mongodb-status.png` — Settings page showing database connection status.
- `testing-results.png` — Terminal output from automated tests.

Only include genuine screenshots captured from the running application. Do not use fabricated UI or test-result images.

---

## 15. Code0 AI Development Experience

Code0 was used through its VS Code extension to assist with codebase analysis, security assessment, and test coverage review. The following activities document the actual Code0-assisted work performed during development.

### Activity 1: Backend Architecture Review

**Tool Used:** Code0 VS Code Extension, GitHub Copilot CLI, Visual Studio Code.

**Objective:** Understand the backend architecture, request flow, and responsibilities of the major application components.

**Scope of Review:**
- Express application entrypoints and middleware.
- API routes and controllers.
- Service-layer responsibilities.
- Mongoose models and database connection.
- Authentication and authorization flow.
- Error handling and database availability checks.

**How Code0 Assisted:**
- Analyzed the relationship between routes, controllers, services, and models.
- Explained the request flow from incoming API requests to MongoDB operations.
- Identified architectural strengths and possible improvement areas.
- Highlighted considerations involving database transactions, JWT lifecycle, rate limiting, and graceful shutdown.

**Outcome:** Improved understanding of the backend architecture and identified areas for potential future improvements. This was a read-only architecture review.

### Activity 2: Security Vulnerability Assessment

**Tool Used:** Code0 VS Code Extension.

**Objective:** Identify potential security weaknesses in authentication, authorization, account management, and API protection.

**Scope of Review:**
- JWT secret configuration and token verification.
- Password handling and authentication.
- Initial Admin bootstrap process.
- Role-based access control.
- CORS configuration.
- Rate limiting.
- Database error responses.
- Activity audit logging.

**How Code0 Assisted:**
- Identified a potential race condition in concurrent initial Admin bootstrap requests.
- Highlighted the need to enforce a strong JWT secret in production.
- Identified concurrency concerns around protecting the final active Admin account.
- Reviewed limitations of process-local rate limiting.
- Highlighted possible information exposure in database error responses.
- Identified consistency risks when issue operations and activity records are written separately.

**Outcome:** The assessment provided prioritized security findings. Follow-up development work addressed selected findings, including the Admin bootstrap concurrency protection and production JWT secret validation, with regression tests added for those changes. Other recommendations were retained as potential future improvements.

### Activity 3: Test Coverage Review

**Tool Used:** Code0 VS Code Extension.

**Objective:** Review the existing automated test files and Vitest configuration to identify gaps in backend, frontend, database, and integration testing.

**Scope of Review:**
- Root and server Vitest configurations.
- Backend issue API tests.
- Authentication and authorization tests.
- Admin concurrency tests.
- Frontend workflow tests.
- Optional live MongoDB integration tests.

**How Code0 Assisted:**
- Reviewed existing test coverage for issue CRUD, validation, filtering, pagination, authentication, authorization, and frontend workflows.
- Identified missing tests for MongoDB transaction rollback and concurrent issue-key generation.
- Recommended HTTP-level tests for protecting the final active Admin account.
- Identified gaps in production JWT configuration and concurrent user-registration testing.
- Recommended additional frontend authentication, API failure-state, and frontend/backend contract tests.
- Highlighted that optional live integration tests should clearly report when required credentials are unavailable.

**Outcome:** Code0 produced a prioritized list of high-, medium-, and low-priority test gaps, along with suggested test cases to improve reliability and regression coverage.

**Approach:** This was a read-only review of test files and Vitest configuration. The test suites were not executed during this particular review, and the suggested additional tests were not claimed as implemented.

---

## Author

**Project:** DevTrack — Issue Tracking & Bug Management System  
**Organization:** Frigga Cloud Labs — Engineering Assessment  
**Repository:** https://github.com/Mano-grd/devtrack-mern-issue-tracker

