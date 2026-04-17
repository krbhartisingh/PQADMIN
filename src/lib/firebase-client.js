import { initializeApp } from 'firebase/app';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';

// Firebase web config — use NEXT_PUBLIC_FIREBASE_* in .env.local (see Firebase console → Project settings)
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || '',
};

// Initialize Firebase only when env is configured (avoids crash with empty config)
let app = null;
let messaging = null;

if (firebaseConfig.apiKey) {
  app = initializeApp(firebaseConfig);
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator && app) {
    messaging = getMessaging(app);
  }
}

export { messaging, getToken, onMessage };
export default app;
