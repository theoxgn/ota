# OTA Backend — AWS Lambda + S3

Backend untuk OTA update React Native app, menggunakan AWS Lambda + API Gateway + S3.

## Arsitektur

```
Mobile App → API Gateway → Lambda → S3 (bundle storage)
```

- **Lambda**: Handle logic (cek versi, upload, rollback)
- **S3**: Simpan bundle.zip dan metadata versi
- **API Gateway**: HTTP endpoint public

## Endpoints

| Method | Path        | Deskripsi                      | Auth     |
|--------|-------------|--------------------------------|----------|
| GET    | /update     | Cek versi terbaru + download URL | Public   |
| POST   | /upload     | Register & upload bundle baru  | API Key  |
| GET    | /versions   | List semua versi               | Public   |
| POST   | /rollback   | Set versi aktif                | API Key  |

## Setup

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Deploy ke AWS (dengan SAM)

```bash
# Install SAM CLI: https://docs.aws.amazon.com/sam/latest/developerguide/install-sam-cli.html

sam build
sam deploy --guided
```

SAM akan membuat:
- S3 bucket
- Lambda function
- API Gateway

### 3. Set environment variables

Setelah deploy, pastikan Lambda punya env vars:
- `S3_BUCKET` — nama bucket S3
- `S3_REGION` — region (e.g. `ap-southeast-1`)
- `ADMIN_API_KEY` — secret key untuk endpoint admin

## Local Development

```bash
cd backend
npm run local
```

Server jalan di `http://localhost:3000`. Catatan: butuh AWS credentials yang valid untuk akses S3.

## Contoh Penggunaan

### Cek update (dari mobile app)

```bash
curl https://your-api-url/update
```

Response:
```json
{
  "version": 2,
  "bundleUrl": "https://s3-presigned-url...",
  "releasedAt": "2026-06-18T00:00:00Z",
  "notes": "Bug fixes"
}
```

### Upload bundle baru (dari CI/CD)

```bash
# Step 1: Register versi baru, dapat upload URL
curl -X POST https://your-api-url/upload \
  -H "Content-Type: application/json" \
  -d '{"version": 3, "notes": "New feature", "apiKey": "your-key"}'

# Response: { "uploadUrl": "https://s3-presigned-put-url..." }

# Step 2: Upload bundle.zip ke presigned URL
curl -X PUT "PRESIGNED_URL_FROM_STEP_1" \
  -H "Content-Type: application/zip" \
  --data-binary @bundle.zip
```

### Rollback

```bash
curl -X POST https://your-api-url/rollback \
  -H "Content-Type: application/json" \
  -d '{"version": 1, "apiKey": "your-key"}'
```

## Build Bundle untuk Upload

Di root project React Native:

```bash
# Build JS bundle
npm run build:bundle

# Zip
cd bundle/ios
zip -r bundle.zip main.jsbundle assets/

# Upload via API
# (gunakan curl atau script CI/CD)
```

## S3 Structure

```
your-ota-bucket/
├── bundles/
│   ├── v1/bundle.zip
│   ├── v2/bundle.zip
│   └── v3/bundle.zip
└── metadata/
    ├── current.json      ← versi aktif saat ini
    └── versions.json     ← history semua versi
```
