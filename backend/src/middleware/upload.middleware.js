const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { deleteObject } = require('../services/objectStorage.service');

// Legacy path retained so existing local files can still be downloaded during migration.
const UPLOAD_DIR = path.resolve(__dirname, '..', '..', process.env.PERMIT_IMAGE_DIR || 'uploads/permits');
const EXT = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };

const permitUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(422, 'Permit must be a PDF, JPG or PNG file'))),
});

const removePermitFile = async (file) => {
  if (file?.storageKey) await deleteObject(file.storageKey, 'private');
  else if (typeof file === 'string' && file.includes('/')) await deleteObject(file, 'private');
};

module.exports = { permitUpload, UPLOAD_DIR, removePermitFile };
