import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import OtaHotUpdate from 'react-native-ota-hot-update';
import {OTA_CONFIG} from '../ota/config';
import {getCurrentVersion, isUpdateAvailable, toInt} from '../ota/version';

const UPDATE_SERVER_URL = OTA_CONFIG.updateServerUrl;

const OTAUpdateScreen = ({onClose}) => {
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  const checkForUpdate = useCallback(async () => {
    try {
      setStatus('checking');
      setMessage('Memeriksa update...');

      const response = await fetch(`${UPDATE_SERVER_URL}/update`);
      const updateInfo = await response.json();

      if (isUpdateAvailable(updateInfo.version)) {
        const currentVer = getCurrentVersion();
        setStatus('downloading');
        setMessage(`Mengunduh versi ${updateInfo.version} (saat ini: v${currentVer})...`);

        OtaHotUpdate.downloadBundleUri(
          updateInfo.bundleUrl,
          toInt(updateInfo.version),
          {
            updateType: 'zip',
            progress: (received, total) => {
              const percent = Math.round((received / total) * 100);
              setProgress(percent);
            },
          },
        )
          .then(() => {
            setStatus('done');
            setMessage('Update berhasil! Restart untuk menerapkan.');
          })
          .catch(err => {
            setStatus('error');
            setMessage(`Gagal mengunduh: ${err.message}`);
          });
      } else {
        setStatus('done');
        setMessage(`Aplikasi sudah versi terbaru (v${getCurrentVersion()})!`);
      }
    } catch (error) {
      setStatus('error');
      setMessage(`Error: ${error.message}`);
    }
  }, []);

  const restartApp = useCallback(() => {
    Alert.alert(
      'Restart Aplikasi',
      'Aplikasi akan di-restart untuk menerapkan update.',
      [
        {text: 'Batal', style: 'cancel'},
        {text: 'Restart', onPress: () => OtaHotUpdate.restart()},
      ],
    );
  }, []);

  const rollback = useCallback(() => {
    Alert.alert(
      'Rollback',
      'Kembalikan ke versi sebelumnya?',
      [
        {text: 'Batal', style: 'cancel'},
        {
          text: 'Ya, Rollback',
          style: 'destructive',
          onPress: () => {
            OtaHotUpdate.removeUpdate();
            OtaHotUpdate.restart();
          },
        },
      ],
    );
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.backButton}>
          <Text style={styles.backText}>← Kembali</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>OTA Update</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.statusCard}>
          <Text style={styles.statusEmoji}>
            {status === 'idle' && '📦'}
            {status === 'checking' && '🔍'}
            {status === 'downloading' && '⬇️'}
            {status === 'done' && '✅'}
            {status === 'error' && '❌'}
          </Text>
          <Text style={styles.statusText}>{message || 'Siap memeriksa update'}</Text>

          {status === 'downloading' && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, {width: `${progress}%`}]} />
              </View>
              <Text style={styles.progressText}>{progress}%</Text>
            </View>
          )}

          {status === 'checking' && (
            <ActivityIndicator size="large" color="#4a6cf7" style={styles.loader} />
          )}
        </View>

        <View style={styles.actions}>
          {(status === 'idle' || status === 'error') && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={checkForUpdate}
              activeOpacity={0.8}>
              <Text style={styles.primaryButtonText}>Cek Update Sekarang</Text>
            </TouchableOpacity>
          )}

          {status === 'done' && message.includes('Restart') && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={restartApp}
              activeOpacity={0.8}>
              <Text style={styles.primaryButtonText}>Restart Aplikasi</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={rollback}
            activeOpacity={0.8}>
            <Text style={styles.secondaryButtonText}>Rollback ke Versi Sebelumnya</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>ℹ️ Tentang OTA Update</Text>
          <Text style={styles.infoText}>
            OTA (Over-The-Air) update memungkinkan aplikasi diperbarui tanpa
            perlu download ulang dari App Store. Hanya perubahan JavaScript yang
            bisa di-update, bukan kode native.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    paddingVertical: 8,
    paddingRight: 16,
  },
  backText: {
    fontSize: 16,
    color: '#4a6cf7',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a2e',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  statusCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  statusEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    fontWeight: '500',
  },
  progressContainer: {
    width: '100%',
    marginTop: 16,
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4a6cf7',
    borderRadius: 4,
  },
  progressText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '600',
  },
  loader: {
    marginTop: 16,
  },
  actions: {
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: '#4a6cf7',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#4a6cf7',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: '#f3f4f6',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6b7280',
    fontSize: 15,
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#3b82f6',
    lineHeight: 20,
  },
});

export default OTAUpdateScreen;
