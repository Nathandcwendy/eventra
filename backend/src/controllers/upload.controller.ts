/**
 * Media upload HTTP controller for Cloudinary event banner uploads (ADR-011).
 */

import type { Request, Response } from 'express';
import { ValidationError } from '../errors/AppError.js';
import { uploadBannerToCloudinary } from '../services/upload.service.js';

/** POST /api/v1/uploads/banner */
export async function uploadBannerController(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new ValidationError('Please upload an image file in the "file" field');
  }

  const uploaded = await uploadBannerToCloudinary(req.file.buffer);
  res.status(201).json({ data: uploaded });
}
