const crypto = require('crypto');
const path = require('path');
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const ApiError = require('../utils/ApiError');

let client;

function config() {
  const required = ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_PUBLIC', 'R2_BUCKET_PRIVATE'];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) throw new ApiError(503, `Image storage is not configured. Set ${missing.join(', ')} in the backend environment.`);
  return {
    publicBucket: process.env.R2_BUCKET_PUBLIC,
    privateBucket: process.env.R2_BUCKET_PRIVATE,
  };
}

function getClient() {
  if (!client) {
    config();
    client = new S3Client({
      region: 'auto',
      endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return client;
}

function bucketFor(visibility) {
  const buckets = config();
  if (visibility === 'public') {
    if (!process.env.R2_PUBLIC_BASE_URL) throw new ApiError(503, 'Set R2_PUBLIC_BASE_URL to the public catalog-images domain.');
    return buckets.publicBucket;
  }
  return buckets.privateBucket;
}

const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' };

async function uploadObject(file, prefix, visibility = 'private') {
  if (!file?.buffer) throw new ApiError(422, 'The uploaded file is missing.');
  const bucket = bucketFor(visibility);
  const extension = EXTENSIONS[file.mimetype] || path.extname(file.originalname || '').toLowerCase();
  const key = `${prefix}/${crypto.randomBytes(16).toString('hex')}${extension}`;
  await getClient().send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    ...(visibility === 'public' ? { CacheControl: 'public, max-age=31536000, immutable' } : { CacheControl: 'private, no-store' }),
  }));
  file.storageKey = key;
  file.filename = key; // Keep the existing model/controller field name for file references.
  return key;
}

async function deleteObject(key, visibility = 'private') {
  if (!key || !String(key).includes('/')) return;
  await getClient().send(new DeleteObjectCommand({ Bucket: bucketFor(visibility), Key: key }));
}

async function sendObject(key, visibility, res) {
  if (!key || !String(key).includes('/')) throw new ApiError(404, 'File not found');
  const result = await getClient().send(new GetObjectCommand({ Bucket: bucketFor(visibility), Key: key }));
  if (!result.Body) throw new ApiError(404, 'File not found');
  res.setHeader('Cache-Control', visibility === 'public' ? 'public, max-age=31536000, immutable' : 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (result.ContentType) res.type(result.ContentType);
  result.Body.on('error', (error) => res.destroy(error));
  result.Body.pipe(res);
}

function publicUrl(key) {
  if (!process.env.R2_PUBLIC_BASE_URL) throw new ApiError(503, 'Set R2_PUBLIC_BASE_URL to the public catalog-images domain.');
  return `${process.env.R2_PUBLIC_BASE_URL.replace(/\/$/, '')}/${key}`;
}

function keyFromPublicUrl(url) {
  if (typeof url !== 'string' || !process.env.R2_PUBLIC_BASE_URL) return null;
  const base = process.env.R2_PUBLIC_BASE_URL.replace(/\/$/, '');
  return url.startsWith(`${base}/`) ? decodeURIComponent(url.slice(base.length + 1)) : null;
}

module.exports = { uploadObject, deleteObject, sendObject, publicUrl, keyFromPublicUrl };
