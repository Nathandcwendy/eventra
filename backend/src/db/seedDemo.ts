/**
 * Optional idempotent demo data seeder (`npm run db:seed:demo`) (ADR-022).
 * Populates realistic organisers, attendee, upcoming & completed events,
 * ticket tiers, and sample reservations for local previews, screenshots, and demos.
 * Safe to run multiple times without creating duplicate demo records.
 */

import bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { closeDatabasePool, db } from './connection.js';
import {
  categories,
  eventCategories,
  events,
  organiserProfiles,
  reservations,
  ticketTypes,
  users,
} from './schema.js';

const SALT_ROUNDS = 10;

async function ensureUser(params: {
  fullName: string;
  email: string;
  password: string;
  role: 'attendee' | 'organiser' | 'admin';
}): Promise<number> {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, params.email))
    .limit(1);

  if (existing[0]) {
    return existing[0].id;
  }

  const passwordHash = await bcrypt.hash(params.password, SALT_ROUNDS);
  const [inserted] = await db.insert(users).values({
    fullName: params.fullName,
    email: params.email,
    passwordHash,
    role: params.role,
  });
  return Number(inserted.insertId);
}

async function ensureOrganiserProfile(params: {
  userId: number;
  organisationName: string;
  bio: string;
  websiteUrl: string;
  contactEmail: string;
}): Promise<void> {
  const existing = await db
    .select({ id: organiserProfiles.id })
    .from(organiserProfiles)
    .where(eq(organiserProfiles.userId, params.userId))
    .limit(1);

  if (!existing[0]) {
    await db.insert(organiserProfiles).values(params);
  }
}

async function seedDemo(): Promise<void> {
  console.log('Seeding Eventra demo dataset...');

  const allCategories = await db.select().from(categories);
  if (allCategories.length === 0) {
    throw new Error('No categories found. Run `npm run db:seed` before `npm run db:seed:demo`.');
  }
  const catBySlug = new Map(allCategories.map((c) => [c.slug, c.id]));

  const adaId = await ensureUser({
    fullName: 'Ada Okafor',
    email: 'ada@eventra.demo',
    password: 'DemoUser123!',
    role: 'organiser',
  });
  await ensureOrganiserProfile({
    userId: adaId,
    organisationName: 'Horizon Tech Collective',
    bio: 'Producing developer conferences, engineering summits, and hands-on coding bootcamps across West Africa.',
    websiteUrl: 'https://horizon-collective.example.com',
    contactEmail: 'hello@horizon-collective.example.com',
  });

  const marcusId = await ensureUser({
    fullName: 'Marcus Vance',
    email: 'marcus@eventra.demo',
    password: 'DemoUser123!',
    role: 'organiser',
  });
  await ensureOrganiserProfile({
    userId: marcusId,
    organisationName: 'Pulse Live Studios',
    bio: 'Curating intimate acoustic nights, jazz rooftops, and independent music festivals.',
    websiteUrl: 'https://pulselive.example.com',
    contactEmail: 'bookings@pulselive.example.com',
  });

  const attendeeId = await ensureUser({
    fullName: 'Samira Mensah',
    email: 'samira@eventra.demo',
    password: 'DemoUser123!',
    role: 'attendee',
  });

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const demoEvents = [
    {
      slug: 'demo-fullstack-builders-summit',
      organiserId: adaId,
      title: 'Full-Stack Builders Summit 2027',
      description:
        'A full-day engineering conference covering TypeScript architecture, MySQL performance tuning, modern React patterns, and live deployment clinics. Includes lunch, lightning talks, and networking mixer.',
      venueName: 'Landmark Event Centre',
      venueAddress: 'Plot 2 & 3 Water Corporation Drive, Victoria Island',
      city: 'Lagos',
      startTime: new Date(now + 14 * dayMs),
      endTime: new Date(now + 14 * dayMs + 8 * 60 * 60 * 1000),
      bannerImageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      status: 'published' as const,
      categorySlugs: ['technology', 'workshops-learning'],
      tiers: [
        {
          name: 'Early Bird',
          description: 'Discounted early pass',
          price: '35.00',
          totalQuantity: 50,
          availableQuantity: 48,
        },
        {
          name: 'General Admission',
          description: 'Full conference access + lunch',
          price: '65.00',
          totalQuantity: 150,
          availableQuantity: 150,
        },
        {
          name: 'VIP Speaker Lounge',
          description: 'Front-row seating + speaker dinner',
          price: '140.00',
          totalQuantity: 25,
          availableQuantity: 25,
        },
      ],
    },
    {
      slug: 'demo-rooftop-jazz-soul-sessions',
      organiserId: marcusId,
      title: 'Sunset Rooftop Jazz & Soul Sessions',
      description:
        'An intimate open-air evening featuring live brass ensembles, neo-soul vocalists, and curated mocktails overlooking the skyline.',
      venueName: 'Skyline Terrace',
      venueAddress: '48 Marina Promenade',
      city: 'Accra',
      startTime: new Date(now + 9 * dayMs),
      endTime: new Date(now + 9 * dayMs + 4 * 60 * 60 * 1000),
      bannerImageUrl:
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      status: 'published' as const,
      categorySlugs: ['music-concerts', 'arts-culture'],
      tiers: [
        {
          name: 'Standard Entry',
          description: 'Terrace standing & lounge access',
          price: '25.00',
          totalQuantity: 80,
          availableQuantity: 78,
        },
        {
          name: 'Reserved Table Seat',
          description: 'Guaranteed front-stage seating',
          price: '55.00',
          totalQuantity: 30,
          availableQuantity: 30,
        },
      ],
    },
    {
      slug: 'demo-founders-product-mixer',
      organiserId: adaId,
      title: 'Founders & Product Designers Mixer',
      description:
        'Connect with early-stage founders, product managers, and UX engineers for candid product teardown demos and open networking.',
      venueName: 'The Foundry Hub',
      venueAddress: '19 Innovation Avenue, Yaba',
      city: 'Lagos',
      startTime: new Date(now + 21 * dayMs),
      endTime: new Date(now + 21 * dayMs + 3 * 60 * 60 * 1000),
      bannerImageUrl:
        'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
      status: 'published' as const,
      categorySlugs: ['business-networking', 'community'],
      tiers: [
        {
          name: 'Community RSVP',
          description: 'Free entry with registration',
          price: '0.00',
          totalQuantity: 100,
          availableQuantity: 99,
        },
      ],
    },
    {
      slug: 'demo-weekend-sql-react-bootcamp',
      organiserId: adaId,
      title: 'Hands-On MySQL & React Architecture Workshop',
      description:
        'Build and deploy a production-ready relational API and responsive React frontend in one focused Saturday session.',
      venueName: 'Civic Tech Studio',
      venueAddress: '12 Ring Road Central',
      city: 'Abuja',
      startTime: new Date(now + 30 * dayMs),
      endTime: new Date(now + 30 * dayMs + 6 * 60 * 60 * 1000),
      bannerImageUrl: null,
      status: 'published' as const,
      categorySlugs: ['workshops-learning', 'technology'],
      tiers: [
        {
          name: 'Student Seat',
          description: 'Subsidised seat for learners',
          price: '15.00',
          totalQuantity: 40,
          availableQuantity: 40,
        },
        {
          name: 'Professional Seat',
          description: 'Includes workbook & code review',
          price: '45.00',
          totalQuantity: 40,
          availableQuantity: 40,
        },
      ],
    },
    {
      slug: 'demo-autumn-indie-showcase-past',
      organiserId: marcusId,
      title: 'Autumn Acoustic & Poetry Showcase',
      description:
        'A past showcase celebrating local songwriters and spoken-word artists (demonstrates Eventra past/completed event views).',
      venueName: 'Studio 14 Auditorium',
      venueAddress: '14 Arts Quarter',
      city: 'Accra',
      startTime: new Date(now - 10 * dayMs),
      endTime: new Date(now - 10 * dayMs + 3 * 60 * 60 * 1000),
      bannerImageUrl:
        'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
      status: 'completed' as const,
      categorySlugs: ['music-concerts', 'arts-culture'],
      tiers: [
        {
          name: 'General Pass',
          description: 'Standard auditorium seat',
          price: '20.00',
          totalQuantity: 60,
          availableQuantity: 10,
        },
      ],
    },
  ];

  let firstEventId = 0;
  let firstTierId = 0;

  for (const item of demoEvents) {
    const existing = await db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.slug, item.slug))
      .limit(1);

    if (existing[0]) {
      continue;
    }

    const [inserted] = await db.insert(events).values({
      organiserId: item.organiserId,
      title: item.title,
      slug: item.slug,
      description: item.description,
      venueName: item.venueName,
      venueAddress: item.venueAddress,
      city: item.city,
      startTime: item.startTime,
      endTime: item.endTime,
      bannerImageUrl: item.bannerImageUrl,
      status: item.status,
    });
    const eventId = Number(inserted.insertId);

    const catIds = item.categorySlugs
      .map((slug) => catBySlug.get(slug))
      .filter((id): id is number => id !== undefined);
    if (catIds.length > 0) {
      await db
        .insert(eventCategories)
        .values(catIds.map((categoryId) => ({ eventId, categoryId })));
    }

    for (const tier of item.tiers) {
      const [tierRes] = await db.insert(ticketTypes).values({
        eventId,
        ...tier,
      });
      if (item.slug === 'demo-fullstack-builders-summit' && tier.name === 'Early Bird') {
        firstEventId = eventId;
        firstTierId = Number(tierRes.insertId);
      }
    }
  }

  // Create one sample confirmed reservation for Samira if not already present.
  if (firstEventId > 0 && firstTierId > 0) {
    const existingRef = await db
      .select({ id: reservations.id })
      .from(reservations)
      .where(eq(reservations.bookingReference, 'EVT-DEMO01'))
      .limit(1);

    if (!existingRef[0]) {
      await db.insert(reservations).values({
        bookingReference: 'EVT-DEMO01',
        userId: attendeeId,
        eventId: firstEventId,
        ticketTypeId: firstTierId,
        quantity: 2,
        unitPrice: '35.00',
        totalAmount: '70.00',
        status: 'confirmed',
      });
    }
  }

  console.log('Demo seed complete! Demo credentials (password: DemoUser123!):');
  console.log('  Organiser 1: ada@eventra.demo');
  console.log('  Organiser 2: marcus@eventra.demo');
  console.log('  Attendee:    samira@eventra.demo');
}

seedDemo()
  .catch((error: unknown) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabasePool();
  });
