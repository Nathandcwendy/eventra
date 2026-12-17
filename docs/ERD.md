# Eventra — Relational Database Design (ERD & Schema Reference)

> **Governed by:** Gate 3 (`ADR-012`, `ADR-013`, `ADR-014`) in [`DECISIONS.md`](../DECISIONS.md)  
> **Source of truth:** [`backend/src/db/schema.ts`](../backend/src/db/schema.ts) and [`backend/drizzle/`](../backend/drizzle/)

## Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o| organiser_profiles : "has 1:1 profile"
    users ||--o{ events : "organises (1:N)"
    users ||--o{ reservations : "books (1:N)"
    events ||--o{ event_categories : "tagged with (M:N)"
    categories ||--o{ event_categories : "categorises (M:N)"
    events ||--o{ ticket_types : "offers (1:N)"
    events ||--o{ reservations : "has bookings (1:N)"
    ticket_types ||--o{ reservations : "reserved via (1:N)"

    users {
        bigint_unsigned id PK
        varchar_120 full_name
        varchar_255 email UK
        varchar_255 password_hash
        enum role "attendee | organiser | admin"
        timestamp created_at
        timestamp updated_at
    }

    organiser_profiles {
        bigint_unsigned id PK
        bigint_unsigned user_id FK,UK
        varchar_150 organisation_name
        text bio
        varchar_500 website_url
        varchar_255 contact_email
        varchar_500 logo_url
        timestamp created_at
        timestamp updated_at
    }

    categories {
        bigint_unsigned id PK
        varchar_80 name UK
        varchar_100 slug UK
        varchar_255 description
        timestamp created_at
        timestamp updated_at
    }

    events {
        bigint_unsigned id PK
        bigint_unsigned organiser_id FK
        varchar_180 title
        varchar_220 slug UK
        text description
        varchar_180 venue_name
        varchar_255 venue_address
        varchar_100 city
        datetime start_time
        datetime end_time
        varchar_500 banner_image_url
        enum status "draft | published | cancelled | completed"
        timestamp created_at
        timestamp updated_at
    }

    event_categories {
        bigint_unsigned event_id PK,FK
        bigint_unsigned category_id PK,FK
    }

    ticket_types {
        bigint_unsigned id PK
        bigint_unsigned event_id FK
        varchar_100 name
        varchar_255 description
        decimal_10_2 price
        int_unsigned total_quantity
        int_unsigned available_quantity
        timestamp created_at
        timestamp updated_at
    }

    reservations {
        bigint_unsigned id PK
        varchar_20 booking_reference UK
        bigint_unsigned user_id FK
        bigint_unsigned event_id FK
        bigint_unsigned ticket_type_id FK
        int_unsigned quantity
        decimal_10_2 unit_price
        decimal_10_2 total_amount
        enum status "confirmed | cancelled | checked_in"
        datetime cancelled_at
        datetime checked_in_at
        timestamp created_at
        timestamp updated_at
    }
```

## Cardinality Summary
- **1:1:** `users` ↔ `organiser_profiles` (enforced via `UNIQUE (user_id)`).
- **1:N:** `users` (organiser) → `events`; `events` → `ticket_types`; `ticket_types` → `reservations`; `users` (attendee) → `reservations`; `events` → `reservations`.
- **M:N:** `events` ↔ `categories` via composite-key join table `event_categories (event_id, category_id)`.

## Integrity, Security & Transaction Guarantees
- **Non-1 Starting IDs:** Sensitive tables (`users`, `organiser_profiles`, `events`, `ticket_types`, `reservations`) start at distinct random 6-digit `AUTO_INCREMENT` offsets (`0001_random_auto_increment_offsets.sql`), paired with non-guessable `booking_reference` codes (`EVT-XXXXXX`).
- **Referential Protection:** `ON DELETE RESTRICT` prevents deleting users, events, ticket tiers, or categories that still have active references/reservations.
- **Database `CHECK` Constraints:** Enforce `end_time > start_time`, `price >= 0`, `total_quantity >= 1`, `available_quantity <= total_quantity`, `quantity BETWEEN 1 AND 10`, and non-negative reservation amounts directly in MySQL.
- **Atomic InnoDB Transactions:**
  1. **Reserve tickets:** Locks `ticket_types` row (`SELECT ... FOR UPDATE`), validates event status/end time and remaining inventory, decrements `available_quantity`, and inserts `reservations`.
  2. **Cancel reservation:** Locks `reservations` and `ticket_types` rows (`FOR UPDATE`), marks `cancelled` + `cancelled_at`, and restores `available_quantity`.
  3. **Cancel event:** Marks event `cancelled` and updates all its `confirmed` reservations to `cancelled`.
  4. **Edit ticket tier capacity:** Locks `ticket_types`, rejects reducing `total_quantity` below already-sold count, and recalculates `available_quantity`.
