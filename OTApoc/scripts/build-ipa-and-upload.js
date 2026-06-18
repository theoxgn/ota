#!/usr/bin/env node

/**
 * Build IPA + Upload OTA Bundle
 *
 * Usage:
 *   node scripts/build-ipa-and-upload.js <version> [notes]
 *
 * Contoh:
 *   node scripts/build-ipa-and-upload.js 1 "Initial release"
 */

const {execSync} = require('child_process');
const fs = require('fs');

// --- Args ---
const version = parseInt(process.argv[2], 10);
const notes = process.argv[3] || 'Release build';

const WORKSPACE = 'ios/OTApoc.xcworkspace';
const SCHEME = 'OTApoc';
const ARCHIVE_PATH = 'build/OTApoc.xcarchive';
const EXPORT_PATH = 'build/ipa';
const EXPORT_OPTIONS = 'scripts/ExportOptions.plist';

if (!version || isNaN(version)) {
  console.error('❌ Error: Version number required');
  console.error('Usage: node scripts/build-ipa-and-upload.js <version> [notes]');
  process.exit(1);
}

function exec(command) {
  console.log(`  > ${command.substring(0, 80)}...`);
  execSync(command, {stdio: 'inherit'});
}

async function run() {
  console.log(`🏗️  Build IPA + Upload OTA — Version ${version}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // --- Step 1: Upload OTA bundle ---
  console.log('\n📦 Step 1: Building & uploading OTA bundle...');
  exec(`node scripts/build-and-upload.js ${version} "${notes}"`);

  // --- Step 2: Archive ---
  console.log('\n🔨 Step 2: Building Xcode archive...');

  if (!fs.existsSync(WORKSPACE)) {
    console.error(`❌ Workspace not found: ${WORKSPACE}`);
    console.error('Run: cd ios && pod install && cd ..');
    process.exit(1);
  }

  fs.mkdirSync('build', {recursive: true});

  exec(
    `xcodebuild archive ` +
      `-workspace ${WORKSPACE} ` +
      `-scheme ${SCHEME} ` +
      `-configuration Release ` +
      `-archivePath ${ARCHIVE_PATH} ` +
      `-destination "generic/platform=iOS" ` +
      `CODE_SIGN_STYLE=Automatic`,
  );

  console.log(`✅ Archive built: ${ARCHIVE_PATH}`);

  // --- Step 3: Export IPA ---
  console.log('\n📱 Step 3: Exporting IPA...');

  exec(
    `xcodebuild -exportArchive ` +
      `-archivePath ${ARCHIVE_PATH} ` +
      `-exportPath ${EXPORT_PATH} ` +
      `-exportOptionsPlist ${EXPORT_OPTIONS}`,
  );

  console.log(`✅ IPA exported: ${EXPORT_PATH}/`);

  // --- Done ---
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎉 Done!');
  console.log(`   IPA: ${EXPORT_PATH}/OTApoc.ipa`);
  console.log(`   OTA: Version ${version} uploaded to backend`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

run().catch(err => {
  console.error('❌ Unexpected error:', err.message);
  process.exit(1);
});
