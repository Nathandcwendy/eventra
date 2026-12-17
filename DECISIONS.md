# Eventra — Architecture & Project Decision Log

> **How to use this file:** Every major stack, architecture, database, API, UI, and deployment decision must be discussed with the developer (one question at a time, with recommended options and trade-offs) and logged here **before** implementing the corresponding phase. Once recorded as `Approved`, all agents must follow these choices consistently unless explicitly revised here.

## Decision Gates Overview

| Gate | Focus Area | Status |
| :--- | :--- | :--- |
| **Gate 1** | Stack & Tooling Foundation (Language, Styling, Backend, ORM/DB Driver, Validation, Linting, Testing, Repo Layout) | `Approved` |
| **Gate 2** | Domain Scope, Roles & Business Rules (MVP vs. Stretch, Ticket Inventory, Reservation & Cancellation Rules) | `Pending` |
| **Gate 3** | MySQL Database Schema & Models (Tables, Columns, Keys, Constraints, Indexes, Transactions) | `Pending` |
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

### Gate 2 — Domain Scope & Business Rules (`Pending`)
- [ ] Final user roles & permissions (Attendee, Organiser, optional Admin)
- [ ] Event publishing workflow (draft vs. published vs. cancelled)
- [ ] Ticket types, reservation limits, cancellation/refund policy, and optional ticket sharing/transfer scope
- [ ] Banner image handling (URL vs. file upload / cloud storage)

### Gate 3 — MySQL Database Schema & Models (`Pending`)
- [ ] Approve tables (`users`, `organiser_profiles`, `categories`, `events`, `ticket_types`, `reservations`)
- [ ] Approve columns, constraints, indexes, foreign keys, and transaction boundaries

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
