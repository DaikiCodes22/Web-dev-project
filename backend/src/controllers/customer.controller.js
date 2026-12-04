const path = require('path');
const Customer = require('../models/customer.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { UPLOAD_DIR, removePermitFile } = require('../middleware/upload.middleware');
const { uploadObject, sendObject } = require('../services/objectStorage.service');
const { required, oneOf, pagination, isFutureDate } = require('../utils/validate');

const TYPES = ['independent', 'chain', 'hospital'];

const removeFile = (file) => removePermitFile(file);

exports.list = asyncHandler(async (req, res) => {
  const { page, limit, offset } = pagination(req.query);
  const { q, status } = req.query;
  const { rows, total, summary } = await Customer.list({ q, status, limit, offset });
  res.json({ data: rows, meta: { page, limit, total, ...summary } });
});

exports.get = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Pharmacy not found');
  res.json(customer);
});

exports.mine = asyncHandler(async (req, res) => {
  const customer = await Customer.findByOwner(req.user.id);
  if (!customer) throw new ApiError(404, 'No pharmacy is linked to this login');
  res.json(customer);
});

exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  try {
    required(b, ['name', 'tin', 'streetAddress', 'city', 'postalCode', 'contactName', 'contactEmail', 'contactPhone', 'licenseNumber', 'licenseExpiry']);
    oneOf(b.storeType || 'independent', TYPES, 'storeType');
    if (!isFutureDate(b.licenseExpiry)) throw new ApiError(422, 'License expiry date must be in the future');
    if (req.file) await uploadObject(req.file, 'permits');

    const id = await Customer.create({
      ...b, storeType: b.storeType || 'independent', documentPath: req.file ? req.file.filename : null,
    });
    res.status(201).json(await Customer.findById(id));
  } catch (err) {
    await removeFile(req.file);
    throw err;
  }
});

exports.update = asyncHandler(async (req, res) => {
  const b = req.body;
  if (b.storeType) oneOf(b.storeType, TYPES, 'storeType');
  if (!(await Customer.findById(req.params.id))) throw new ApiError(404, 'Pharmacy not found');
  await Customer.update(req.params.id, b);
  res.json(await Customer.findById(req.params.id));
});

/** verify | reject | freeze | unfreeze */
const ACTIONS = { verify: 'active', reject: 'rejected', freeze: 'frozen', unfreeze: 'active' };
exports.updateStatus = asyncHandler(async (req, res) => {
  const { action, reason } = req.body;
  oneOf(action, Object.keys(ACTIONS), 'action');
  const customer = await Customer.findById(req.params.id);
  if (!customer) throw new ApiError(404, 'Pharmacy not found');

  if (action === 'verify') {
    if (customer.status !== 'pending') throw new ApiError(409, 'Only pending accounts can be verified');
    if (customer.licenseDaysLeft < 0) throw new ApiError(422, 'Cannot verify: the license has expired');
    if (!customer.hasDocument && req.body.skipDocumentCheck !== true) throw new ApiError(422, 'Upload the LTO/FDA permit before verifying this account');
  }
  if (action === 'reject' && !reason) throw new ApiError(422, 'Please provide a reason for rejecting this account');
  if (action === 'freeze' && customer.status !== 'active') throw new ApiError(409, 'Only active accounts can be frozen');
  if (action === 'unfreeze' && customer.status !== 'frozen') throw new ApiError(409, 'Account is not frozen');

  await Customer.setStatus(customer.id, ACTIONS[action], { adminId: req.user.id, reason });
  res.json(await Customer.findById(customer.id));
});

exports.uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(422, 'Attach the permit file in the "permit" field');
  if (!(await Customer.findById(req.params.id))) { await removeFile(req.file); throw new ApiError(404, 'Pharmacy not found'); }
  const previous = await Customer.getDocumentPath(req.params.id);
  try {
    await uploadObject(req.file, 'permits');
    await Customer.setDocument(req.params.id, req.file.filename);
  } catch (err) {
    await removeFile(req.file);
    throw err;
  }
  if (previous && previous.includes('/')) await removePermitFile(previous);
  res.json(await Customer.findById(req.params.id));
});

// Permits are private: only streamed to authenticated admins, never served as public static files
exports.downloadDocument = asyncHandler(async (req, res) => {
  const file = await Customer.getDocumentPath(req.params.id);
  if (!file) throw new ApiError(404, 'No permit on file');
  if (file.includes('/')) return sendObject(file, 'private', res);
  res.sendFile(path.join(UPLOAD_DIR, path.basename(file)));
});
