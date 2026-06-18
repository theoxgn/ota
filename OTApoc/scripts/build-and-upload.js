#!/usr/bin/env node

/**
 * Build OTA Bundle + Upload ke Backend
 *
 * Usage:
 *   node scripts/build-and-upload.js <version> [notes]
 *
 * Contoh:
 *   node scripts/build-and-upload.js 3 "Fix login bug"
 *
 * Environment variables:
 *   OTA_API_URL   - URL API Gateway backend
 *   OTA_API_KEY   - Admin API key
 */

const {execSync} = require('child_process');
const fs = require('fs');
const path = require('path');

// --- Konfigurasi ---
const API_URL = process.env.OTA_API_URL || 'https://YOUR_API_GATEWAY_URL/Prod';
const API_KEY = process.env.OTA_API_KEY || 'change-this-secret-key';
const BUNDLE_DIR = path.resolve(__dirname, '..', 'bundle', 'ios');

// --- Args ---
const version = parseInt(process.argv[2], 10);
const notes = process.argv[3] || 'OTA update';

if (!version || isNaN(version)) {
  console.error('❌ Error: Version number required');
  console.error('Usage: node scripts/build-and-upload.js <version> [notes]');
  console.error('Example: node scripts/build-and-upload.js 3 "Fix login bug"');
  process.exit(1);
}

async function run() {
  console.log(`🚀 OTA Build & Upload — Version ${version}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // --- Step 1: Build JS Bundle ---
  console.log('\n📦 Step 1: Building JS bundle...');

  if (fs.existsSync(BUNDLE_DIR)) {
    fs.rmSync(BUNDLE_DIR, {recursive: true});
  }
  fs.mkdirSync(BUNDLE_DIR, {recursive: true});

  execSync(
    `npx react-native bundle ` +
      `--platform ios ` +
      `--dev false ` +
      `--entry-file index.js ` +
      `--bundle-output ${BUNDLE_DIR}/main.jsbundle ` +
      `--assets-dest ${BUNDLE_DIR}`,
    {stdio: 'inherit'},
  );

  console.log('✅ Bundle built successfully');

  // --- Step 2: Zip bundle ---
  console.log('\n🗜️  Step 2: Zipping bundle...');

  const zipPath = path.join(BUNDLE_DIR, 'bundle.zip');

  const assetsDir = path.join(BUNDLE_DIR, 'assets');
  const hasAssets = fs.existsSync(assetsDir);

  const zipCommand = hasAssets
    ? `cd "${BUNDLE_DIR}" && zip -r bundle.zip main.jsbundle assets/`
    : `cd "${BUNDLE_DIR}" && zip -r bundle.zip main.jsbundle`;

  execSync(zipCommand, {stdio: 'inherit'});

  const zipSize = fs.statSync(zipPath).size;
  console.log(`✅ Bundle zipped: ${(zipSize / 1024).toFixed(1)} KB`);

  // --- Step 3: Register versi baru di backend ---
  console.log(`\n📡 Step 3: Registering version ${version} on backend...`);

  const registerResponse = await fetch(`${API_URL}/upload`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({version, notes, apiKey: API_KEY}),
  });

  if (!registerResponse.ok) {
    const errText = await registerResponse.text();
    console.error(`❌ Backend error: ${registerResponse.status} — ${errText}`);
    process.exit(1);
  }

  const registerData = await registerResponse.json();
  console.log(`✅ Version registered`);

  const uploadUrl = registerData.uploadUrl;
  if (!uploadUrl) {
    console.error('❌ No uploadUrl received from backend');
    console.error('Response:', JSON.stringify(registerData));
    process.exit(1);
  }

  // --- Step 4: Upload bundle.zip ke S3 ---
  console.log('\n⬆️  Step 4: Uploading bundle.zip to S3...');

  const zipBuffer = fs.readFileSync(zipPath);

  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {'Content-Type': 'application/zip'},
    body: zipBuffer,
  });

  if (uploadResponse.ok) {
    console.log('✅ Bundle uploaded successfully!');
  } else {
    console.error(`❌ Upload failed: HTTP ${uploadResponse.status}`);
    process.exit(1);
  }

  // --- Done ---
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`🎉 OTA Update v${version} deployed!`);
  console.log('');
  console.log('Users yang buka app akan melihat update tersedia.');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

run().catch(err => {
  console.error('❌ Unexpected error:', err.message);
  process.exit(1);
});
