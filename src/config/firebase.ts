import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import type { Auth, Persistence } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import { env, isFirebaseConfigured } from './env';

export const FIREBASE_NOT_CONFIGURED = 'FIREBASE_NOT_CONFIGURED';

/**
 * getReactNativePersistence çalışma zamanında React Native paketinde vardır,
 * ancak TypeScript tipleri tarayıcı sürümünden okunduğu için bulunamaz.
 * Bu yüzden tipini elle tanımlayıp dönüştürüyoruz.
 */
type ReactNativeAuthExports = {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};
const { getReactNativePersistence } = FirebaseAuth as unknown as ReactNativeAuthExports;

interface FirebaseServices {
  auth: Auth;
  db: Firestore;
}

function createServices(): FirebaseServices | null {
  if (!isFirebaseConfigured) return null;

  // İlk başlatma: kalıcı oturumlu Auth ve React Native'e uygun Firestore.
  if (getApps().length === 0) {
    const app = initializeApp(env.firebase);
    return {
      auth: FirebaseAuth.initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      }),
      db: initializeFirestore(app, { experimentalAutoDetectLongPolling: true }),
    };
  }

  // Hot reload: uygulama zaten var, mevcut örnekleri al
  // (initializeAuth ikinci kez çağrılırsa auth/already-initialized hatası verir).
  const app = getApp();
  return { auth: FirebaseAuth.getAuth(app), db: getFirestore(app) };
}

const services = createServices();

export function getAuthInstance(): Auth {
  if (!services) throw new Error(FIREBASE_NOT_CONFIGURED);
  return services.auth;
}

export function getDb(): Firestore {
  if (!services) throw new Error(FIREBASE_NOT_CONFIGURED);
  return services.db;
}
