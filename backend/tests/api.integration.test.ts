/**
 * End-to-end REST API integration tests against an isolated `eventra_test` MySQL database.
 * Verifies authentication, RBAC, strict ownership, category & event lifecycle rules,
 * ticket capacity guards, concurrent oversell protection (SELECT ... FOR UPDATE),
 * cancellations, check-in, admin metrics, and banner upload validation.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { closeDatabasePool, db } from '../src/db/connection.js';
import { users } from '../src/db/schema.js';

const app = createApp();

const FUTURE_START = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const FUTURE_END = new Date(
  Date.now() + 7 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000,
).toISOString();

/**
 * Ensures `eventra_test` exists and applies the Drizzle SQL migrations cleanly before tests run.
 */
async function resetAndMigrateTestDatabase(): Promise<void> {
  const dbUrl = new URL(env.DATABASE_URL);
  const dbName = dbUrl.pathname.replace(/^\//, '');
  const adminUrl = new URL(env.DATABASE_URL);
  adminUrl.pathname = '';

  const adminConn = await mysql.createConnection(adminUrl.toString());
  try {
    await adminConn.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
    await adminConn.query(
      `CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await adminConn.end();
  }

  const migrationDir = path.resolve(process.cwd(), 'drizzle');
  const files = (await fs.readdir(migrationDir)).filter((file) => file.endsWith('.sql')).sort();

  const conn = await mysql.createConnection(env.DATABASE_URL);
  try {
    for (const file of files) {
      const sqlContent = await fs.readFile(path.join(migrationDir, file), 'utf8');
      const statements = sqlContent
        .split('--> statement-breakpoint')
        .map((stmt) => stmt.trim())
        .filter((stmt) => stmt.length > 0);
      for (const stmt of statements) {
        await conn.query(stmt);
      }
    }
  } finally {
    await conn.end();
  }
}

describe('Eventra REST API integration suite', () => {
  let adminToken = '';
  let organiserToken = '';
  let organiserId = 0;
  let otherOrganiserToken = '';
  let attendeeToken = '';
  let techCategoryId = 0;
  let musicCategoryId = 0;
  let createdEventId = 0;
  let vipTierId = 0;
  let limitedTierId = 0;

  beforeAll(async () => {
    await resetAndMigrateTestDatabase();

    // Seed an admin account directly (public registration never allows admin role).
    const passwordHash = await bcrypt.hash('AdminPass123!', 4);
    await db.insert(users).values({
      fullName: 'Platform Admin',
      email: 'admin@eventra.test',
      passwordHash,
      role: 'admin',
    });

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@eventra.test', password: 'AdminPass123!' });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.token;
  });

  afterAll(async () => {
    await closeDatabasePool();
  });

  describe('Auth & Organiser Profiles', () => {
    it('rejects public registration with role=admin', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Sneaky Admin',
        email: 'sneaky@eventra.test',
        password: 'Password123!',
        role: 'admin',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('registers an organiser (auto-creating profile) and an attendee with 6-digit IDs', async () => {
      const orgRes = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Ada Lovelace',
        email: 'ada@eventra.test',
        password: 'Password123!',
        role: 'organiser',
        organisationName: 'Lovelace Live',
      });

      expect(orgRes.status).toBe(201);
      expect(orgRes.body.data.user.role).toBe('organiser');
      expect(orgRes.body.data.user.id).toBeGreaterThanOrEqual(100000);
      expect(orgRes.body.data.user.passwordHash).toBeUndefined();
      expect(orgRes.body.data.organiserProfile.organisationName).toBe('Lovelace Live');
      organiserToken = orgRes.body.data.token;
      organiserId = orgRes.body.data.user.id;

      const org2Res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Other Organiser',
        email: 'other-org@eventra.test',
        password: 'Password123!',
        role: 'organiser',
      });
      expect(org2Res.status).toBe(201);
      otherOrganiserToken = org2Res.body.data.token;

      const attRes = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Sam Attendee',
        email: 'sam@eventra.test',
        password: 'Password123!',
        role: 'attendee',
      });
      expect(attRes.status).toBe(201);
      expect(attRes.body.data.user.role).toBe('attendee');
      attendeeToken = attRes.body.data.token;
    });

    it('rejects duplicate email registration with 409 Conflict and wrong password with 401', async () => {
      const dup = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Duplicate Ada',
        email: 'ADA@eventra.test',
        password: 'Password123!',
      });
      expect(dup.status).toBe(409);

      const badLogin = await request(app).post('/api/v1/auth/login').send({
        email: 'ada@eventra.test',
        password: 'WrongPassword!',
      });
      expect(badLogin.status).toBe(401);
    });

    it('upgrades an attendee to organiser via PUT /organiser-profile and serves public organiser profile', async () => {
      const upgradeCandidate = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Upgrading User',
        email: 'upgrade@eventra.test',
        password: 'Password123!',
        role: 'attendee',
      });
      const candidateToken = upgradeCandidate.body.data.token as string;

      const putRes = await request(app)
        .put('/api/v1/organiser-profile')
        .set('Authorization', `Bearer ${candidateToken}`)
        .send({
          organisationName: 'Upgraded Studio',
          bio: 'Community workshops',
          websiteUrl: 'https://upgraded.example.com',
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.data.user.role).toBe('organiser');
      expect(putRes.body.data.organiserProfile.organisationName).toBe('Upgraded Studio');
      expect(putRes.body.data.token).toBeTruthy();

      const publicRes = await request(app).get(`/api/v1/organisers/${organiserId}`);
      expect(publicRes.status).toBe(200);
      expect(publicRes.body.data.organisationName).toBe('Lovelace Live');
    });
  });

  describe('Categories (Admin CRUD & Public Read)', () => {
    it('blocks non-admin from creating categories and lets admin manage categories', async () => {
      const forbidden = await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ name: 'Technology' });
      expect(forbidden.status).toBe(403);

      const techRes = await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Technology', description: 'Tech conferences & meetups' });
      expect(techRes.status).toBe(201);
      techCategoryId = techRes.body.data.id;

      const musicRes = await request(app)
        .post('/api/v1/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Music & Live', description: 'Live concerts' });
      expect(musicRes.status).toBe(201);
      musicCategoryId = musicRes.body.data.id;

      const listRes = await request(app).get('/api/v1/categories');
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(2);
    });
  });

  describe('Events, Ownership & Ticket Types', () => {
    it('creates a draft event, hides it from public, enforces publish tier rule, and blocks non-owners', async () => {
      const createRes = await request(app)
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({
          title: 'Eventra Tech Summit 2027',
          description: 'Full-stack engineering summit with workshops and keynotes.',
          venueName: 'Innovation Hall',
          venueAddress: '123 Civic Way',
          city: 'Lagos',
          startTime: FUTURE_START,
          endTime: FUTURE_END,
          bannerImageUrl: 'https://images.example.com/summit.jpg',
          categoryIds: [techCategoryId, musicCategoryId],
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.status).toBe('draft');
      expect(createRes.body.data.categories).toHaveLength(2);
      createdEventId = createRes.body.data.id;

      // Draft events are invisible to unauthenticated users and other organisers.
      const publicDraft = await request(app).get(`/api/v1/events/${createdEventId}`);
      expect(publicDraft.status).toBe(404);

      // Cannot publish without at least one ticket type.
      const publishNoTiers = await request(app)
        .patch(`/api/v1/events/${createdEventId}/status`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ status: 'published' });
      expect(publishNoTiers.status).toBe(400);

      // Other organiser cannot edit or add tiers to Ada's event.
      const hijackEdit = await request(app)
        .patch(`/api/v1/events/${createdEventId}`)
        .set('Authorization', `Bearer ${otherOrganiserToken}`)
        .send({ title: 'Hijacked Title' });
      expect(hijackEdit.status).toBe(403);

      // Add two ticket tiers: VIP (price 150) and Limited Early Bird (3 seats, price 50).
      const vipRes = await request(app)
        .post(`/api/v1/events/${createdEventId}/ticket-types`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ name: 'VIP Pass', price: 150, totalQuantity: 20 });
      expect(vipRes.status).toBe(201);
      vipTierId = vipRes.body.data.id;

      const limitedRes = await request(app)
        .post(`/api/v1/events/${createdEventId}/ticket-types`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ name: 'Limited Early Bird', price: 50, totalQuantity: 3 });
      expect(limitedRes.status).toBe(201);
      limitedTierId = limitedRes.body.data.id;

      // Now publishing succeeds.
      const publishRes = await request(app)
        .patch(`/api/v1/events/${createdEventId}/status`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ status: 'published' });
      expect(publishRes.status).toBe(200);
      expect(publishRes.body.data.event.effectiveStatus).toBe('published');

      // Public search finds it by keyword, category slug, city, and price range.
      const searchRes = await request(app)
        .get('/api/v1/events')
        .query({ q: 'Summit', category: 'technology', city: 'Lagos', maxPrice: 100 });
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data).toHaveLength(1);
      expect(searchRes.body.data[0].pricing.minPrice).toBe(50);
      expect(searchRes.body.data[0].pricing.maxPrice).toBe(150);
      expect(searchRes.body.meta.total).toBe(1);

      // Admin cannot delete a category currently linked to an event.
      const delCatInUse = await request(app)
        .delete(`/api/v1/categories/${techCategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delCatInUse.status).toBe(409);
    });
  });

  describe('Reservations, Oversell Protection, Cancellation & Check-In', () => {
    let firstReservationId = 0;

    it('prevents overselling under concurrent booking requests via SELECT ... FOR UPDATE', async () => {
      // 5 concurrent bookings of 1 ticket each competing for only 3 available seats.
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app)
            .post('/api/v1/reservations')
            .set('Authorization', `Bearer ${attendeeToken}`)
            .send({ ticketTypeId: limitedTierId, quantity: 1 }),
        ),
      );

      const created = responses.filter((res) => res.status === 201);
      const rejected = responses.filter((res) => res.status === 409);

      expect(created).toHaveLength(3);
      expect(rejected).toHaveLength(2);
      expect(created[0]?.body.data.bookingReference).toMatch(/^EVT-[2-9A-HJ-NP-Z]{6}$/);
      firstReservationId = created[0]?.body.data.id;

      // Remaining availability on Limited Early Bird must be exactly 0.
      const eventDetail = await request(app).get(`/api/v1/events/${createdEventId}`);
      const limitedTier = eventDetail.body.data.ticketTypes.find(
        (t: { id: number }) => t.id === limitedTierId,
      );
      expect(limitedTier.availableQuantity).toBe(0);
    });

    it('blocks reducing ticket tier capacity below already-sold count', async () => {
      const badResize = await request(app)
        .patch(`/api/v1/events/${createdEventId}/ticket-types/${limitedTierId}`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ totalQuantity: 2 });

      expect(badResize.status).toBe(409);
    });

    it('cancels a reservation before start_time and atomically restores availability', async () => {
      const cancelRes = await request(app)
        .patch(`/api/v1/reservations/${firstReservationId}/cancel`)
        .set('Authorization', `Bearer ${attendeeToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('cancelled');
      expect(cancelRes.body.data.cancelledAt).toBeTruthy();

      const eventDetail = await request(app).get(`/api/v1/events/${createdEventId}`);
      const limitedTier = eventDetail.body.data.ticketTypes.find(
        (t: { id: number }) => t.id === limitedTierId,
      );
      expect(limitedTier.availableQuantity).toBe(1);
    });

    it('lists attendee history, organiser attendee list with revenue totals, and supports check-in', async () => {
      const mineRes = await request(app)
        .get('/api/v1/reservations/mine')
        .set('Authorization', `Bearer ${attendeeToken}`);
      expect(mineRes.status).toBe(200);
      expect(mineRes.body.data).toHaveLength(3);

      const activeBooking = mineRes.body.data.find(
        (r: { status: string }) => r.status === 'confirmed',
      );
      expect(activeBooking).toBeTruthy();

      // Organiser views attendee list + summary aggregates.
      const orgListRes = await request(app)
        .get(`/api/v1/events/${createdEventId}/reservations`)
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(orgListRes.status).toBe(200);
      expect(orgListRes.body.data.summary.ticketsSold).toBe(2);
      expect(orgListRes.body.data.summary.totalRevenue).toBe(100);

      // Organiser checks in one attendee.
      const checkInRes = await request(app)
        .patch(`/api/v1/events/${createdEventId}/reservations/${activeBooking.id}/check-in`)
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(checkInRes.status).toBe(200);
      expect(checkInRes.body.data.status).toBe('checked_in');
      expect(checkInRes.body.data.checkedInAt).toBeTruthy();

      // Event with active reservations cannot be unpublished or hard-deleted.
      const unpublishRes = await request(app)
        .patch(`/api/v1/events/${createdEventId}/status`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ status: 'draft' });
      expect(unpublishRes.status).toBe(409);

      const deleteRes = await request(app)
        .delete(`/api/v1/events/${createdEventId}`)
        .set('Authorization', `Bearer ${organiserToken}`);
      expect(deleteRes.status).toBe(409);

      // Cancelling the event atomically cancels remaining confirmed reservations.
      const cancelEventRes = await request(app)
        .patch(`/api/v1/events/${createdEventId}/status`)
        .set('Authorization', `Bearer ${organiserToken}`)
        .send({ status: 'cancelled' });
      expect(cancelEventRes.status).toBe(200);
      expect(cancelEventRes.body.data.event.status).toBe('cancelled');
      expect(cancelEventRes.body.data.cancelledReservationsCount).toBe(1);

      // Booking on a cancelled event is rejected.
      const bookCancelled = await request(app)
        .post('/api/v1/reservations')
        .set('Authorization', `Bearer ${attendeeToken}`)
        .send({ ticketTypeId: vipTierId, quantity: 1 });
      expect(bookCancelled.status).toBe(409);
    });
  });

  describe('Admin Analytics & Banner Upload Guard', () => {
    it('serves admin overview & moderation events to admins only', async () => {
      const forbidden = await request(app)
        .get('/api/v1/admin/overview')
        .set('Authorization', `Bearer ${attendeeToken}`);
      expect(forbidden.status).toBe(403);

      const overview = await request(app)
        .get('/api/v1/admin/overview')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(overview.status).toBe(200);
      expect(overview.body.data.users.total).toBeGreaterThanOrEqual(5);
      expect(overview.body.data.events.cancelled).toBe(1);
      expect(overview.body.data.categoriesTotal).toBe(2);

      const adminEvents = await request(app)
        .get('/api/v1/admin/events')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminEvents.status).toBe(200);
      expect(adminEvents.body.data).toHaveLength(1);
    });

    it('validates MIME types and returns 503 when Cloudinary is not configured', async () => {
      const badMime = await request(app)
        .post('/api/v1/uploads/banner')
        .set('Authorization', `Bearer ${organiserToken}`)
        .attach('file', Buffer.from('not an image'), {
          filename: 'notes.txt',
          contentType: 'text/plain',
        });
      expect(badMime.status).toBe(400);

      const unconfigured = await request(app)
        .post('/api/v1/uploads/banner')
        .set('Authorization', `Bearer ${organiserToken}`)
        .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
          filename: 'banner.png',
          contentType: 'image/png',
        });
      expect(unconfigured.status).toBe(503);
      expect(unconfigured.body.error.code).toBe('SERVICE_UNAVAILABLE');
    });
  });
});
