/**
 * Auth route definitions mounted at /api/v1/auth.
 */

import { Router } from 'express';
import {
  getMeController,
  loginController,
  registerController,
  updateMeController,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  loginBodySchema,
  registerBodySchema,
  updateMeBodySchema,
} from '../validators/auth.validator.js';

export const authRouter = Router();

authRouter.post('/register', validate({ body: registerBodySchema }), registerController);
authRouter.post('/login', validate({ body: loginBodySchema }), loginController);
authRouter.get('/me', requireAuth, getMeController);
authRouter.patch('/me', requireAuth, validate({ body: updateMeBodySchema }), updateMeController);
