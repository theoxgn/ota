import React, {useEffect, useState} from 'react';
import WelcomeScreen from './screens/WelcomeScreen';
import OTAUpdateScreen from './screens/OTAUpdateScreen';
import {checkForUpdate, setupBackgroundCheck} from './ota/updater';
import {OTA_CONFIG} from './ota/config';

const App = () => {
  const [showUpdate, setShowUpdate] = useState(false);

  useEffect(() => {
    // Auto-check saat app launch
    if (OTA_CONFIG.checkOnLaunch) {
      checkForUpdate();
    }

    // Auto-check saat app kembali ke foreground
    const unsubscribe = setupBackgroundCheck();

    return unsubscribe;
  }, []);

  return showUpdate ? (
    <OTAUpdateScreen onClose={() => setShowUpdate(false)} />
  ) : (
    <WelcomeScreen onCheckUpdate={() => setShowUpdate(true)} />
  );
};

export default App;
