import OtaHotUpdate from 'react-native-ota-hot-update';

/**
 * Versioning module — semua versi pakai integer.
 *
 * Kontrak:
 * - Backend: integer (1, 2, 3, ...)
 * - App lokal: integer (0 = belum pernah OTA)
 * - Library OtaHotUpdate: dipaksa integer juga
 */

/**
 * Ambil versi OTA aktif di device. Return integer.
 * 0 = belum pernah OTA (masih bundle bawaan).
 */
export function getCurrentVersion() {
  try {
    const raw = OtaHotUpdate.getCurrentVersion();
    if (raw == null) return 0;
    const n = parseInt(raw, 10);
    return isNaN(n) ? 0 : n;
  } catch (e) {
    return 0;
  }
}

/**
 * Cek apakah versi server lebih baru dari versi lokal.
 */
export function isUpdateAvailable(serverVersion) {
  return toInt(serverVersion) > getCurrentVersion();
}

/**
 * Konversi apapun ke integer. Fallback 0.
 */
export function toInt(value) {
  if (value == null) return 0;
  const n = parseInt(value, 10);
  return isNaN(n) ? 0 : n;
}
