const {GetObjectCommand} = require('@aws-sdk/client-s3');
const s3 = require('../s3Client');
const config = require('../config');

/**
 * GET /versions
 *
 * Mengembalikan list semua versi yang pernah di-deploy.
 * Response:
 * {
 *   versions: [
 *     { version: 1, releasedAt: "...", notes: "Initial" },
 *     { version: 2, releasedAt: "...", notes: "Bug fix" }
 *   ],
 *   currentVersion: 2
 * }
 */
async function listVersions() {
  let versions = [];
  let currentVersion = 0;

  try {
    const res = await s3.send(new GetObjectCommand({
      Bucket: config.s3Bucket,
      Key: config.versionsKey,
    }));
    const body = await res.Body.transformToString();
    versions = JSON.parse(body);
  } catch (err) {
    // No versions yet
  }

  try {
    const res = await s3.send(new GetObjectCommand({
      Bucket: config.s3Bucket,
      Key: config.metadataKey,
    }));
    const body = await res.Body.transformToString();
    const metadata = JSON.parse(body);
    currentVersion = metadata.version;
  } catch (err) {
    // No current version
  }

  return {
    versions,
    currentVersion,
    total: versions.length,
  };
}

module.exports = {listVersions};
