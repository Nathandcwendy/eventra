/**
 * Category repository isolating MySQL queries against `categories` and `event_categories`.
 */

import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/connection.js';
import { categories, eventCategories, events, type Category } from '../db/schema.js';

export interface CategoryWithEventCount extends Category {
  publishedEventCount: number;
}

/** Lists all categories ordered alphabetically with counts of published events. */
export async function listCategoriesWithCounts(): Promise<CategoryWithEventCount[]> {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      createdAt: categories.createdAt,
      updatedAt: categories.updatedAt,
      publishedEventCount: sql<number>`COUNT(DISTINCT CASE WHEN ${events.status} = 'published' THEN ${events.id} END)`,
    })
    .from(categories)
    .leftJoin(eventCategories, eq(categories.id, eventCategories.categoryId))
    .leftJoin(events, eq(eventCategories.eventId, events.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.name));

  return rows.map((row) => ({
    ...row,
    publishedEventCount: Number(row.publishedEventCount),
  }));
}

/** Finds a single category by ID. */
export async function findCategoryById(id: number): Promise<Category | null> {
  const rows = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Finds a category by name or slug (used to detect duplicates cleanly). */
export async function findCategoryBySlugOrName(
  slug: string,
  name: string,
): Promise<Category | null> {
  const rows = await db
    .select()
    .from(categories)
    .where(sql`${categories.slug} = ${slug} OR LOWER(${categories.name}) = LOWER(${name})`)
    .limit(1);
  return rows[0] ?? null;
}

/** Fetches all categories matching the provided IDs (used to validate event categoryIds). */
export async function findCategoriesByIds(ids: number[]): Promise<Category[]> {
  if (ids.length === 0) {
    return [];
  }
  return db.select().from(categories).where(inArray(categories.id, ids));
}

/** Inserts a new category and returns the persisted row. */
export async function createCategory(data: {
  name: string;
  slug: string;
  description: string | null;
}): Promise<Category> {
  const [result] = await db.insert(categories).values(data);
  const created = await findCategoryById(Number(result.insertId));
  if (!created) {
    throw new Error('Failed to load newly created category');
  }
  return created;
}

/** Updates an existing category by ID. */
export async function updateCategoryById(
  id: number,
  updates: Partial<{ name: string; slug: string; description: string | null }>,
): Promise<Category | null> {
  await db.update(categories).set(updates).where(eq(categories.id, id));
  return findCategoryById(id);
}

/** Counts how many events currently reference a category (guards delete). */
export async function countEventsUsingCategory(categoryId: number): Promise<number> {
  const rows = await db
    .select({ total: count() })
    .from(eventCategories)
    .where(and(eq(eventCategories.categoryId, categoryId)));
  return Number(rows[0]?.total ?? 0);
}

/** Deletes a category by ID. */
export async function deleteCategoryById(id: number): Promise<void> {
  await db.delete(categories).where(eq(categories.id, id));
}
