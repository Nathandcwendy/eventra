/**
 * Organiser profile repository isolating MySQL queries against `organiser_profiles`.
 */

import { and, count, eq } from 'drizzle-orm';
import { db, type Database } from '../db/connection.js';
import {
  events,
  organiserProfiles,
  users,
  type NewOrganiserProfile,
  type OrganiserProfile,
} from '../db/schema.js';

type DbExecutor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

export interface PublicOrganiserRecord {
  userId: number;
  fullName: string;
  organisationName: string;
  bio: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  logoUrl: string | null;
  publishedEventsCount: number;
  createdAt: Date;
}

/** Finds an organiser profile by its owning user_id (1:1 relationship). */
export async function findOrganiserProfileByUserId(
  userId: number,
  executor: DbExecutor = db,
): Promise<OrganiserProfile | null> {
  const rows = await executor
    .select()
    .from(organiserProfiles)
    .where(eq(organiserProfiles.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

/** Inserts a new organiser profile row and returns it. */
export async function createOrganiserProfile(
  data: NewOrganiserProfile,
  executor: DbExecutor = db,
): Promise<OrganiserProfile> {
  await executor.insert(organiserProfiles).values(data);
  const created = await findOrganiserProfileByUserId(data.userId, executor);
  if (!created) {
    throw new Error('Failed to load newly created organiser profile');
  }
  return created;
}

/** Updates an existing organiser profile by user_id. */
export async function updateOrganiserProfileByUserId(
  userId: number,
  updates: Partial<Omit<NewOrganiserProfile, 'id' | 'userId'>>,
  executor: DbExecutor = db,
): Promise<OrganiserProfile | null> {
  await executor.update(organiserProfiles).set(updates).where(eq(organiserProfiles.userId, userId));
  return findOrganiserProfileByUserId(userId, executor);
}

/**
 * Fetches a public organiser summary joined with their published event count.
 */
export async function findPublicOrganiserByUserId(
  userId: number,
): Promise<PublicOrganiserRecord | null> {
  const rows = await db
    .select({
      userId: organiserProfiles.userId,
      fullName: users.fullName,
      organisationName: organiserProfiles.organisationName,
      bio: organiserProfiles.bio,
      websiteUrl: organiserProfiles.websiteUrl,
      contactEmail: organiserProfiles.contactEmail,
      logoUrl: organiserProfiles.logoUrl,
      createdAt: organiserProfiles.createdAt,
      publishedEventsCount: count(events.id),
    })
    .from(organiserProfiles)
    .innerJoin(users, eq(organiserProfiles.userId, users.id))
    .leftJoin(
      events,
      and(eq(events.organiserId, organiserProfiles.userId), eq(events.status, 'published')),
    )
    .where(eq(organiserProfiles.userId, userId))
    .groupBy(
      organiserProfiles.userId,
      users.fullName,
      organiserProfiles.organisationName,
      organiserProfiles.bio,
      organiserProfiles.websiteUrl,
      organiserProfiles.contactEmail,
      organiserProfiles.logoUrl,
      organiserProfiles.createdAt,
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    ...row,
    publishedEventsCount: Number(row.publishedEventsCount),
  };
}
