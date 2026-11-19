
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { initializeApp, getApp, getApps } from 'firebase/app';

import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';

// Load Firebase configuration from the frontend environment file.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Initialize the Firebase application.
const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

// Initialize authentication for web and mobile.
export const auth = (() => {
  if (Platform.OS === 'web') {
    return getAuth(app);
  }

  try {
    return initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    return getAuth(app);
  }
})();

export default app;
