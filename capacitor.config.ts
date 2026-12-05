import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.honeyearn.app',
  appName: 'Honey Earn',
  webDir: 'dist',
  android: {
    backgroundColor: '#FFFFFF',
    allowMixedContent: false,
  },
};

export default config;
