const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { deleteObject } = require('../services/objectStorage.service');

// Legacy path retained so existing local files can still be downloaded during migration.
const RETURN_DIR = path.resolve(__dirname, '..', '..', process.env.RETURN_PHOTO_DIR || 'uploads/returns');
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(422, 'Photos must be JPG, PNG or WebP files'))),
}).array('photos', 5);

const returnPhotoUpload = (req, res, next) => upload(req, res, (err) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(422, 'Each photo must be under 5 MB'));
  if (err && err.code === 'LIMIT_UNEXPECTED_FILE') return next(new ApiError(422, 'You can attach up to 5 photos'));
  return next(err);
});

async function removeFiles(list = []) {
  await Promise.all(list.map((file) => file?.storageKey ? deleteObject(file.storageKey, 'private') : null));
}

module.exports = { returnPhotoUpload, removeFiles, RETURN_DIR };
