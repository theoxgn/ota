const {GetObjectCommand} = require('@aws-sdk/client-s3');
const {getSignedUrl} = require('@aws-sdk/s3-request-presigner');
const s3 = require('../s3Client');
const config = require('../config');

/**
 * GET /update
 *
 * Mengembalikan info versi terbaru yang aktif.
 * Response:
 * {
 *   version: 2,
 *   bundleUrl: "https://s3-presigned-url...",
 *   releasedAt: "2026-06-18T00:00:00Z",
 *   notes: "Bug fixes"
 * }
 */
async function getUpdateInfo() {
  // Ambil metadata versi aktif dari S3
  const command = new GetObjectCommand({
    Bucket: config.s3Bucket,
    Key: config.metadataKey,
  });

  let metadata;
  try {
    const response = await s3.send(command);
    const body = await response.Body.transformToString();
    metadata = JSON.parse(body);
  } catch (err) {
    if (err.name === 'NoSuchKey') {
      return {version: 0, bundleUrl: null, message: 'No update available'};
    }
    throw err;
  }

  // Generate presigned URL untuk download bundle (valid 1 jam)
  const bundleCommand = new GetObjectCommand({
    Bucket: config.s3Bucket,
    Key: `${config.bundlePrefix}v${metadata.version}/bundle.zip`,
  });

  const bundleUrl = await getSignedUrl(s3, bundleCommand, {expiresIn: 3600});

  return {
    version: parseInt(metadata.version, 10),
    bundleUrl,
    releasedAt: metadata.releasedAt,
    notes: metadata.notes || '',
  };
}

module.exports = {getUpdateInfo};
