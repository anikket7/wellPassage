import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_FILE_BYTES = env.MAX_UPLOAD_MB * 1024 * 1024;
const MAX_FILES_PER_REQUEST = 10;

export function detectMagicMime(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;

  // PDF: %PDF-
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return 'application/pdf';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_BYTES,
    files: MAX_FILES_PER_REQUEST,
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Unsupported file type. Allowed: PDF, JPG, PNG.'));
    }
    return cb(null, true);
  },
});

export function uploadMedicalFiles(fieldName = 'files') {
  const middleware = upload.array(fieldName, MAX_FILES_PER_REQUEST);

  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(400, `File exceeds ${env.MAX_UPLOAD_MB} MB limit`));
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          return next(
            new ApiError(400, `Maximum ${MAX_FILES_PER_REQUEST} files allowed per request`)
          );
        }
        return next(new ApiError(400, err.message));
      }
      if (err) return next(err);

      const files = req.files || [];
      for (const file of files) {
        const magicMime = detectMagicMime(file.buffer);
        if (!magicMime || !ALLOWED_MIME_TYPES.includes(magicMime)) {
          return next(
            new ApiError(
              400,
              `File "${file.originalname}" failed magic-byte signature verification`
            )
          );
        }
        if (magicMime !== file.mimetype) {
          return next(
            new ApiError(
              400,
              `File "${file.originalname}" content (${magicMime}) does not match declared MIME type (${file.mimetype})`
            )
          );
        }
      }

      return next();
    });
  };
}
