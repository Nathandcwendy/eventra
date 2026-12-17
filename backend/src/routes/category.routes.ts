/**
 * Category routes mounted at /api/v1/categories.
 */

import { Router } from 'express';
import {
  createCategoryController,
  deleteCategoryController,
  listCategoriesController,
  updateCategoryController,
} from '../controllers/category.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createCategoryBodySchema,
  updateCategoryBodySchema,
} from '../validators/category.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

export const categoryRouter = Router();

categoryRouter.get('/', listCategoriesController);
categoryRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: createCategoryBodySchema }),
  createCategoryController,
);
categoryRouter.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateCategoryBodySchema }),
  updateCategoryController,
);
categoryRouter.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  deleteCategoryController,
);
