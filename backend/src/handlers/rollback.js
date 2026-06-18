const {PutObjectCommand, GetObjectCommand} = require('@aws-sdk/client-s3');
const s3 = require('../s3Client');
const config = require('../config');

/**
 * POST /rollback
 *
 * Request body:
 * {
 *   version: 1,
 *   apiKey: "your-admin-key"
 * }
 *
 * Response:
 * {
 *   success: true,
 *   currentVersion: 1
 * }
 */
async function rollbackVersion({version, apiKey}) {
  // Validasi API key
  if (apiKey !== config.adminApiKey) {
    throw new Error('Unauthorized: Invalid API key');
  }

  // Paksa integer
  version = parseInt(version, 10);
  if (!version || isNaN(version)) {
    throw new Error('version (integer) is required');
  }

  // Cek apakah versi tersebut ada di versions list
  let versions = [];
  try {
    const res = await s3.send(new GetObjectCommand({
      Bucket: config.s3Bucket,
      Key: config.versionsKey,
    }));
    const body = await res.Body.transformToString();
    versions = JSON.parse(body);
  } catch (err) {
    throw new Error('No versions found');
  }

  const targetVersion = versions.find(v => v.version === version);
  if (!targetVersion) {
    throw new Error(`Version ${version} not found`);
  }

  // Update current metadata ke versi target
  await s3.send(new PutObjectCommand({
    Bucket: config.s3Bucket,
    Key: config.metadataKey,
    Body: JSON.stringify(targetVersion),
    ContentType: 'application/json',
  }));

  return {
    success: true,
    currentVersion: version,
    message: `Rolled back to version ${version}`,
  };
}

module.exports = {rollbackVersion};
