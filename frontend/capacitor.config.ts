import type { CapacitorConfig } from '@capacitor/cli';

// Dev server URL for live-reload on device. Override with CAP_SERVER_URL,
// e.g. CAP_SERVER_URL=http://192.168.1.50:3000 npx cap run android.
// Leave unset for production builds (app serves bundled `out/` instead).
const serverUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: 'com.buyinggroup.app',
  appName: 'Buying Group',
  webDir: 'out',
  ...(serverUrl
    ? {
        server: {
          url: serverUrl,
          cleartext: true,
        },
      }
    : {}),
  android: {
    allowMixedContent: true
  }
};

export default config;
