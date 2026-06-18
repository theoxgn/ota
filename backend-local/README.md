# OTA Backend Local

Backend OTA yang jalan di lokal — tanpa AWS, tanpa S3. Simpan bundle di disk.

## Jalankan

```bash
cd backend-local
node server.js
```

Server jalan di `http://localhost:3000`.

## Test Flow Lengkap

### 1. Jalankan backend

```bash
cd backend-local
node server.js
```

### 2. Update config app

Edit `OTApoc/src/ota/config.js`:

```js
updateServerUrl: 'http://localhost:3000'
```

### 3. Build & upload bundle

```bash
cd OTApoc

export OTA_API_URL="http://localhost:3000"
export OTA_API_KEY="dev-secret-key"

node scripts/build-and-upload.js 1 "First update"
```

### 4. Jalankan app di simulator

```bash
cd OTApoc
npm run ios
```

Tekan "Cek Update" di app → app akan download bundle dari localhost.

## API Key

Default: `dev-secret-key`

## Storage

Bundle dan metadata disimpan di `backend-local/storage/`:

```
storage/
├── bundles/
│   ├── v1.zip
│   └── v2.zip
├── current.json
└── versions.json
```

Hapus folder `storage/` untuk reset semua data.
