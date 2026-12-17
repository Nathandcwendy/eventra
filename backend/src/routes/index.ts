/**
 * Central /api/v1 router combining all domain sub-routers (ADR-016, ADR-017).
 */

import { Router } from 'express';
import { adminRouter } from './admin.routes.js';
import { authRouter } from './auth.routes.js';
import { categoryRouter } from './category.routes.js';
import { eventRouter } from './event.routes.js';
import { organiserProfileRouter, publicOrganisersRouter } from './organiserProfile.routes.js';
import { reservationRouter } from './reservation.routes.js';
import { uploadRouter } from './upload.routes.js';

export const apiV1Router = Router();

apiV1Router.use('/auth', authRouter);
apiV1Router.use('/organiser-profile', organiserProfileRouter);
apiV1Router.use('/organisers', publicOrganisersRouter);
apiV1Router.use('/categories', categoryRouter);
apiV1Router.use('/events', eventRouter);
apiV1Router.use('/reservations', reservationRouter);
apiV1Router.use('/admin', adminRouter);
apiV1Router.use('/uploads', uploadRouter);
