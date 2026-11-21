import cloudinary from '../config/cloudinary.js';
import { config } from '../config/env.js';
import { AppError } from './AppError.js';

export async function uploadImage(file) {
  if (!file) return '';

  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(503, 'Image uploads are not configured on this server', 'UPLOAD_NOT_CONFIGURED');
  }

  const dataUri = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

  try {
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'campus-lost-found',
      resource_type: 'image',
      transformation: [{ width: 1200, height: 1200, crop: 'limit' }]
    });
    return result.secure_url;
  } catch {
    throw new AppError(502, 'The image could not be uploaded. Please try again', 'UPLOAD_FAILED');
  }
}
