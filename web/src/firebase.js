import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAuth, signInAnonymously } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);

// Enable App Check debug mode on localhost
if (typeof window !== "undefined" && window.location.hostname === "localhost") {
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

// Replace YOUR_RECAPTCHA_V3_SITE_KEY once you add a reCAPTCHA v3 key, or keep commented out until then:
// initializeAppCheck(app, {
//   provider: new ReCaptchaV3Provider("YOUR_RECAPTCHA_V3_SITE_KEY"),
//   isTokenAutoRefreshEnabled: true,
// });

export const auth = getAuth(app);
export async function ensureAnonymousUser() {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
  return auth.currentUser;
}

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});

const ai = getAI(app, { backend: new GoogleAIBackend() });

export const hybridModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  onDeviceConfig: {
    mode: "PREFER_ON_DEVICE",
  },
});

export const cloudModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  onDeviceConfig: {
    mode: "ONLY_IN_CLOUD",
  },
});
