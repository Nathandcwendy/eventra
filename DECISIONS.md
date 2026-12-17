# Eventra — Architecture & Project Decision Log

> **How to use this file:** Every major stack, architecture, database, API, UI, and deployment decision must be discussed with the developer (one question at a time, with recommended options and trade-offs) and logged here **before** implementing the corresponding phase. Once recorded as `Approved`, all agents must follow these choices consistently unless explicitly revised here.

## Decision Gates Overview

| Gate | Focus Area | Status |
| :--- | :--- | :--- |
| **Gate 1** | Stack & Tooling Foundation (Language, Styling, Backend, ORM/DB Driver, Validation, Linting, Testing, Repo Layout) | `Approved` |
| **Gate 2** | Domain Scope, Roles & Business Rules (MVP vs. Stretch, Ticket Inventory, Reservation & Cancellation Rules) | `Approved` |
| **Gate 3** | MySQL Database Schema & Models (Tables, Columns, Keys, Constraints, Indexes, Transactions) | `Approved` |
| **Gate 4** | REST API Contract & Security (Routes, JSON Envelopes, Error Format, JWT/Auth Flow, Pagination/Filtering) | `Approved` |
| **Gate 5** | Frontend Architecture & UX (Pages, Routing, Component Structure, State/API Client, Responsive & UI States) | `Approved` |
| **Gate 6** | Verification, Documentation & Deployment (Critical Automated Tests, Postman Plan, Hosting, Env Vars) | `Approved` |

---

## Pre-Agreed Project Foundations

### ADR-000: Project Identity, Governance & Build Order
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Application name: **Eventra** (TECH4YOUTH Capstone Project 5 — Event Management & Ticket Booking System).
  - Governance model: Phase-by-phase decision gates recorded in `DECISIONS.md`; developer approval required before coding each phase.
  - Stack policy: Handbook core (**React**, **Node.js/Express**, **MySQL**) as safe default, with opt-in modern tooling (e.g., TypeScript, Tailwind CSS, Drizzle ORM) evaluated transparently with trade-offs.
  - Build order: **Contract-first / Bottom-up** (Schema → Backend API → Frontend).
  - Commenting style: **Structured intent & flow comments** (file headers, JSDoc on exports, inline "why" comments on non-obvious logic).
  - Maintainability level: **Pragmatic production standards** (layered backend, feature-organised frontend, centralized error handling, schema validation, ESLint + Prettier, targeted automated tests on critical flows).
- **Rationale:** Ensures full capstone grading alignment while keeping the developer actively in control and producing a codebase that is easy to understand, debug, and maintain independently.

---

## Pending Decisions (To Be Completed via Decision Gates)

### Gate 1 — Stack & Tooling Foundation (`Approved`)
- [x] Language: TypeScript vs. JavaScript (frontend & backend) — **TypeScript (ADR-001)**
- [x] Frontend build tool & styling: Vite + Tailwind CSS vs. CSS Modules / plain CSS — **Vite + Tailwind CSS (ADR-002)**
- [x] Backend framework: Express.js (handbook default) vs. alternative — **Express.js with TypeScript (ADR-003)**
- [x] Database access layer: Drizzle ORM vs. Prisma vs. Sequelize vs. direct `mysql2` — **Drizzle ORM over `mysql2` (ADR-004)**
- [x] Validation library (e.g., Zod) & error handling utilities — **Zod + typed `AppError` hierarchy & central Express error middleware (ADR-005)**
- [x] Linting, formatting & testing stack (ESLint, Prettier, Vitest/Jest + Supertest) — **ESLint + Prettier + Vitest + Supertest (ADR-006)**
- [x] Repository folder layout (e.g., `frontend/` + `backend/` vs. `client/` + `server/`) — **Standalone `frontend/` + `backend/` packages, no root workspaces (ADR-007)**

### Gate 2 — Domain Scope & Business Rules (`Approved`)
- [x] Final user roles & permissions (Attendee, Organiser, optional Admin) — **Three roles: `attendee`, `organiser`, and `admin` (ADR-008)**
- [x] Event publishing workflow (draft vs. published vs. cancelled) — **Four statuses (`draft`, `published`, `cancelled`, `completed`) with time-aware completion & booking-safe delete (ADR-009)**
- [x] Ticket types, reservation limits, cancellation/refund policy, and optional ticket sharing/transfer scope — **Instant confirmed reservations, 1–10 ticket limit, pre-event cancellation, organiser check-in; no payment gateway/transfer in MVP (ADR-010)**
- [x] Banner image handling (URL vs. file upload / cloud storage) — **Hybrid: validated image URL + optional Cloudinary file upload (ADR-011)**

### Gate 3 — MySQL Database Schema & Models (`Approved`)
- [x] Approve tables (`users`, `organiser_profiles`, `categories`, `events`, `event_categories`, `ticket_types`, `reservations`) — **7-table normalised design with M:N `event_categories` (ADR-013)**
- [x] Approve columns, constraints, indexes, foreign keys, and transaction boundaries — **Approved with random 6-digit `AUTO_INCREMENT` offsets per sensitive table (ADR-014)**

### Gate 4 — REST API Contract & Security (`Approved`)
- [x] Approve API prefix, endpoint map, and request/response JSON shapes — **Full `/api/v1` endpoint map approved across Auth, Organiser Profiles, Categories, Events, Ticket Types, Reservations, Admin & Uploads (ADR-017)**
- [x] Approve standard error response envelope and status codes — **`/api/v1` prefix, `{ data, meta? }` / `{ error }` envelopes, standard HTTP status codes, and page-based pagination (ADR-016)**
- [x] Approve JWT storage/expiry strategy and role-authorization middleware — **Bearer JWT (`24h` expiry) + `requireAuth`, `requireRole`, and service-layer ownership checks (ADR-015)**

### Gate 5 — Frontend Architecture & UX (`Approved`)
- [x] Approve sitemap/routes and protected route guards — **Full public, attendee, organiser, and admin sitemap with `RequireAuth`, `GuestOnly`, and `RequireRole` guards (ADR-020)**
- [x] Approve component architecture, API client, and state management approach — **Axios + TanStack Query + `AuthContext` with feature-organised modules (ADR-018)**
- [x] Approve design system/theme, responsive breakpoints, and loading/empty/error patterns — **Custom OKLCH light/dark theme (terracotta primary, slate/navy surfaces, Inter/Source Serif 4/JetBrains Mono) + `shadcn/ui` + Tailwind CSS v4 + `lucide-react` (ADR-019)**

### Gate 6 — Verification, Documentation & Deployment (`Approved`)
- [x] Approve critical automated test cases & Postman test collection — **14 backend MySQL/Supertest tests + 3 frontend Vitest tests + importable Postman collection (`docs/Eventra.postman_collection.json`) (ADR-022)**
- [x] Approve hosting platforms for frontend, backend, and MySQL database — **Railway all-in-one (Frontend + Backend + Managed MySQL) (ADR-021)**
- [x] Finalize README, API docs, screenshots, and presentation checklist — **Root `README.md`, `docs/DEPLOYMENT.md`, `docs/PRESENTATION_CHECKLIST.md`, Railway configs, and optional `db:seed:demo` script (ADR-022)**

---

### ADR-001: Programming Language (TypeScript Across Frontend & Backend)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **TypeScript** across both the frontend and backend.
- **Alternatives Considered:** JavaScript (ES Modules) across both frontend and backend; Hybrid (TypeScript frontend + JavaScript backend).
- **Rationale & Trade-offs:** Provides compile-time type safety across React components, Express routes/services, and database models, improving long-term solo maintainability and refactoring confidence. Adds minimal `tsconfig` setup overhead while remaining 100% compliant with the TECH4YOUTH React/Express/MySQL handbook requirements.

---

### ADR-002: Frontend Build Tool & Styling (Vite + Tailwind CSS)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Vite** (React + TypeScript) for frontend bundling/dev server and **Tailwind CSS** for styling, alongside React Router for client-side routing.
- **Alternatives Considered:** Vite + CSS Modules; Vite + Plain Global CSS.
- **Rationale & Trade-offs:** Vite offers fast dev startup and clean production builds; Tailwind CSS speeds up building responsive attendee and organiser views with consistent design tokens and avoids CSS selector collisions. Compiles to standard CSS3 and fully aligns with TECH4YOUTH capstone UI/UX & responsiveness grading criteria.

---

### ADR-003: Backend Framework (Express.js with TypeScript)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Express.js** with TypeScript on Node.js, organized into a clean layered architecture (`routes → middleware → controllers → services → repositories`).
- **Alternatives Considered:** Fastify; NestJS (Express adapter).
- **Rationale & Trade-offs:** Directly fulfills the TECH4YOUTH capstone rubric requirement (20% Node.js & Express backend), keeps request/middleware flow transparent and easy to debug or explain live, and avoids unnecessary framework abstraction overhead.

---

### ADR-004: MySQL Database Access Layer (Drizzle ORM over `mysql2`)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Drizzle ORM** (`drizzle-orm/mysql2`) on top of `mysql2`, with `drizzle-kit` for SQL migrations.
- **Alternatives Considered:** Direct `mysql2` (raw parameterised SQL); Prisma ORM; Sequelize.
- **Rationale & Trade-offs:** Provides full TypeScript safety, automatic parameterised queries, explicit SQL-like query builders (`innerJoin`, `where`, `transaction`, `forUpdate()`), and inspectable `.sql` migrations. Keeps relational queries transparent so equivalent raw MySQL SQL remains easy to write and explain during capstone evaluation.

---

### ADR-005: Validation & Error Handling (Zod + Typed `AppError` Hierarchy)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **Zod** for request validation (`body`, `query`, `params`), fail-fast startup environment validation, and frontend form validation; pair with a typed `AppError` class hierarchy (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) handled by a single centralized Express error middleware.
- **Alternatives Considered:** Joi (backend) + custom frontend validation; `express-validator` + HTML5/custom frontend validation.
- **Rationale & Trade-offs:** Provides single-source-of-truth schemas with automatic TypeScript inference (`z.infer`), handles nested payloads cleanly (e.g., events + ticket tiers), and guarantees consistent, leak-free JSON error responses across the API.

---

### ADR-006: Linting, Formatting & Testing Stack (ESLint, Prettier, Vitest + Supertest)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **ESLint** (`typescript-eslint`, React hooks rules) + **Prettier** for consistent code quality and formatting, and **Vitest** (+ **Supertest** for backend HTTP integration tests) alongside Postman verification.
- **Alternatives Considered:** ESLint + Prettier + Jest (`ts-jest`) + Supertest; Biome + Vitest + Supertest.
- **Rationale & Trade-offs:** Vitest works natively with TypeScript, ESM, and Vite without extra transform boilerplate, sharing one fast test runner across frontend and backend. ESLint + Prettier enforces consistent style and catches React/TS bugs early.

---

### ADR-007: Repository Folder Layout (Standalone `frontend/` & `backend/` Packages)
- **Gate:** Gate 1
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Structure the repository with completely independent `frontend/` and `backend/` npm packages (no root workspaces), plus a `docs/` directory for capstone deliverables (ERD, API specs, Postman collection).
- **Alternatives Considered:** `frontend/` + `backend/` with root npm workspaces; `client/` + `server/` + `shared/` monorepo.
- **Rationale & Trade-offs:** Eliminates workspace dependency hoisting surprises and keeps independent cloud deployment (e.g., Vercel for `frontend/`, Render/Railway for `backend/`) completely self-contained. Trade-off is running `npm install`/lint/test inside each folder separately, which is simple and transparent to maintain.

---

### ADR-008: User Roles & Permissions (`attendee`, `organiser`, `admin`)
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Support three roles in RBAC:
  - `attendee`: browse/filter published events, reserve tickets, and view/manage own bookings.
  - `organiser`: manage own organiser profile, create/edit/publish/unpublish/delete **only their own** events and ticket tiers, view/manage attendee lists & bookings for **only their own** events, and reserve tickets for other events.
  - `admin`: manage global event categories, moderate/unpublish/cancel any event, and view platform-wide summary metrics. Public registration allows only `attendee` or `organiser` (admins are provisioned via database seed/CLI, never self-registered).
- **Alternatives Considered:** Two roles (`attendee` + `organiser`) with shared booking capability; Two strictly separated roles.
- **Rationale & Trade-offs:** Covers all Project 5 core requirements plus adds realistic platform governance (category management and event moderation) while keeping security tight (no public admin signup, strict ownership enforcement on organiser actions). Adds a focused set of admin endpoints and UI views to maintain and test.

---

### ADR-009: Event Publishing Workflow & Deletion Rules (4 Statuses + Time-Aware Completion)
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Store four event statuses in MySQL: `draft`, `published`, `cancelled`, and `completed`:
  - New events start as `draft` (visible only to owning organiser and admins; not bookable).
  - `draft → published` requires at least one configured ticket type.
  - `published → draft` (unpublish) is allowed only when the event has **zero active reservations**.
  - `published → cancelled` is allowed at any time by the owning organiser or admin (blocks new bookings and cancels active reservations while preserving booking history).
  - `published → completed` can be triggered manually by the owning organiser/admin (e.g., ending an event early), **and** any `published` event whose `end_time < NOW()` is automatically treated and exposed by the API as `completed` (blocking new bookings without needing a background cron worker).
  - Hard-deleting an event is permitted only when it has **zero reservations**; events with bookings must be cancelled instead to protect attendee history and MySQL referential integrity.
- **Alternatives Considered:** Three stored statuses (`draft`, `published`, `cancelled`) with derived `completed`; Two statuses (`draft`, `published`) with cascade delete; Four statuses with a scheduled background cron job.
- **Rationale & Trade-offs:** Supports explicit manual completion alongside real-time accuracy after `end_time` with zero background-job deployment complexity, while keeping attendee booking history safe from accidental deletion.

---

### ADR-010: Ticket Reservations, Limits & Cancellation Rules
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Events support multiple ticket tiers (free `0.00` or paid) with `price`, `total_quantity`, and `available_quantity`.
  - Reserving tickets immediately creates a `confirmed` reservation with a unique booking reference (e.g., `EVT-XXXXXX`) inside a MySQL transaction using row-level locking (`SELECT ... FOR UPDATE`) to prevent overselling.
  - Per-reservation quantity is bounded (`1` to `10` tickets per booking), and `unit_price` / `total_amount` are snapshotted at booking time so later price edits do not alter historical bookings.
  - Attendees, the owning organiser, or admins may cancel a `confirmed` reservation any time before `event.start_time`; cancellation runs inside a MySQL transaction to mark the booking `cancelled` and atomically restore `available_quantity`.
  - Organisers can view attendee lists, cancel bookings, and mark reservations `checked_in` for their own events.
  - External payment gateways and peer-to-peer ticket transfers are out of MVP scope.
- **Alternatives Considered:** Adding peer-to-peer ticket transfers in MVP; Two-step pending-hold checkout with hold expiration.
- **Rationale & Trade-offs:** Prioritizes bulletproof atomic inventory control, clean price/history integrity, and testable concurrency guards without unnecessary payment webhook or hold-expiry complexity.

---

### ADR-011: Event Banner Image Handling (Hybrid URL + Cloudinary File Upload)
- **Gate:** Gate 2
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Support **both** banner input modes feeding a single `banner_image_url` column (with a built-in frontend fallback banner when omitted):
  1. **Validated Image URL:** Organisers can provide an `https://` image URL directly (validated via Zod).
  2. **Cloudinary File Upload:** Organisers can upload an image file (`multipart/form-data`, validated for image MIME types JPG/PNG/WebP and max 5 MB via `multer` memory storage) to a dedicated upload endpoint that stores it in **Cloudinary** and returns the hosted HTTPS URL.
  - Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) remain optional in local dev/tests so JSON URL flows and automated tests run cleanly without external network dependencies; calling the upload endpoint without Cloudinary configured returns a clear configuration error.
- **Alternatives Considered:** Image URL only; Cloudinary file upload only; Local disk upload via Multer.
- **Rationale & Trade-offs:** Gives organisers a polished file-upload UX that persists safely across free-tier cloud redeploys, while keeping Postman JSON testing and local development frictionless. Cloudinary will be documented as a third-party service in `README.md`.

---

### ADR-012: MySQL Primary Key Strategy (`BIGINT UNSIGNED AUTO_INCREMENT` with Non-1 Offsets)
- **Gate:** Gate 3
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use `BIGINT UNSIGNED AUTO_INCREMENT` primary keys across all MySQL InnoDB tables, with distinct random 6-digit starting `AUTO_INCREMENT` offsets (`100000`–`999999`) set in migration for core/sensitive tables (`users`, `organiser_profiles`, `events`, `ticket_types`, `reservations`), paired with random non-guessable public `booking_reference` codes (e.g., `EVT-9K4M2P`) on `reservations` and unique `slug` identifiers on `categories`.
- **Alternatives Considered:** UUIDv4 (`CHAR(36)`) primary keys; UUIDv7 / `BINARY(16)` primary keys.
- **Rationale & Trade-offs:** Preserves InnoDB clustered-index performance, compact 8-byte foreign keys, and clean SQL readability for live evaluation, while avoiding obvious low-number counts (`1`, `2`, `3`) on sensitive tables. Paired with strict ownership/role authorization checks and random `booking_reference` strings so record access never relies on ID obscurity.

---

### ADR-013: Relational Table Structure (7 Normalised Tables with M:N `event_categories`)
- **Gate:** Gate 3
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Model Eventra across 7 normalised MySQL tables: `users`, `organiser_profiles` (1:1 with `users`), `categories`, `events` (1:N from `users`), `event_categories` (M:N join table between `events` and `categories`), `ticket_types` (1:N from `events`), and `reservations` (1:N from `users`, `events`, and `ticket_types`).
- **Alternatives Considered:** 6 tables with single `events.category_id` FK (1:N); 8 tables adding freeform `tags` + `event_tags`.
- **Rationale & Trade-offs:** Cleanly demonstrates 1:1, 1:N, and explicit M:N relationships for capstone MySQL assessment while supporting multi-category events without freeform tag-moderation overhead.

---

### ADR-014: Full MySQL Schema Blueprint, Constraints, Indexes & Transaction Boundaries
- **Gate:** Gate 3
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Approve all columns, data types, foreign keys (`ON DELETE RESTRICT` protecting booked events, ticket types, categories in use, and users with records), `CHECK` constraints (`end_time > start_time`, `price >= 0`, `total_quantity >= 1`, `available_quantity <= total_quantity`, `quantity BETWEEN 1 AND 10`), composite & lookup indexes, distinct random 6-digit `AUTO_INCREMENT` offsets on sensitive tables (`users`, `organiser_profiles`, `events`, `ticket_types`, `reservations`), and four InnoDB transaction boundaries (ticket reservation with `FOR UPDATE`, reservation cancellation, event cancellation, and ticket tier capacity updates).
- **Alternatives Considered:** Fixed `100001` starting offset; omitting DB-level `CHECK` constraints; cascade deleting booked events.
- **Rationale & Trade-offs:** Enforces data integrity at both the database and service layers, prevents overselling under concurrent bookings, protects historical booking records, and avoids obvious starting counts on sensitive tables.

---

### ADR-015: JWT Authentication, Transport & Role-Authorization Strategy
- **Gate:** Gate 4
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use signed JWT access tokens (`JWT_EXPIRES_IN=1d` / `24h` default) transported via `Authorization: Bearer <token>` headers:
  - `POST /auth/register` and `POST /auth/login` return `{ user, token }` (never exposing `passwordHash`).
  - `requireAuth` middleware verifies the Bearer token and attaches `req.user = { id, email, role }`.
  - `optionalAuth` middleware parses valid tokens when present without rejecting unauthenticated public requests (useful for draft/owner visibility).
  - `requireRole(...roles)` enforces role-based access (`attendee`, `organiser`, `admin`), while service-layer guards enforce strict ownership (`event.organiserId === req.user.id` unless `admin`).
  - Frontend persists the auth token in `localStorage` and attaches it automatically in the centralized API client.
- **Alternatives Considered:** `HttpOnly` cookie JWT; Short-lived access token + DB-backed refresh token rotation.
- **Rationale & Trade-offs:** Avoids cross-domain third-party cookie deployment pitfalls between separate frontend/backend hosts (e.g., Vercel + Render), works cleanly in Postman and Supertest, and remains easy to upgrade to refresh tokens later if needed.

---

### ADR-016: API Prefix, JSON Envelopes & Page-Based Pagination
- **Gate:** Gate 4
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Prefix all domain REST routes under `/api/v1` using `kebab-case` paths (`/health` remains at root).
  - Return `{ data }` for single-resource responses (`200`/`201`) and `{ data, meta: { page, limit, total, totalPages } }` for paginated collections (`?page=1&limit=12`, max `50`).
  - Return `{ error: { code, message, details? } }` for all errors via the centralized Express error middleware with standard HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`, `503`).
- **Alternatives Considered:** Unversioned `/api` with unwrapped single objects; Cursor-based pagination.
- **Rationale & Trade-offs:** Provides a predictable contract for the frontend API client, Postman tests, and Supertest assertions, and pairs directly with MySQL `ORDER BY ... LIMIT ... OFFSET` queries.

---

### ADR-017: REST API Endpoint Map & Access Control Matrix
- **Gate:** Gate 4
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Implement the complete `/api/v1` REST API across 8 domains:
  - `/api/v1/auth` (`register`, `login`, `me` GET/PATCH)
  - `/api/v1/organiser-profile` (`GET`, `PUT` with attendee→organiser upgrade) and `/api/v1/organisers/:id`
  - `/api/v1/categories` (public list with published counts; `admin` create/update/delete)
  - `/api/v1/events` (public search/filter/sort/pagination, `/mine`, `/:id`, create/edit/status/delete with strict ownership)
  - `/api/v1/events/:eventId/ticket-types` (list, create, update with transactional capacity check, delete)
  - `/api/v1/reservations` (transactional `FOR UPDATE` booking, `/mine`, `/:id`, `/:id/cancel`) and `/api/v1/events/:eventId/reservations` (organiser attendee list + aggregates + `/:reservationId/check-in`)
  - `/api/v1/admin` (`/overview` aggregates, `/events` moderation list)
  - `/api/v1/uploads/banner` (`organiser | admin` Cloudinary image upload)
- **Alternatives Considered:** Separate GraphQL endpoint; omitting admin moderation endpoints.
- **Rationale & Trade-offs:** Maps cleanly onto the 7 normalised MySQL tables, enforces ownership and RBAC on every mutating route, and covers all Project 5 core + approved admin/upload requirements.

---

### ADR-018: Frontend API Client & State Management (Axios + TanStack Query + AuthContext)
- **Gate:** Gate 5
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:**
  - Use **Axios** (`frontend/src/lib/apiClient.ts`) configured with `VITE_API_BASE_URL` and request/response interceptors to attach `Authorization: Bearer <token>`, handle `multipart/form-data` banner uploads, and normalize `{ error }` payloads into typed `ApiError` objects.
  - Use **TanStack Query** (`@tanstack/react-query`) for server-state fetching, caching, loading/error states, and automatic query invalidation after mutations (booking, cancellation, publishing, check-in, category CRUD).
  - Use React **`AuthContext`** (persisting the Bearer token in `localStorage` per ADR-015) for client authentication state (`user`, `organiserProfile`, `login`, `register`, `logout`, `refreshMe`).
  - Organise code by feature (`src/features/{auth,events,reservations,organiser,admin}/`) with shared primitives in `src/components/ui/`.
- **Alternatives Considered:** Native `fetch` + feature hooks; Axios + Redux Toolkit.
- **Rationale & Trade-offs:** Gives clean, declarative loading/error/refetch states and automatic cache synchronization across attendee, organiser, and admin dashboards without Redux boilerplate.

---

### ADR-019: Frontend Design System & UI Library (Custom OKLCH Theme + shadcn/ui + Tailwind CSS v4)
- **Gate:** Gate 5
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Use **shadcn/ui** components (Radix UI primitives + `class-variance-authority` + `clsx` + `tailwind-merge`) styled with **Tailwind CSS v4** and `lucide-react` icons, powered by the developer's custom OKLCH light & dark theme (`--primary: oklch(0.6397 0.1720 36.4421)`, crisp light slate canvas, deep twilight dark mode, Inter / Source Serif 4 / JetBrains Mono fonts, `0.75rem` base radius) with a light/dark mode toggle stored in `localStorage`. Every data-driven view explicitly renders loading skeletons, empty/no-results states, and error alerts across mobile, tablet, and desktop breakpoints.
- **Alternatives Considered:** Custom light Tailwind primitives without Radix; Dark-only nightlife theme.
- **Rationale & Trade-offs:** Combines accessible Radix-backed UI primitives with a cohesive custom brand palette (both light and dark themes) and clean, maintainable component source files inside `frontend/src/components/ui/`.

---

### ADR-020: Frontend Sitemap & Role-Protected Route Guards
- **Gate:** Gate 5
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Implement the full React Router v7 sitemap with declarative route guards:
  - Public: `/` (Event Discovery), `/events/:id` (Event Detail & Booking), `/organisers/:id` (Public Organiser Profile), `*` (404).
  - Guest-only (`GuestOnly`): `/login`, `/register`.
  - Authenticated (`RequireAuth`): `/bookings` (My Bookings), `/account` (Account Settings & Become Organiser).
  - Organiser (`RequireRole('organiser', 'admin')`): `/organiser` (Dashboard), `/organiser/events/new` (Create Event), `/organiser/events/:id/edit` (Edit Event & Ticket Tiers), `/organiser/events/:id/attendees` (Attendee List & Check-In), `/organiser/profile` (Organiser Profile Editor).
  - Admin (`RequireRole('admin')`): `/admin` (Platform Overview, Category CRUD & Event Moderation).
- **Alternatives Considered:** Combined modal-only organiser workflows; omitting dedicated admin console route.
- **Rationale & Trade-offs:** Gives every user role a clean, URL-addressable workflow matching `/api/v1` permissions with clear loading, empty, and error states across mobile, tablet, and desktop viewports.

---

### ADR-021: Deployment & Hosting Stack (Railway All-in-One)
- **Gate:** Gate 6
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Deploy Eventra as a single **Railway** project containing:
  1. **MySQL** (Railway managed MySQL service)
  2. **Backend (`backend/`)** and **Frontend (`frontend/`)** — supporting both the 3-service split (`backend/railway.json` + `frontend/railway.json`) **and** a **combined single-service deployment addendum** (root `Dockerfile` + root `railway.json`) where Express serves `/api/v1/*`, `/health`, and the prebuilt Vite SPA from `FRONTEND_DIST_DIR` on one Railway app service alongside Railway MySQL.
- **Addendum Rationale (2026-12-17):** Railway's Free Plan caps workspaces at 5 services total (3 already occupied by another project + Eventra MySQL + Eventra app = 5). Serving the built `frontend/dist` SPA from Express when `FRONTEND_DIST_DIR` is set keeps `frontend/` and `backend/` 100% standalone packages (preserving ADR-007) while delivering a live, same-origin full-stack deployment within Railway's Free Plan.
- **Alternatives Considered:** Vercel + Render + Aiven/TiDB Cloud; Netlify + Fly.io + Managed MySQL; Upgrading Railway plan for 6+ services.
- **Rationale & Trade-offs:** Keeps database, API, frontend, environment variables, logs, and private MySQL networking under one unified Railway project while preserving independent `frontend/` and `backend/` deploy roots (ADR-007).

---

### ADR-022: Verification Suite, Capstone Deliverables & Optional Demo Seed
- **Gate:** Gate 6
- **Date:** 2026-12-17
- **Status:** `Approved`
- **Decision:** Package the complete TECH4YOUTH capstone deliverables alongside automated verification:
  - **Automated Verification:** 14 backend MySQL/Supertest integration tests (including concurrent `SELECT ... FOR UPDATE` oversell protection, atomic cancellations, RBAC/ownership, draft visibility, and upload validation) + 3 frontend Vitest UI tests.
  - **Postman Collection:** Importable `docs/Eventra.postman_collection.json` with automated Postman assertions and chained collection variables covering happy paths and `401`/`403`/`409` guards.
  - **Documentation:** Root `README.md` (proposal, architecture, stack, third-party acknowledgments, `.env` setup, screenshots & live URL sections), `docs/ERD.md`, `docs/API.md`, `docs/DEPLOYMENT.md`, and `docs/PRESENTATION_CHECKLIST.md`.
  - **Deployment Configs:** `backend/railway.json` (idempotent migrate + seed + start) and `frontend/railway.json` + zero-dependency `frontend/scripts/serve-spa.mjs` for SPA history fallback on Railway.
  - **Optional Demo Seed:** Separate idempotent `npm run db:seed:demo` script populating demo organisers, attendee, realistic upcoming/past events, ticket tiers, and sample reservations without cluttering production `db:seed`.
- **Alternatives Considered:** Deliverables without `db:seed:demo`; Minimal `README.md` + Postman only.
- **Rationale & Trade-offs:** Satisfies every capstone grading deliverable cleanly while keeping production seeding strictly minimal and demo/screenshot setup one command away.

---

## Decision Record Template

Copy this template whenever a new decision is approved:

```markdown
### ADR-XXX: <Short Decision Title>
- **Gate:** Gate N
- **Date:** YYYY-MM-DD
- **Status:** `Approved`
- **Decision:** <What we chose>
- **Alternatives Considered:** <Other options weighed>
- **Rationale & Trade-offs:** <Why this choice fits maintainability, scope, and handbook compliance>
```
