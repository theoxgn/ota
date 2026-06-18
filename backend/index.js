const {getUpdateInfo} = require('./src/handlers/getUpdate');
const {uploadBundle} = require('./src/handlers/uploadBundle');
const {listVersions} = require('./src/handlers/listVersions');
const {rollbackVersion} = require('./src/handlers/rollback');

/**
 * AWS Lambda handler — OTA Update Backend
 *
 * Routes:
 *   GET  /update       → Cek versi terbaru
 *   POST /upload       → Upload bundle baru (dari CI/CD atau admin)
 *   GET  /versions     → List semua versi yang tersedia
 *   POST /rollback     → Set versi aktif ke versi tertentu
 */
exports.handler = async (event) => {
  const method = event.httpMethod || event.requestContext?.http?.method;
  const path = event.path || event.rawPath;

  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    return {statusCode: 200, headers, body: ''};
  }

  try {
    // Route requests
    if (method === 'GET' && path.endsWith('/update')) {
      const result = await getUpdateInfo();
      return {statusCode: 200, headers, body: JSON.stringify(result)};
    }

    if (method === 'POST' && path.endsWith('/upload')) {
      const body = JSON.parse(event.body || '{}');
      const result = await uploadBundle(body);
      return {statusCode: 200, headers, body: JSON.stringify(result)};
    }

    if (method === 'GET' && path.endsWith('/versions')) {
      const result = await listVersions();
      return {statusCode: 200, headers, body: JSON.stringify(result)};
    }

    if (method === 'POST' && path.endsWith('/rollback')) {
      const body = JSON.parse(event.body || '{}');
      const result = await rollbackVersion(body);
      return {statusCode: 200, headers, body: JSON.stringify(result)};
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({error: 'Route not found'}),
    };
  } catch (error) {
    console.error('Lambda error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({error: error.message}),
    };
  }
};
