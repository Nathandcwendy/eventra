# Eventra — REST API Reference (`/api/v1`)

> **Governed by:** Gate 4 (`ADR-015`, `ADR-016`, `ADR-017`) in [`DECISIONS.md`](../DECISIONS.md)

## Base URL & Conventions

- **Local Base URL:** `http://localhost:4000`
- **API Prefix:** `/api/v1` (liveness check lives at `GET /health`)
- **Authentication:** `Authorization: Bearer <jwt_token>`
- **Success Envelopes:**
  - Single item: `{ "data": { ... } }`
  - Paginated list: `{ "data": [ ... ], "meta": { "page": 1, "limit": 12, "total": 45, "totalPages": 4 } }`
- **Error Envelope:**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Invalid request data",
      "details": {}
    }
  }
  ```

---

## 1. Health

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Liveness check (`{ "status": "ok", "service": "eventra-backend" }`) |

## 2. Authentication & Account (`/api/v1/auth`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register `attendee` or `organiser` (`fullName`, `email`, `password`, `role?`, `organisationName?`). Never allows `admin`. Returns `{ user, organiserProfile, token }`. |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with `email` & `password`. Returns `{ user, organiserProfile, token }`. |
| `GET` | `/api/v1/auth/me` | Auth | Returns `{ user, organiserProfile }`. |
| `PATCH` | `/api/v1/auth/me` | Auth | Update `fullName` and/or change password (`currentPassword`, `newPassword`). |

## 3. Organiser Profiles (`/api/v1/organiser-profile`, `/api/v1/organisers`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/organiser-profile` | `organiser \| admin` | Retrieve own organiser profile. |
| `PUT` | `/api/v1/organiser-profile` | Auth | Create or update own organiser profile (`organisationName`, `bio?`, `websiteUrl?`, `contactEmail?`, `logoUrl?`). Promotes `attendee` → `organiser` and returns a fresh JWT. |
| `GET` | `/api/v1/organisers/:id` | Public | Public organiser profile with `publishedEventsCount`. |

## 4. Categories (`/api/v1/categories`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | Public | List all categories ordered by name with `publishedEventCount`. |
| `POST` | `/api/v1/categories` | `admin` | Create category (`name`, `description?`). |
| `PATCH` | `/api/v1/categories/:id` | `admin` | Update category (`name?`, `description?`). |
| `DELETE` | `/api/v1/categories/:id` | `admin` | Delete category (`409` if assigned to any event). |

## 5. Events (`/api/v1/events`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/events` | Public | Discover public events. Query: `q`, `category` (slug or ID), `city`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `timeframe` (`upcoming \| past \| all`), `sort` (`date_asc \| date_desc \| price_asc \| price_desc \| newest`), `page`, `limit`. |
| `GET` | `/api/v1/events/mine` | `organiser \| admin` | List authenticated organiser's events (all statuses) with pricing & sales aggregates (`ticketsSold`, `totalRevenue`). Query: `q`, `status`, `page`, `limit`. |
| `GET` | `/api/v1/events/:id` | Optional Auth | Event details + `effectiveStatus` + `categories` + `organiser` + `ticketTypes`. Drafts visible only to owner or `admin`. |
| `POST` | `/api/v1/events` | `organiser \| admin` | Create `draft` event (`title`, `description`, `venueName`, `venueAddress`, `city`, `startTime`, `endTime`, `bannerImageUrl?`, `categoryIds[]`, `ticketTypes[]?`). |
| `PATCH` | `/api/v1/events/:id` | Owner `\| admin` | Update event metadata & categories (blocked if `cancelled` or `completed`). |
| `PATCH` | `/api/v1/events/:id/status` | Owner `\| admin` | Transition event status (`{ "status": "draft" \| "published" \| "cancelled" \| "completed" }`). Publishing requires ≥1 ticket tier; unpublishing requires 0 active bookings; cancelling atomically cancels confirmed reservations. |
| `DELETE` | `/api/v1/events/:id` | Owner `\| admin` | Hard-delete event only when it has **0 reservations** (`409` otherwise). |

## 6. Ticket Types (`/api/v1/events/:eventId/ticket-types`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/events/:eventId/ticket-types` | Optional Auth | List ticket tiers ordered by price. |
| `POST` | `/api/v1/events/:eventId/ticket-types` | Owner `\| admin` | Create ticket tier (`name`, `description?`, `price`, `totalQuantity`). |
| `PATCH` | `/api/v1/events/:eventId/ticket-types/:ticketTypeId` | Owner `\| admin` | Update tier metadata/price/capacity (transactional `FOR UPDATE` guard prevents `totalQuantity < sold`). |
| `DELETE` | `/api/v1/events/:eventId/ticket-types/:ticketTypeId` | Owner `\| admin` | Delete tier only when it has 0 reservations and isn't the last tier of a published event. |

## 7. Reservations & Check-In (`/api/v1/reservations`, `/api/v1/events/:eventId/reservations`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reservations` | Auth | Atomically reserve `1..10` tickets (`{ ticketTypeId, quantity }`) using `SELECT ... FOR UPDATE`. Returns `bookingReference` (`EVT-XXXXXX`) & snapshotted amounts. |
| `GET` | `/api/v1/reservations/mine` | Auth | Attendee booking history (`timeframe`, `status`, `page`, `limit`). |
| `GET` | `/api/v1/reservations/:id` | Booking Owner / Event Organiser / `admin` | Fetch single reservation details. |
| `PATCH` | `/api/v1/reservations/:id/cancel` | Booking Owner / Event Organiser / `admin` | Cancel `confirmed` booking before `event.startTime` and atomically restore `availableQuantity`. |
| `GET` | `/api/v1/events/:eventId/reservations` | Owner `\| admin` | Event attendee list (`status`, `ticketTypeId`, `q`, `page`, `limit`) + `{ summary, reservations }`. |
| `PATCH` | `/api/v1/events/:eventId/reservations/:reservationId/check-in` | Owner `\| admin` | Mark a `confirmed` reservation as `checked_in`. |

## 8. Admin (`/api/v1/admin`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/overview` | `admin` | Platform-wide SQL aggregates (users by role, events by status, tickets sold, gross revenue, categories total). |
| `GET` | `/api/v1/admin/events` | `admin` | List & filter all events across all organisers for moderation (`q`, `status`, `page`, `limit`). |

## 9. Media Uploads (`/api/v1/uploads`)

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/uploads/banner` | `organiser \| admin` | Multipart upload (`file`, JPEG/PNG/WebP ≤ 5 MB) → Cloudinary → `{ url, publicId }`. Returns `503 SERVICE_UNAVAILABLE` if Cloudinary credentials are not set. |
