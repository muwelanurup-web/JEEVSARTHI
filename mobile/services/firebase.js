import { initializeApp, getApps } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence, onAuthStateChanged } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Firebase configuration
// Firebase project: jeevsarthi
const firebaseConfig = {
  apiKey: "AIzaSyD5ULt7rRXM5YIsZWvi_ebHVwdDlghLfng",
  authDomain: "jeevsarthi.firebaseapp.com",
  projectId: "jeevsarthi",
  storageBucket: "jeevsarthi.firebasestorage.app",
  messagingSenderId: "274502012962",
  appId: "1:274502012962:web:7a98f5d9fba1a368b1fa7b",
  measurementId: "G-K704H9BQMN"
};

// Initialize Firebase App
let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  console.log('✅ Firebase App initialized');
} else {
  app = getApps()[0];
  console.log('✅ Firebase App already initialized');
}

// Initialize Auth with AsyncStorage persistence for React Native
let auth;
try {
  if (Platform.OS === 'web') {
    // For web, use getAuth
    auth = getAuth(app);
    console.log('✅ Firebase Auth initialized (Web)');
  } else {
    // For React Native, use initializeAuth with AsyncStorage persistence
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
      console.log('✅ Firebase Auth initialized with AsyncStorage persistence');
    } catch (initError) {
      // If already initialized, use getAuth
      if (initError.code === 'auth/already-initialized') {
        auth = getAuth(app);
        console.log('✅ Firebase Auth already initialized, using existing instance');
      } else {
        throw initError;
      }
    }
  }
  
  // Verify auth is ready by setting up a listener
  onAuthStateChanged(auth, () => {
    console.log('✅ Firebase Auth is ready');
  });
} catch (error) {
  console.error('❌ Firebase Auth initialization error:', error);
  // Fallback to getAuth if initializeAuth fails
  auth = getAuth(app);
  console.warn('⚠️ Using getAuth as fallback');
}

export { auth, app };
export default app;

