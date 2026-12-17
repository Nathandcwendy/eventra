# Eventra — Architecture & Project Decision Log

> **How to use this file:** Every major stack, architecture, database, API, UI, and deployment decision must be discussed with the developer (one question at a time, with recommended options and trade-offs) and logged here **before** implementing the corresponding phase. Once recorded as `Approved`, all agents must follow these choices consistently unless explicitly revised here.

## Decision Gates Overview

| Gate | Focus Area | Status |
| :--- | :--- | :--- |
| **Gate 1** | Stack & Tooling Foundation (Language, Styling, Backend, ORM/DB Driver, Validation, Linting, Testing, Repo Layout) | `Approved` |
| **Gate 2** | Domain Scope, Roles & Business Rules (MVP vs. Stretch, Ticket Inventory, Reservation & Cancellation Rules) | `Approved` |
| **Gate 3** | MySQL Database Schema & Models (Tables, Columns, Keys, Constraints, Indexes, Transactions) | `Approved` |
| **Gate 4** | REST API Contract & Security (Routes, JSON Envelopes, Error Format, JWT/Auth Flow, Pagination/Filtering) | `Pending` |
| **Gate 5** | Frontend Architecture & UX (Pages, Routing, Component Structure, State/API Client, Responsive & UI States) | `Pending` |
| **Gate 6** | Verification, Documentation & Deployment (Critical Automated Tests, Postman Plan, Hosting, Env Vars) | `Pending` |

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

### Gate 4 — REST API Contract & Security (`Pending`)
- [ ] Approve API prefix, endpoint map, and request/response JSON shapes
- [ ] Approve standard error response envelope and status codes
- [ ] Approve JWT storage/expiry strategy and role-authorization middleware

### Gate 5 — Frontend Architecture & UX (`Pending`)
- [ ] Approve sitemap/routes and protected route guards
- [ ] Approve component architecture, API client, and state management approach
- [ ] Approve design system/theme, responsive breakpoints, and loading/empty/error patterns

### Gate 6 — Verification, Documentation & Deployment (`Pending`)
- [ ] Approve critical automated test cases & Postman test collection
- [ ] Approve hosting platforms for frontend, backend, and MySQL database
- [ ] Finalize README, API docs, screenshots, and presentation checklist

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
