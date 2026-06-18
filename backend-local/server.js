const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ADMIN_API_KEY = 'dev-secret-key';
const STORAGE_DIR = path.join(__dirname, 'storage');
const BUNDLES_DIR = path.join(STORAGE_DIR, 'bundles');
const METADATA_FILE = path.join(STORAGE_DIR, 'current.json');
const VERSIONS_FILE = path.join(STORAGE_DIR, 'versions.json');

// Pastikan folder storage ada
fs.mkdirSync(BUNDLES_DIR, {recursive: true});

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const method = req.method;
  const pathname = url.pathname;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Route: GET /update
  if (method === 'GET' && pathname === '/update') {
    return handleGetUpdate(req, res);
  }

  // Route: POST /upload
  if (method === 'POST' && pathname === '/upload') {
    return handleUpload(req, res);
  }

  // Route: PUT /bundle/:version (upload file)
  if (method === 'PUT' && pathname.startsWith('/bundle/')) {
    return handleBundleUpload(req, res, pathname);
  }

  // Route: GET /bundle/:version (download file)
  if (method === 'GET' && pathname.startsWith('/bundle/')) {
    return handleBundleDownload(req, res, pathname);
  }

  // Route: GET /versions
  if (method === 'GET' && pathname === '/versions') {
    return handleGetVersions(req, res);
  }

  // Route: POST /rollback
  if (method === 'POST' && pathname === '/rollback') {
    return handleRollback(req, res);
  }

  res.writeHead(404, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({error: 'Not found'}));
});

// --- Handlers ---

function handleGetUpdate(req, res) {
  if (!fs.existsSync(METADATA_FILE)) {
    return json(res, {version: 0, bundleUrl: null, message: 'No update available'});
  }

  const metadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
  const bundleUrl = `http://localhost:${PORT}/bundle/${metadata.version}`;

  json(res, {
    version: metadata.version,
    bundleUrl,
    releasedAt: metadata.releasedAt,
    notes: metadata.notes || '',
  });
}

function handleUpload(req, res) {
  readBody(req, body => {
    const {version, notes, apiKey} = JSON.parse(body);

    if (apiKey !== ADMIN_API_KEY) {
      return json(res, {error: 'Unauthorized'}, 401);
    }

    const ver = parseInt(version, 10);
    if (!ver || isNaN(ver)) {
      return json(res, {error: 'version (integer) is required'}, 400);
    }

    const now = new Date().toISOString();
    const metadata = {version: ver, notes: notes || '', releasedAt: now};

    // Save current
    fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2));

    // Update versions list
    let versions = [];
    if (fs.existsSync(VERSIONS_FILE)) {
      versions = JSON.parse(fs.readFileSync(VERSIONS_FILE, 'utf8'));
    }
    versions.push(metadata);
    fs.writeFileSync(VERSIONS_FILE, JSON.stringify(versions, null, 2));

    // Upload URL = PUT ke /bundle/:version
    const uploadUrl = `http://localhost:${PORT}/bundle/${ver}`;

    json(res, {
      success: true,
      uploadUrl,
      version: ver,
      message: `Version ${ver} registered. Upload bundle.zip to: ${uploadUrl}`,
    });
  });
}

function handleBundleUpload(req, res, pathname) {
  const version = pathname.replace('/bundle/', '');
  const bundlePath = path.join(BUNDLES_DIR, `v${version}.zip`);

  const chunks = [];
  req.on('data', chunk => chunks.push(chunk));
  req.on('end', () => {
    const buffer = Buffer.concat(chunks);
    fs.writeFileSync(bundlePath, buffer);
    console.log(`✅ Bundle v${version} saved (${(buffer.length / 1024).toFixed(1)} KB)`);
    json(res, {success: true, size: buffer.length});
  });
}

function handleBundleDownload(req, res, pathname) {
  const version = pathname.replace('/bundle/', '');
  const bundlePath = path.join(BUNDLES_DIR, `v${version}.zip`);

  if (!fs.existsSync(bundlePath)) {
    return json(res, {error: `Bundle v${version} not found`}, 404);
  }

  const stat = fs.statSync(bundlePath);
  res.writeHead(200, {
    'Content-Type': 'application/zip',
    'Content-Length': stat.size,
  });
  fs.createReadStream(bundlePath).pipe(res);
}

function handleGetVersions(req, res) {
  let versions = [];
  let currentVersion = 0;

  if (fs.existsSync(VERSIONS_FILE)) {
    versions = JSON.parse(fs.readFileSync(VERSIONS_FILE, 'utf8'));
  }
  if (fs.existsSync(METADATA_FILE)) {
    const metadata = JSON.parse(fs.readFileSync(METADATA_FILE, 'utf8'));
    currentVersion = metadata.version;
  }

  json(res, {versions, currentVersion, total: versions.length});
}

function handleRollback(req, res) {
  readBody(req, body => {
    const {version, apiKey} = JSON.parse(body);

    if (apiKey !== ADMIN_API_KEY) {
      return json(res, {error: 'Unauthorized'}, 401);
    }

    const ver = parseInt(version, 10);
    if (!ver || isNaN(ver)) {
      return json(res, {error: 'version (integer) is required'}, 400);
    }

    if (!fs.existsSync(VERSIONS_FILE)) {
      return json(res, {error: 'No versions found'}, 404);
    }

    const versions = JSON.parse(fs.readFileSync(VERSIONS_FILE, 'utf8'));
    const target = versions.find(v => v.version === ver);

    if (!target) {
      return json(res, {error: `Version ${ver} not found`}, 404);
    }

    fs.writeFileSync(METADATA_FILE, JSON.stringify(target, null, 2));
    json(res, {success: true, currentVersion: ver, message: `Rolled back to v${ver}`});
  });
}

// --- Helpers ---

function json(res, data, statusCode = 200) {
  res.writeHead(statusCode, {'Content-Type': 'application/json'});
  res.end(JSON.stringify(data));
}

function readBody(req, callback) {
  let body = '';
  req.on('data', chunk => (body += chunk));
  req.on('end', () => callback(body));
}

// --- Start ---

server.listen(PORT, () => {
  console.log(`🚀 OTA Backend Local running at http://localhost:${PORT}`);
  console.log(`   Storage: ${STORAGE_DIR}`);
  console.log('');
  console.log('Endpoints:');
  console.log(`   GET  /update     → Cek versi terbaru`);
  console.log(`   POST /upload     → Register bundle baru`);
  console.log(`   PUT  /bundle/:v  → Upload bundle.zip`);
  console.log(`   GET  /bundle/:v  → Download bundle.zip`);
  console.log(`   GET  /versions   → List semua versi`);
  console.log(`   POST /rollback   → Rollback ke versi lama`);
  console.log('');
  console.log(`API Key: ${ADMIN_API_KEY}`);
  console.log('');
});
