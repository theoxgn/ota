/**
 * Konfigurasi backend OTA
 *
 * Environment variables yang perlu di-set di Lambda:
 * - S3_BUCKET: Nama bucket S3 untuk menyimpan bundle
 * - S3_REGION: Region AWS (default: ap-southeast-1)
 * - ADMIN_API_KEY: API key untuk endpoint admin (upload, rollback)
 */
module.exports = {
  s3Bucket: process.env.S3_BUCKET || 'your-ota-bucket',
  s3Region: process.env.S3_REGION || 'ap-southeast-1',
  adminApiKey: process.env.ADMIN_API_KEY || 'change-this-secret-key',

  // Prefix di S3
  bundlePrefix: 'bundles/',
  metadataKey: 'metadata/current.json',
  versionsKey: 'metadata/versions.json',
};
