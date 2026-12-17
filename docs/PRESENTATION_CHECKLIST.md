# Eventra — Presentation & Live Evaluation Cheat Sheet

Use this guide during the TECH4YOUTH capstone presentation and live SQL/code walkthrough.

## 1. End-to-End Request Trace (Example: Booking Tickets)
1. **React UI ([EventDetailPage.tsx](../frontend/src/features/events/EventDetailPage.tsx)):** Attendee chooses a ticket tier and quantity (`1–10`) and clicks **Reserve Tickets**, triggering a TanStack Query `useMutation`.
2. **API Client ([apiClient.ts](../frontend/src/lib/apiClient.ts)):** Axios attaches `Authorization: Bearer <jwt>` from `localStorage` and sends `POST /api/v1/reservations`.
3. **Express Route & Middleware ([reservation.routes.ts](../backend/src/routes/reservation.routes.ts)):** `requireAuth` verifies the JWT signature and sets `req.user`; `validate({ body: createReservationBodySchema })` validates `ticketTypeId` and `quantity` via Zod.
4. **Controller ([reservation.controller.ts](../backend/src/controllers/reservation.controller.ts)):** Extracts validated inputs and calls `reserveTickets(req.user.id, body)`.
5. **Service & InnoDB Transaction ([reservation.service.ts](../backend/src/services/reservation.service.ts)):** Opens `db.transaction(...)`, locks the `ticket_types` row with `SELECT ... FOR UPDATE`, verifies parent event is `published` and not past `end_time`, verifies `available_quantity >= quantity`, decrements `available_quantity`, snapshots `unit_price`/`total_amount`, and inserts `reservations` with a random `EVT-XXXXXX` reference.
6. **MySQL & UI Sync:** Transaction commits atomically; TanStack Query invalidates `['event-detail']`, `['public-events']`, and `['my-reservations']` so remaining seats update immediately.

---

## 2. Equivalent Raw MySQL Queries (For Live SQL Q&A)

### A. List published upcoming events with organiser name, category count & price range
```sql
SELECT
  e.id,
  e.title,
  e.city,
  e.start_time,
  COALESCE(op.organisation_name, u.full_name) AS organiser_name,
  MIN(tt.price) AS min_price,
  MAX(tt.price) AS max_price,
  SUM(tt.available_quantity) AS total_available
FROM events e
INNER JOIN users u ON u.id = e.organiser_id
LEFT JOIN organiser_profiles op ON op.user_id = u.id
LEFT JOIN ticket_types tt ON tt.event_id = e.id
WHERE e.status = 'published'
  AND e.end_time >= NOW()
GROUP BY e.id, op.organisation_name, u.full_name
ORDER BY e.start_time ASC
LIMIT 12 OFFSET 0;
```

### B. Filter events by category slug (M:N join table)
```sql
SELECT e.id, e.title, c.name AS category_name
FROM events e
INNER JOIN event_categories ec ON ec.event_id = e.id
INNER JOIN categories c ON c.id = ec.category_id
WHERE c.slug = 'technology'
  AND e.status = 'published';
```

### C. Event revenue & attendance summary (Aggregations)
```sql
SELECT
  e.id,
  e.title,
  COUNT(r.id) AS total_bookings,
  SUM(CASE WHEN r.status IN ('confirmed', 'checked_in') THEN r.quantity ELSE 0 END) AS tickets_sold,
  SUM(CASE WHEN r.status = 'checked_in' THEN 1 ELSE 0 END) AS checked_in_bookings,
  COALESCE(SUM(CASE WHEN r.status IN ('confirmed', 'checked_in') THEN r.total_amount ELSE 0 END), 0) AS total_revenue
FROM events e
LEFT JOIN reservations r ON r.event_id = e.id
WHERE e.organiser_id = ?
GROUP BY e.id, e.title
ORDER BY total_revenue DESC;
```

### D. Oversell-safe ticket reservation (InnoDB transaction + row lock)
```sql
START TRANSACTION;

SELECT id, event_id, price, available_quantity
FROM ticket_types
WHERE id = ?
FOR UPDATE;

-- Application verifies available_quantity >= requested_qty and event is published & upcoming
UPDATE ticket_types
SET available_quantity = available_quantity - ?
WHERE id = ?;

INSERT INTO reservations (booking_reference, user_id, event_id, ticket_type_id, quantity, unit_price, total_amount, status)
VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed');

COMMIT;
```

---

## 3. Capstone Rubric Verification Checklist
- [x] **Node.js & Express Backend (20%):** Strictly layered routes, controllers, services, repositories, middleware, Zod validators, and centralized error handler.
- [x] **UI/UX & Responsiveness (15%):** Custom OKLCH light/dark theme + `shadcn/ui` + Tailwind CSS v4 across mobile, tablet, and desktop with loading skeletons, empty states, and error banners.
- [x] **React Frontend (15%):** React Router v7 sitemap, role-based route guards, Axios + TanStack Query, `AuthContext`, reusable UI primitives.
- [x] **MySQL Design & Integration (15%):** 7 normalised tables (`1:1`, `1:N`, `M:N`), FKs, `CHECK` constraints, random 6-digit `AUTO_INCREMENT` offsets, Drizzle migrations, InnoDB transactions.
- [x] **Auth & Security (10%):** `bcrypt` password hashing, Bearer JWT, RBAC (`attendee`, `organiser`, `admin`), strict ownership checks, no public admin registration, no committed `.env`.
- [x] **Functional Features & CRUD (10%):** Full event lifecycle, multi-tier tickets, oversell-safe booking & cancellation, attendee check-in, search/filter/sort/pagination, admin category CRUD & moderation.
- [x] **Testing & Error Handling (5%):** 14 backend MySQL/Supertest tests (including 5-vs-3 concurrent oversell race) + 3 frontend Vitest tests + importable Postman collection.
- [x] **Deployment & Docs (5%):** Railway configs (`backend/railway.json`, `frontend/railway.json`), `README.md`, `DECISIONS.md`, `docs/ERD.md`, `docs/API.md`, `docs/DEPLOYMENT.md`.
