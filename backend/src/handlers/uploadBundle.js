const {PutObjectCommand, GetObjectCommand} = require('@aws-sdk/client-s3');
const {getSignedUrl} = require('@aws-sdk/s3-request-presigner');
const s3 = require('../s3Client');
const config = require('../config');

/**
 * POST /upload
 *
 * Request body:
 * {
 *   version: 3,
 *   notes: "Fixed login bug",
 *   apiKey: "your-admin-key"
 * }
 *
 * Response:
 * {
 *   success: true,
 *   uploadUrl: "https://s3-presigned-url-for-PUT...",
 *   version: 3
 * }
 *
 * Flow:
 * 1. Client call /upload → dapat presigned PUT URL
 * 2. Client upload bundle.zip ke presigned URL
 * 3. Metadata otomatis di-update di S3
 */
async function uploadBundle({version, notes, apiKey}) {
  // Validasi API key
  if (apiKey !== config.adminApiKey) {
    throw new Error('Unauthorized: Invalid API key');
  }

  // Paksa integer
  version = parseInt(version, 10);
  if (!version || isNaN(version)) {
    throw new Error('version (integer) is required');
  }

  const bundleKey = `${config.bundlePrefix}v${version}/bundle.zip`;
  const now = new Date().toISOString();

  // Generate presigned URL untuk upload bundle
  const putCommand = new PutObjectCommand({
    Bucket: config.s3Bucket,
    Key: bundleKey,
    ContentType: 'application/zip',
  });

  const uploadUrl = await getSignedUrl(s3, putCommand, {expiresIn: 900});

  // Update current metadata
  const metadata = {
    version,
    notes: notes || '',
    releasedAt: now,
    bundleKey,
  };

  await s3.send(new PutObjectCommand({
    Bucket: config.s3Bucket,
    Key: config.metadataKey,
    Body: JSON.stringify(metadata),
    ContentType: 'application/json',
  }));

  // Update versions list
  let versions = [];
  try {
    const res = await s3.send(new GetObjectCommand({
      Bucket: config.s3Bucket,
      Key: config.versionsKey,
    }));
    const body = await res.Body.transformToString();
    versions = JSON.parse(body);
  } catch (err) {
    // First version, empty list
  }

  versions.push(metadata);

  await s3.send(new PutObjectCommand({
    Bucket: config.s3Bucket,
    Key: config.versionsKey,
    Body: JSON.stringify(versions),
    ContentType: 'application/json',
  }));

  return {
    success: true,
    uploadUrl,
    version,
    message: `Version ${version} registered. Upload bundle.zip to the uploadUrl.`,
  };
}

module.exports = {uploadBundle};
