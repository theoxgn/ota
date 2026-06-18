/**
 * Konfigurasi OTA Update
 *
 * Ganti UPDATE_SERVER_URL dengan URL API Gateway setelah deploy Lambda.
 * URL didapat dari output SAM deploy atau AWS Console.
 *
 * Contoh:
 * https://abc123.execute-api.ap-southeast-1.amazonaws.com/Prod
 */

export const OTA_CONFIG = {
  // URL API Gateway Lambda (ganti setelah deploy)
  updateServerUrl: 'https://YOUR_API_GATEWAY_URL/Prod',

  // Check update otomatis saat app launch
  checkOnLaunch: true,

  // Interval check (ms) - default 1 jam
  checkInterval: 60 * 60 * 1000,
};
