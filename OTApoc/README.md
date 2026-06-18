# OTApoc

React Native iOS app dengan OTA (Over-The-Air) update support.

## Prasyarat

- Node.js >= 22
- Xcode >= 15
- CocoaPods (`brew install cocoapods`)

## Setup

```bash
cd OTApoc
npm install
cd ios && pod install && cd ..
```

## Jalankan

```bash
npm run ios
```

## OTA Update

### Konfigurasi

Edit `src/ota/config.js`, ganti URL dengan backend kamu:

```js
updateServerUrl: 'https://your-api-gateway-url/Prod'
```

### Push update ke user

```bash
# Set environment variables
export OTA_API_URL="https://your-api-gateway-url/Prod"
export OTA_API_KEY="your-secret-key"

# Upload OTA versi baru
node scripts/build-and-upload.js 1 "Initial release"
```

### Build IPA + upload OTA sekaligus

```bash
node scripts/build-ipa-and-upload.js 1 "Release"
```

## Struktur

```
src/
├── App.js                  # Root component
├── screens/
│   ├── WelcomeScreen.js    # Welcome screen
│   └── OTAUpdateScreen.js  # Cek & install update
└── ota/
    ├── config.js           # Konfigurasi URL backend
    ├── updater.js          # Logic auto-check & download
    └── version.js          # Versioning (integer)
scripts/
├── build-and-upload.js     # Build bundle + upload ke backend
└── build-ipa-and-upload.js # Build IPA + upload OTA
```
