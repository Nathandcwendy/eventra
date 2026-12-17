/**
 * Idempotent database seed script for Eventra.
 * Seeds default event categories and an initial admin account (ADR-008)
 * without duplicating existing records when re-run.
 */

import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { closeDatabasePool, db } from './connection.js';
import { categories, users } from './schema.js';

const BCRYPT_SALT_ROUNDS = 12;

const DEFAULT_CATEGORIES = [
  {
    name: 'Technology',
    slug: 'technology',
    description: 'Tech talks, hackathons, and dev meetups',
  },
  {
    name: 'Music & Concerts',
    slug: 'music-concerts',
    description: 'Live music, concerts, and festivals',
  },
  {
    name: 'Business & Networking',
    slug: 'business-networking',
    description: 'Conferences, pitch nights, and mixers',
  },
  {
    name: 'Workshops & Learning',
    slug: 'workshops-learning',
    description: 'Hands-on bootcamps and classes',
  },
  {
    name: 'Arts & Culture',
    slug: 'arts-culture',
    description: 'Exhibitions, theatre, and cultural showcases',
  },
  {
    name: 'Sports & Wellness',
    slug: 'sports-wellness',
    description: 'Fitness sessions, tournaments, and runs',
  },
  {
    name: 'Food & Drink',
    slug: 'food-drink',
    description: 'Tastings, pop-ups, and culinary experiences',
  },
  {
    name: 'Community',
    slug: 'community',
    description: 'Local meetups, charity drives, and panels',
  },
] as const;

/**
 * Inserts default categories (ignoring duplicates by slug) and ensures an admin user exists.
 */
async function seed(): Promise<void> {
  console.log('Seeding Eventra categories...');
  for (const category of DEFAULT_CATEGORIES) {
    await db
      .insert(categories)
      .values(category)
      .onDuplicateKeyUpdate({ set: { description: category.description } });
  }

  // Provision admin via env vars (or local dev defaults) — never open to public registration.
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@eventra.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'EventraAdmin123!';
  const adminName = process.env.SEED_ADMIN_NAME ?? 'Eventra Admin';

  const existingAdmin = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (existingAdmin.length === 0) {
    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);
    await db.insert(users).values({
      fullName: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  console.log('Database seed complete.');
}

seed()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabasePool();
  });
