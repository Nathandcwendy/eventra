<p align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/brand/eventra-logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/brand/eventra-logo-light.svg" />
    <img alt="Eventra — Events &amp; Ticketing" src="./docs/brand/eventra-logo-light.svg" height="56" />
  </picture>
</p>

# Eventra — Event Management & Ticket Booking System

> **TECH4YOUTH Full-Stack Web Development Capstone — Project 5**  
> Built collaboratively via Architecture Decision Gates documented in [`DECISIONS.md`](./DECISIONS.md).

---

## 1. Project Proposal & Overview

- **Application Name:** Eventra
- **Problem Statement:** Community event organisers often rely on scattered spreadsheets and manual DMs to list events, track ticket tiers, and verify attendees—leading to double-booked/oversold seats, lost booking records, and poor attendee discovery.
- **Purpose & Objectives:** Provide a reliable full-stack web platform where organisers create, manage, and publish events with multiple ticket tiers, attendees discover and reserve tickets with database-enforced oversell protection, and administrators govern categories and platform health.
- **Target Users:**
  - **Attendees:** Search/filter events by keyword, category, city, price, and timeframe; book 1–10 tickets with instant `EVT-XXXXXX` confirmation codes; view and cancel upcoming reservations.
  - **Organisers:** Manage a public organiser profile, draft/edit/publish/complete/cancel their own events, upload banners (URL or Cloudinary), manage ticket tiers & capacities, view revenue summaries, and check in attendees.
  - **Admins:** Provisioned via seed script (never open to public signup); manage global categories, moderate any platform event, and view real-time SQL analytics.

---

## 2. Live Deployment URLs (Railway) & Repository

- **Live Web App (Demonstration Link):** https://eventra-web-production-c07d2572.up.railway.app
- **Project Demonstration Video:** https://eventra-web-production-c07d2572.up.railway.app/demo/watch.html *(Direct MP4: https://eventra-web-production-c07d2572.up.railway.app/demo/eventra-demo.mp4)*
- **Live Backend API Base:** https://eventra-web-production-c07d2572.up.railway.app/api/v1
- **Health Check:** https://eventra-web-production-c07d2572.up.railway.app/health
- **GitHub Repository:** https://github.com/Nathandcwendy/eventra
- **Deployment Guide:** [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md)

---

## 3. Tech Stack & Architecture

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, React Router v7, Tailwind CSS v4, `shadcn/ui` (Radix UI + CVA), custom OKLCH Light/Dark Theme, `lucide-react`, Axios, TanStack Query, Zod |
| **Backend** | Node.js, Express 5, TypeScript, Drizzle ORM (`mysql2/promise`), Zod, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `multer`, Cloudinary SDK |
| **Database** | MySQL 8 (InnoDB — 7 normalised tables with `1:1`, `1:N`, and `M:N` relationships, `CHECK` constraints, random 6-digit `AUTO_INCREMENT` offsets, and `SELECT ... FOR UPDATE` row locks) |
| **Quality & Testing** | ESLint, Prettier, Vitest, Supertest, React Testing Library, Postman Collection |
| **Deployment** | Railway All-in-One (Managed MySQL + `backend/` + `frontend/` SPA) |

### Repository Layout
```text
eventra/
├── backend/                 # Standalone Express + Drizzle + MySQL API package
│   ├── drizzle/             # Generated SQL migrations (tables + random 6-digit offsets)
│   ├── src/
│   │   ├── config/          # Fail-fast Zod env loader
│   │   ├── db/              # Drizzle schema, mysql2 pool, seed & demo seed scripts
│   │   ├── routes/          # Express /api/v1 routers
│   │   ├── controllers/     # Request/response translation
│   │   ├── services/        # Business rules, ownership & InnoDB transactions
│   │   ├── repositories/    # Isolated Drizzle/MySQL queries & aggregations
│   │   ├── middleware/      # JWT auth, RBAC, Zod validation, Multer upload, error handler
│   │   ├── validators/      # Zod request schemas
│   │   ├── errors/          # Typed AppError subclasses
│   │   └── utils/           # JWT, slug, booking reference, pagination, status helpers
│   ├── tests/               # Smoke & live-MySQL integration tests (incl. oversell race)
│   └── railway.json
├── frontend/                # Standalone React + Vite + Tailwind + shadcn/ui SPA
│   ├── src/
│   │   ├── app/             # Root App & React Router sitemap
│   │   ├── components/      # shadcn/ui primitives & responsive AppLayout
│   │   ├── features/        # auth, events, reservations, organiser, admin modules
│   │   ├── hooks/           # useTheme (light/dark toggle)
│   │   ├── lib/             # Axios apiClient, env, types, formatters
│   │   └── styles/          # Custom OKLCH theme tokens & Tailwind CSS v4
│   ├── scripts/             # Zero-dependency SPA history-fallback server for Railway
│   ├── tests/               # Vitest + React Testing Library UI tests
│   └── railway.json
├── docs/
│   ├── brand/               # Bespoke Eventra SVG icon & light/dark lockups
│   ├── ERD.md               # Mermaid ERD & InnoDB transaction documentation
│   ├── API.md               # Complete /api/v1 endpoint reference
│   ├── WIREFRAMES.md        # Layout wireframes & screen architecture
│   ├── screenshots/         # Live desktop UI screenshots across all roles
│   ├── DEPLOYMENT.md        # Step-by-step Railway deployment guide
│   ├── PRESENTATION_CHECKLIST.md  # Request trace & equivalent raw SQL Q&A
│   └── Eventra.postman_collection.json
├── AGENTS.md                # Capstone governance & engineering rules
└── DECISIONS.md             # Approved Architecture Decision Records (ADR-000 to ADR-022)
```

---

## 4. Core Features

1. **Role-Based Authentication & Account Management:** Registration (`attendee` or `organiser`), `bcrypt` password hashing, Bearer JWT sessions, attendee-to-organiser upgrade via organiser profile creation, and seeded `admin` governance.
2. **Event Discovery & Multi-Faceted Filtering:** Search by keyword, category pills (M:N), city, min/max price, timeframe (`upcoming`/`past`/`all`), sorting (`date`, `price`, `newest`), and pagination.
3. **Full Event Lifecycle & Ownership Enforcement:** `draft → published` (requires ≥1 ticket tier), `published → draft` (requires 0 active bookings), `published → completed` (manual or automatic time-aware when `end_time < NOW()`), `published → cancelled` (atomically cancels active reservations), and booking-safe deletion.
4. **Hybrid Event Banners:** Supports direct validated `https://` image URLs **or** Cloudinary file uploads (JPEG/PNG/WebP up to 5 MB) with a built-in gradient fallback banner.
5. **Oversell-Safe Ticket Reservations:** Atomic MySQL InnoDB transactions using `SELECT ... FOR UPDATE` prevent overselling under concurrent load, snapshot `unit_price`/`total_amount`, issue random `EVT-XXXXXX` references, and atomically restore availability on pre-event cancellation.
6. **Organiser Attendee Roster & Check-In:** Search attendees by name, email, or reference; track tickets sold & revenue aggregates; check in confirmed attendees with one click.
7. **Admin Console:** Platform-wide SQL aggregates, global category CRUD (protected against deleting in-use categories), and cross-organiser event moderation.

---

## 5. Local Setup & Environment Variables

### Prerequisites
- Node.js 20+ and npm
- Local MySQL 8 server running on `localhost:3306`

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Update `backend/.env` with your MySQL credentials (`DATABASE_URL=mysql://USER:PASS@localhost:3306/eventra`) and generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Create the `eventra` database in MySQL, then apply migrations and seed categories + admin:
```bash
npm run db:migrate
npm run db:seed
# Optional: populate sample organisers, published events, ticket tiers & bookings for local demos
npm run db:seed:demo
# Start dev API on http://localhost:4000
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Start Vite dev server on http://localhost:5173
npm run dev
```

### Demo Accounts (after running `npm run db:seed` + `npm run db:seed:demo`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventra.local` (or `SEED_ADMIN_EMAIL`) | `EventraAdmin123!` (or `SEED_ADMIN_PASSWORD`) |
| **Organiser** | `ada@eventra.demo` / `marcus@eventra.demo` | `DemoUser123!` |
| **Attendee** | `samira@eventra.demo` | `DemoUser123!` |

---

## 6. Testing & API Verification

### Automated Tests & Static Checks
```bash
# Backend (uses isolated `eventra_test` DB automatically — never modifies `eventra`)
cd backend
npm run typecheck && npm run lint && npm run format:check && npm run build && npm test

# Frontend
cd frontend
npm run typecheck && npm run lint && npm run format:check && npm run build && npm test
```

### Postman Verification
Import [`docs/Eventra.postman_collection.json`](./docs/Eventra.postman_collection.json) into Postman, start the backend on `http://localhost:4000`, and run the collection with **Collection Runner** to execute automated assertions across Auth, RBAC, Events, Ticket Tiers, Oversell Protection (`409`), Cancellations, and Admin Analytics.

---

## 7. Interface Design & Screenshots

Layout wireframes are documented in [`docs/WIREFRAMES.md`](./docs/WIREFRAMES.md). Below are live captures from Eventra running against MySQL across all user roles and light/dark themes:

### Event Discovery — Light & Dark Mode
![Event Discovery Light Mode](./docs/screenshots/01-discovery-light.png)
![Event Discovery Dark Mode](./docs/screenshots/02-discovery-dark.png)

### Event Detail & Ticket Tiers
![Event Detail Page](./docs/screenshots/03-event-detail.png)

### Attendee — My Bookings (`EVT-DEMO01`)
![Attendee My Bookings](./docs/screenshots/04-attendee-bookings.png)

### Organiser — Dashboard & Attendee Check-In
![Organiser Dashboard](./docs/screenshots/05-organiser-dashboard.png)
![Organiser Attendee Roster & Check-In](./docs/screenshots/06-organiser-attendees.png)

### Admin Console — Platform Overview & Categories
![Admin Console](./docs/screenshots/07-admin-console.png)

---

## 8. Third-Party Libraries & Assets Acknowledged

- **UI & Styling:** Tailwind CSS, `shadcn/ui` component patterns, Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-label`, `@radix-ui/react-slot`), `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, and Google Fonts (`Inter`, `Source Serif 4`, `JetBrains Mono`).
- **Data & Networking:** React, React Router, Axios, TanStack Query, Zod, Express, Drizzle ORM, `mysql2`, `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `multer`, and Cloudinary SDK.
- **Demo Media:** Optional `db:seed:demo` sample event banners reference Unsplash placeholder imagery.
