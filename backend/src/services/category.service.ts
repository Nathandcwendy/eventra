/**
 * Category service handling public category listing and admin CRUD with
 * duplicate slug/name checks and active-event deletion protection.
 */

import type { Category } from '../db/schema.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors/AppError.js';
import {
  countEventsUsingCategory,
  createCategory,
  deleteCategoryById,
  findCategoryById,
  findCategoryBySlugOrName,
  listCategoriesWithCounts,
  updateCategoryById,
  type CategoryWithEventCount,
} from '../repositories/category.repository.js';
import { slugify } from '../utils/slug.js';
import type { CreateCategoryBody, UpdateCategoryBody } from '../validators/category.validator.js';

/** Lists all categories alongside their published event counts. */
export async function listCategories(): Promise<CategoryWithEventCount[]> {
  return listCategoriesWithCounts();
}

/** Admin: creates a new unique category with auto-generated slug. */
export async function createNewCategory(input: CreateCategoryBody): Promise<Category> {
  const slug = slugify(input.name);
  if (!slug) {
    throw new ValidationError('Category name must contain alphanumeric characters');
  }

  const duplicate = await findCategoryBySlugOrName(slug, input.name);
  if (duplicate) {
    throw new ConflictError('A category with this name or slug already exists');
  }

  return createCategory({
    name: input.name,
    slug,
    description: input.description ?? null,
  });
}

/** Admin: updates a category's name/slug and/or description. */
export async function updateExistingCategory(
  id: number,
  input: UpdateCategoryBody,
): Promise<Category> {
  const existing = await findCategoryById(id);
  if (!existing) {
    throw new NotFoundError('Category not found');
  }

  const updates: Partial<{ name: string; slug: string; description: string | null }> = {};

  if (input.name !== undefined) {
    const slug = slugify(input.name);
    if (!slug) {
      throw new ValidationError('Category name must contain alphanumeric characters');
    }
    const duplicate = await findCategoryBySlugOrName(slug, input.name);
    if (duplicate && duplicate.id !== id) {
      throw new ConflictError('Another category with this name or slug already exists');
    }
    updates.name = input.name;
    updates.slug = slug;
  }

  if (input.description !== undefined) {
    updates.description = input.description;
  }

  const updated = await updateCategoryById(id, updates);
  if (!updated) {
    throw new NotFoundError('Category not found');
  }
  return updated;
}

/** Admin: deletes a category only when zero events reference it. */
export async function deleteExistingCategory(id: number): Promise<void> {
  const existing = await findCategoryById(id);
  if (!existing) {
    throw new NotFoundError('Category not found');
  }

  const linkedEvents = await countEventsUsingCategory(id);
  if (linkedEvents > 0) {
    throw new ConflictError(
      'Cannot delete a category that is currently assigned to one or more events',
      { linkedEvents },
    );
  }

  await deleteCategoryById(id);
}
