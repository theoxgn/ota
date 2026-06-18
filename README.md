# OTA POC 

## Struktur

```
├── OTApoc/          → React Native iOS app
├── backend-local/   → Backend OTA lokal (tanpa AWS)
└── backend/         → Backend OTA untuk production (AWS Lambda + S3)
```

## Prasyarat

- Node.js >= 22
- Xcode >= 15
- CocoaPods (`brew install cocoapods`)
- iOS Simulator

## Langkah Menjalankan

### 1. Install dependencies app

```bash
cd OTApoc
npm install
cd ios && pod install && cd ..
```

### 2. Set config app ke localhost

Buka `OTApoc/src/ota/config.js`, ubah URL:

```js
updateServerUrl: 'http://localhost:3000'
```

### 3. Jalankan backend lokal

Buka terminal baru:

```bash
cd backend-local
node server.js
```

Output:
```
🚀 OTA Backend Local running at http://localhost:3000
```

### 4. Jalankan app di simulator

Buka terminal baru:

```bash
cd OTApoc
npm run ios
```

App akan terbuka di iOS Simulator dengan Welcome Screen.

### 5. Upload OTA update

Buka terminal baru:

```bash
cd OTApoc

export OTA_API_URL="http://localhost:3000"
export OTA_API_KEY="dev-secret-key"

node scripts/build-and-upload.js 1 "First OTA update"
```

### 6. Test di app

Di simulator, tekan tombol **"Cek Update"** → app akan:
1. Cek ke `localhost:3000/update`
2. Download bundle.zip
3. Tampilkan opsi restart
4. Setelah restart, bundle baru aktif

---

## Catatan

- Backend lokal simpan bundle di `backend-local/storage/`. Hapus folder ini untuk reset.
- API key default: `dev-secret-key`
- OTA hanya update kode JavaScript. Perubahan native (Swift/Obj-C) tetap butuh rebuild.
- Untuk production, ganti `backend-local` dengan `backend/` (deploy ke AWS Lambda + S3).
