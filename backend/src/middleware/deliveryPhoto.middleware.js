const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { deleteObject } = require('../services/objectStorage.service');

// Legacy path retained so existing local files can still be downloaded during migration.
const DELIVERY_DIR = path.resolve(__dirname, '..', '..', process.env.DELIVERY_PHOTO_DIR || 'uploads/delivery');
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(422, 'Proof of delivery must be a JPG, PNG or WebP image'))),
}).single('proof');

const deliveryPhotoUpload = (req, res, next) => upload(req, res, (err) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(422, 'Proof of delivery must be under 5 MB'));
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') return next(new ApiError(422, 'Upload one proof of delivery image'));
  return next(err);
});

async function removeFile(file) {
  if (file?.storageKey) await deleteObject(file.storageKey, 'private');
  else if (typeof file === 'string' && file.includes('/')) await deleteObject(file, 'private');
}

module.exports = { deliveryPhotoUpload, removeFile, DELIVERY_DIR };
