const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { deleteObject, keyFromPublicUrl } = require('../services/objectStorage.service');

// Retained only to serve product photos saved before the R2 migration.
const PRODUCT_DIR = path.resolve(__dirname, '..', '..', process.env.PRODUCT_IMAGE_DIR || 'uploads/products');
fs.mkdirSync(PRODUCT_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const MAX_BYTES = 5 * 1024 * 1024;
const PUBLIC_PATH = '/api/uploads/products';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(422, 'The image must be a JPG, PNG or WebP file'))),
}).single('image');

const productImageUpload = (req, res, next) => upload(req, res, (err) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(422, 'The image is too large (max 5 MB)'));
  return next(err);
});

async function removeFile(ref) {
  const key = typeof ref === 'string' ? keyFromPublicUrl(ref) : ref?.storageKey;
  if (key) await deleteObject(key, 'public');
}

module.exports = { productImageUpload, PRODUCT_DIR, PUBLIC_PATH, removeFile };
