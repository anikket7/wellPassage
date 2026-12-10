import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import env from '../config/env.js';
import logger from '../config/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_UPLOAD_ROOT = path.resolve(__dirname, '../../uploads');

if (env.STORAGE_DRIVER === 'cloudinary' && env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export function sanitizeFilename(originalname = 'document') {
  const base = path.basename(originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(-120) || 'document';
}

export async function uploadFile({ buffer, originalname, mimeType, folder = 'records' }) {
  const safeName = sanitizeFilename(originalname);

  if (env.STORAGE_DRIVER === 'cloudinary' && env.CLOUDINARY_CLOUD_NAME) {
    const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `sehatsetu/${folder}`,
          resource_type: resourceType,
          public_id: `${randomUUID()}-${safeName}`,
        },
        (error, res) => {
          if (error) reject(error);
          else resolve(res);
        }
      );
      stream.end(buffer);
    });

    return {
      fileUrl: result.secure_url,
      filePublicId: result.public_id,
      driver: 'cloudinary',
    };
  }

  const targetDir = path.join(LOCAL_UPLOAD_ROOT, folder);
  await fs.mkdir(targetDir, { recursive: true });
  const key = `${randomUUID()}-${safeName}`;
  const fullPath = path.join(targetDir, key);
  await fs.writeFile(fullPath, buffer);

  return {
    fileUrl: `local://${folder}/${key}`,
    filePublicId: `${folder}/${key}`,
    driver: 'local',
  };
}

export async function readStoredFile({ fileUrl, filePublicId, mimeType }) {
  if (fileUrl?.startsWith('local://') || (!fileUrl?.startsWith('http') && filePublicId)) {
    const rel = filePublicId || fileUrl.replace('local://', '');
    const fullPath = path.resolve(LOCAL_UPLOAD_ROOT, rel);
    if (!fullPath.startsWith(LOCAL_UPLOAD_ROOT)) {
      throw new Error('Invalid storage path');
    }
    return fs.readFile(fullPath);
  }

  if (fileUrl?.startsWith('http')) {
    const res = await fetch(fileUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch remote file (${res.status})`);
    }
    const arr = await res.arrayBuffer();
    return Buffer.from(arr);
  }

  throw new Error(`Unsupported file URL (${mimeType || 'unknown'})`);
}

export async function deleteFile({ fileUrl, filePublicId, mimeType }) {
  try {
    if (fileUrl?.startsWith('local://') || (!fileUrl?.startsWith('http') && filePublicId)) {
      const rel = filePublicId || fileUrl.replace('local://', '');
      const fullPath = path.resolve(LOCAL_UPLOAD_ROOT, rel);
      if (fullPath.startsWith(LOCAL_UPLOAD_ROOT)) {
        await fs.unlink(fullPath).catch(() => {});
      }
      return;
    }

    if (env.STORAGE_DRIVER === 'cloudinary' && filePublicId) {
      const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';
      await cloudinary.uploader.destroy(filePublicId, { resource_type: resourceType });
    }
  } catch (err) {
    logger.warn({ err: err.message, filePublicId }, 'Storage delete warning');
  }
}
