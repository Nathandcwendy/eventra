/**
 * Multer file-upload middleware for event banner images (ADR-011).
 * Uses in-memory buffers (never local disk) with strict MIME type and 5 MB limits
 * before streaming validated images to Cloudinary.
 */

import multer from 'multer';
import { ValidationError } from '../errors/AppError.js';

const MAX_BANNER_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Express middleware accepting a single image file in multipart form field "file".
 */
export const uploadBannerMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_BANNER_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(new ValidationError('Only JPEG, PNG, and WebP image files are allowed'));
      return;
    }
    cb(null, true);
  },
}).single('file');
