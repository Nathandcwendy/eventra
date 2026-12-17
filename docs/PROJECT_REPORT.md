# Eventra - Event Management and Ticket Booking System

**Program:** TECH4YOUTH Full-Stack Web Development Capstone (Project 5)  
**Live Demo:** https://eventra-web-production-c07d2572.up.railway.app  
**Demonstration Video:** https://eventra-web-production-c07d2572.up.railway.app/demo/watch.html  
**GitHub Repository:** https://github.com/Nathandcwendy/eventra  
**Date:** December 2026  

---

## 1. Project Overview

Eventra is a full-stack web application built for creating events, managing ticket availability, and booking tickets online. It is built with React, TypeScript, Express, Drizzle ORM, and MySQL.

The app supports three user roles:
- **Attendees** can browse and search events, filter by category, city, price, or date, book tickets, and view or cancel their reservations.
- **Organisers** can set up an organiser profile, create and edit their own events, add different ticket types (free or paid), upload or link banner images, see ticket sales, and check in attendees.
- **Admins** (created through the database seed script) can manage event categories, view basic platform stats, and moderate events if needed.

All core data is stored in MySQL, and ticket bookings run inside database transactions so tickets cannot be oversold when multiple people book at the same time.

---

## 2. Problem Statement

A lot of local and community event organisers still track events and ticket signups using spreadsheets, forms, and direct messages. This makes it easy to lose track of available seats, accidentally overbook events, and spend extra time manually verifying attendees at the door.

On the attendee side, it is hard to find upcoming events in one place or filter them by location, price, or topic. Keeping booking records accurate also becomes messy whenever ticket prices change or an event gets cancelled.

---

## 3. Project Objectives

1. Build a web app where organisers can create, edit, publish, cancel, and manage their own events and ticket tiers.
2. Prevent ticket overselling by checking and updating available ticket counts inside MySQL transactions.
3. Let attendees search, filter, and sort published events, book tickets with confirmation codes, and view or cancel upcoming bookings.
4. Separate attendee, organiser, and admin permissions using password hashing, JWT authentication, and role/ownership checks on the backend.
5. Test the main flows with automated tests and Postman, document the project clearly, and deploy both the app and database online.

---

## 4. Tech Stack and Architecture

The project is split into two folders: `frontend/` for the React client and `backend/` for the Express REST API.

- **Frontend:** React, TypeScript, Vite, React Router, Tailwind CSS, shadcn/ui, Lucide icons, Axios, TanStack Query, Zod.
- **Backend:** Node.js, Express, TypeScript, Drizzle ORM, mysql2, Zod, bcrypt, jsonwebtoken, Helmet, CORS, Multer, Cloudinary.
- **Database:** MySQL (InnoDB).
- **Testing & Tooling:** Vitest, Supertest, React Testing Library, Postman, ESLint, Prettier.
- **Hosting:** Railway (MySQL + Docker container) and GitHub.

### How a Request Flows
React UI -> Axios API client (attaches JWT token) -> Express routes (`/api/v1`) -> Auth, role, and Zod validation middleware -> Controllers -> Services (business rules and transactions) -> Repositories (Drizzle ORM queries) -> MySQL.

---

## 5. Database Design

Eventra uses 7 MySQL tables:

1. `users`: Stores user accounts (`full_name`, `email`, hashed password, and `role`).
2. `organiser_profiles`: 1-to-1 profile details for organisers (`organisation_name`, `bio`, `website_url`, `contact_email`, `logo_url`).
3. `categories`: Event categories managed by admins (`name`, `slug`, `description`).
4. `events`: Event details including title, description, venue, city, start/end times, banner image URL, status (`draft`, `published`, `cancelled`, `completed`), and `organiser_id`.
5. `event_categories`: Many-to-many join table linking events and categories.
6. `ticket_types`: Ticket tiers for each event (`name`, `price`, `total_quantity`, `available_quantity`).
7. `reservations`: Ticket bookings with a unique booking reference (`EVT-XXXXXX`), quantity (1 to 10), saved `unit_price` and `total_amount`, and status (`confirmed`, `cancelled`, `checked_in`).

Key database safeguards:
- Foreign keys with `ON DELETE RESTRICT` prevent deleting events, ticket tiers, or categories that are still referenced by bookings.
- `CHECK` constraints enforce valid dates (`end_time > start_time`), non-negative prices, and valid ticket counts.
- Booking, cancelling, and updating ticket capacities run inside MySQL InnoDB transactions using row locking (`SELECT ... FOR UPDATE`) to stop double-booking.

*(See `docs/ERD.md` for the full diagram.)*

---

## 6. Main API Endpoints

All API routes are prefixed with `/api/v1` (with `GET /health` at the root):

- **Auth:** `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PATCH /auth/me`
- **Organiser Profiles:** `GET /organiser-profile`, `PUT /organiser-profile`, `GET /organisers/:id`
- **Categories:** `GET /categories`, plus admin `POST`, `PATCH`, and `DELETE`
- **Events:** `GET /events` (search, filter, sort, pagination), `GET /events/mine`, `GET /events/:id`, `POST /events`, `PATCH /events/:id`, `PATCH /events/:id/status`, `DELETE /events/:id`
- **Ticket Types:** `GET`, `POST`, `PATCH`, and `DELETE` under `/events/:eventId/ticket-types`
- **Reservations:** `POST /reservations`, `GET /reservations/mine`, `GET /reservations/:id`, `PATCH /reservations/:id/cancel`, plus organiser attendee listing and check-in under `/events/:eventId/reservations`
- **Admin & Uploads:** `GET /admin/overview`, `GET /admin/events`, `POST /uploads/banner`

*(Full request/response details are in `docs/API.md`.)*

---

## 7. Testing and Verification

- **Typecheck, Lint, and Format:** TypeScript (`tsc --noEmit`), ESLint, and Prettier run on both `frontend/` and `backend/`.
- **Backend Tests:** 14 Vitest + Supertest integration tests running against a separate `eventra_test` MySQL database. These cover registration/login, role and ownership permissions, draft visibility, status transitions, cancellations, check-in, and a concurrent booking test (5 simultaneous requests for 3 remaining seats confirming only 3 succeed and 2 get `409 Conflict`).
- **Frontend Tests:** Vitest and React Testing Library tests covering UI state and core flows.
- **Postman Collection:** `docs/Eventra.postman_collection.json` includes saved requests and test assertions for the main API routes.

---

## 8. Live Demo and Test Accounts

- **Live App:** https://eventra-web-production-c07d2572.up.railway.app
- **Health Check:** https://eventra-web-production-c07d2572.up.railway.app/health
- **GitHub Repo:** https://github.com/Nathandcwendy/eventra

You can sign in with these seeded accounts to test each role:

| Role | Email | Password |
| :--- | :--- | :--- |
| Attendee | `samira@eventra.demo` | `DemoUser123!` |
| Organiser 1 | `ada@eventra.demo` | `DemoUser123!` |
| Organiser 2 | `marcus@eventra.demo` | `DemoUser123!` |
| Admin | `admin@eventra.local` | `EventraAdmin123!` |

---

## 9. Screenshots

![Event Discovery Light Mode](./screenshots/01-discovery-light.png)
![Event Discovery Dark Mode](./screenshots/02-discovery-dark.png)
![Event Detail Page](./screenshots/03-event-detail.png)
![Attendee Bookings Page](./screenshots/04-attendee-bookings.png)
![Organiser Dashboard](./screenshots/05-organiser-dashboard.png)
![Organiser Attendee List](./screenshots/06-organiser-attendees.png)
![Admin Console](./screenshots/07-admin-console.png)

---

## 10. Third-Party Libraries and Assets

- **UI & Frontend:** React, React Router, Tailwind CSS, shadcn/ui, Radix UI, Lucide icons, Axios, TanStack Query, Zod, Google Fonts (`Inter`, `Source Serif 4`, `JetBrains Mono`).
- **Backend & Data:** Node.js, Express, Drizzle ORM, mysql2, bcrypt, jsonwebtoken, Helmet, CORS, Multer, Cloudinary.
- **Demo Images:** Sample event banner photos in the optional demo seed use Unsplash placeholder images.
