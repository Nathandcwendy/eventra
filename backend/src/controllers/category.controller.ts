/**
 * Category HTTP controllers for public listing and admin CRUD.
 */

import type { Request, Response } from 'express';
import { getValidated } from '../middleware/validate.js';
import {
  createNewCategory,
  deleteExistingCategory,
  listCategories,
  updateExistingCategory,
} from '../services/category.service.js';
import type { CreateCategoryBody, UpdateCategoryBody } from '../validators/category.validator.js';

/** GET /api/v1/categories */
export async function listCategoriesController(_req: Request, res: Response): Promise<void> {
  const items = await listCategories();
  res.status(200).json({ data: items });
}

/** POST /api/v1/categories */
export async function createCategoryController(_req: Request, res: Response): Promise<void> {
  const { body } = getValidated<CreateCategoryBody>(res);
  const category = await createNewCategory(body);
  res.status(201).json({ data: category });
}

/** PATCH /api/v1/categories/:id */
export async function updateCategoryController(_req: Request, res: Response): Promise<void> {
  const { body, params } = getValidated<UpdateCategoryBody, unknown, { id: number }>(res);
  const category = await updateExistingCategory(params.id, body);
  res.status(200).json({ data: category });
}

/** DELETE /api/v1/categories/:id */
export async function deleteCategoryController(_req: Request, res: Response): Promise<void> {
  const { params } = getValidated<unknown, unknown, { id: number }>(res);
  await deleteExistingCategory(params.id);
  res.status(200).json({ data: { deleted: true, id: params.id } });
}
