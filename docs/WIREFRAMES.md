# Eventra — Interface Wireframes & Layout Architecture

> **Design System (ADR-019):** Custom OKLCH light & dark palette (terracotta primary, slate/navy surfaces, Inter + Source Serif 4 + JetBrains Mono) powered by `shadcn/ui` + Tailwind CSS v4.  
> **Live Screenshots:** See [`docs/screenshots/`](./screenshots/) and [`README.md`](../README.md#7-screenshots).

---

## 1. Global Responsive Shell (`AppLayout`)
```text
+-----------------------------------------------------------------------------+
| [Logo: Eventra]  Discover | My Bookings | Organiser | Admin   [+ Event][☀][User] |
+-----------------------------------------------------------------------------+
|                                                                             |
|                            <Page Viewport>                                  |
|                     (Mobile 1-col / Tablet 2-col / Desktop 3-col)           |
|                                                                             |
+-----------------------------------------------------------------------------+
| Eventra · Event Management & Ticket Booking      Explore Events | Host Event|
+-----------------------------------------------------------------------------+
```

## 2. Event Discovery (`/`)
```text
+-----------------------------------------------------------------------------+
| [LIVE EXPERIENCES & INSTANT TICKETING]                                      |
| Discover events worth showing up for.                                       |
| [ Search events by title, venue, or city...       ] [Search Events][Filters]|
| (All Categories) (Technology) (Music) (Business) (Workshops) ...            |
+-----------------------------------------------------------------------------+
| Upcoming Events (Showing N of M)                            [Reset filters] |
| +--------------------+  +--------------------+  +--------------------+      |
| | [Banner / $25-$55] |  | [Banner / $35-$140]|  | [Banner / Free]    |      |
| | [Category Badges]  |  | [Category Badges]  |  | [Category Badges]  |      |
| | Event Title        |  | Event Title        |  | Event Title        |      |
| | Date · Venue/City  |  | Date · Venue/City  |  | Date · Venue/City  |      |
| | Organiser | Avail  |  | Organiser | Avail  |  | Organiser | Avail  |      |
| +--------------------+  +--------------------+  +--------------------+      |
+-----------------------------------------------------------------------------+
```

## 3. Event Detail & Ticket Checkout (`/events/:id`)
```text
+-----------------------------------------------------------------------------+
| <- Back to discovery                                 [Edit Event][Attendees]|
| +-------------------------------------------------------------------------+ |
| |                         21:9 Event Banner Hero                          | |
| | [Published] [Categories] · Title · Start / End / Venue + City           | |
| +-------------------------------------------------------------------------+ |
| +--------------------------------------+  +-------------------------------+ |
| | About this event                     |  | Select Tickets (Sticky Card)  | |
| | Full description...                  |  | (•) Standard Entry     $25    | |
| +--------------------------------------+  | ( ) VIP Pass           $55    | |
| +--------------------------------------+  | Qty: [1 ticket v]  Total: $25 | |
| | Hosted by [Organiser Card]           |  | [     Reserve Tickets      ]  | |
| +--------------------------------------+  +-------------------------------+ |
+-----------------------------------------------------------------------------+
```

## 4. Organiser Workspace (`/organiser`, `/organiser/events/:id/attendees`)
```text
+-----------------------------------------------------------------------------+
| Organiser Dashboard                        [Organiser Profile][+ Create]    |
| [Matching Events]       [Tickets Sold]              [Gross Revenue]         |
| [Search own events...]                              [All statuses v]        |
| +-------------------------------------------------------------------------+ |
| | [Published] Event Title · Tiers · Sold/Cap · Rev  [View][Edit][Attendees]| |
| |                                             [Unpublish][Cancel][Delete] | |
| +-------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------+
```

## 5. Admin Governance Console (`/admin`)
```text
+-----------------------------------------------------------------------------+
| [ADMIN CONSOLE] Platform Overview & Governance                              |
| [Total Users]    [Total Events]    [Tickets Sold]    [Gross Revenue]        |
| [ Categories (8) | Event Moderation ]                                       |
| +-------------------------------------------------------------------------+ |
| | Add Category Form + Category Grid (with published counts & safe delete) | |
| | OR Cross-Organiser Event Moderation List (Unpublish / Cancel actions)   | |
| +-------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------+
```
