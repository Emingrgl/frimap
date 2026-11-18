/**
 * Ortam değişkenlerine tek noktadan erişim.
 * EXPO_PUBLIC_ önekli değerler istemci paketine gömülür; asıl koruma
 * Firestore güvenlik kurallarıdır (Aşama 2 ve sonrası).
 */
export const env = {
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
  },
  orsApiKey: process.env.EXPO_PUBLIC_ORS_API_KEY ?? '',
} as const;

/** ORS anahtarı yoksa rota servisi OSRM'e düşer. */
export const hasOrsKey = env.orsApiKey.length > 0;

/** Firebase değerleri eksikse geliştirici uyarılır. */
export const isFirebaseConfigured = Object.values(env.firebase).every((v) => v.length > 0);
