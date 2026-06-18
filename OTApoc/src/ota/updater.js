import {Alert, AppState} from 'react-native';
import OtaHotUpdate from 'react-native-ota-hot-update';
import {OTA_CONFIG} from './config';
import {getCurrentVersion, isUpdateAvailable, toInt} from './version';

let lastCheckTime = 0;

/**
 * Cek update di background saat app launch.
 * Jika ada versi baru, tampilkan alert ke user.
 */
export async function checkForUpdate({onUpdateAvailable, silent = false} = {}) {
  const now = Date.now();

  // Throttle: jangan check terlalu sering
  if (now - lastCheckTime < OTA_CONFIG.checkInterval) {
    return null;
  }

  lastCheckTime = now;

  try {
    const response = await fetch(`${OTA_CONFIG.updateServerUrl}/update`);

    if (!response.ok) {
      return null;
    }

    const updateInfo = await response.json();

    if (!updateInfo.version || !isUpdateAvailable(updateInfo.version)) {
      return null; // Sudah versi terbaru
    }

    // Ada update tersedia
    if (onUpdateAvailable) {
      onUpdateAvailable(updateInfo);
      return updateInfo;
    }

    if (silent) {
      await downloadAndInstall(updateInfo);
    } else {
      showUpdateAlert(updateInfo);
    }

    return updateInfo;
  } catch (error) {
    console.log('[OTA] Check failed:', error.message);
    return null;
  }
}

/**
 * Download dan install update
 */
export async function downloadAndInstall(updateInfo) {
  try {
    await OtaHotUpdate.downloadBundleUri(
      updateInfo.bundleUrl,
      toInt(updateInfo.version),
      {
        updateType: 'zip',
        progress: () => {},
      },
    );

    return true;
  } catch (error) {
    console.log('[OTA] Download failed:', error.message);
    return false;
  }
}

/**
 * Tampilkan alert ke user bahwa ada update
 */
function showUpdateAlert(updateInfo) {
  Alert.alert(
    'Update Tersedia',
    `Versi baru (v${updateInfo.version}) tersedia.${
      updateInfo.notes ? `\n\n${updateInfo.notes}` : ''
    }`,
    [
      {text: 'Nanti', style: 'cancel'},
      {
        text: 'Update Sekarang',
        onPress: async () => {
          const success = await downloadAndInstall(updateInfo);
          if (success) {
            Alert.alert(
              'Update Berhasil',
              'Restart aplikasi untuk menerapkan update.',
              [
                {text: 'Nanti', style: 'cancel'},
                {text: 'Restart', onPress: () => OtaHotUpdate.restart()},
              ],
            );
          }
        },
      },
    ],
  );
}

/**
 * Setup auto-check saat app kembali ke foreground.
 */
export function setupBackgroundCheck(options = {}) {
  const subscription = AppState.addEventListener('change', nextAppState => {
    if (nextAppState === 'active') {
      checkForUpdate(options);
    }
  });

  return () => subscription.remove();
}
