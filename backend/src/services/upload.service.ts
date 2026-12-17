/**
 * Cloudinary banner image upload service (ADR-011).
 * Streams in-memory buffers to Cloudinary and returns the hosted HTTPS URL.
 * Gracefully throws 503 ServiceUnavailableError if Cloudinary credentials are unset.
 */

import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { ServiceUnavailableError } from '../errors/AppError.js';

export interface UploadedBannerResult {
  url: string;
  publicId: string;
}

/** Checks whether all required Cloudinary credentials are present in env. */
export function isCloudinaryConfigured(): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

/**
 * Uploads an image buffer to Cloudinary under the `eventra/banners` folder.
 */
export async function uploadBannerToCloudinary(buffer: Buffer): Promise<UploadedBannerResult> {
  if (!isCloudinaryConfigured()) {
    throw new ServiceUnavailableError(
      'Cloudinary banner uploads are not configured on this server. Provide a banner image URL instead.',
    );
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return new Promise<UploadedBannerResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'eventra/banners',
        resource_type: 'image',
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Cloudinary upload failed without a result'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.end(buffer);
  });
}
