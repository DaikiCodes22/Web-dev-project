const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const DELIVERY_DIR = path.resolve(__dirname, '..', '..', process.env.DELIVERY_PHOTO_DIR || 'uploads/delivery');
fs.mkdirSync(DELIVERY_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, DELIVERY_DIR),
    filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}${EXT[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(422, 'Proof of delivery must be a JPG, PNG or WebP image'))),
}).single('proof');

const deliveryPhotoUpload = (req, res, next) => upload(req, res, (err) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(422, 'Proof of delivery must be under 5 MB'));
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') return next(new ApiError(422, 'Upload one proof of delivery image'));
  return next(err);
});

function removeFile(file) {
  if (!file?.filename) return;
  try { fs.unlinkSync(path.join(DELIVERY_DIR, path.basename(file.filename))); } catch { /* already gone */ }
}

module.exports = { deliveryPhotoUpload, removeFile, DELIVERY_DIR };
