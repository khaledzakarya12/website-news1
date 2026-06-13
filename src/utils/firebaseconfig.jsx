import { initializeApp } from "firebase/app";
import { getAuth} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getMessaging } from "firebase/messaging";
import { getAnalytics } from "firebase/analytics";
const firebaseConfig = {
 apiKey: "AIzaSyAOC2ynmfE8FkED2bBjsJvDWnWlq-izRkg",
  authDomain: "websitenews-1823f.firebaseapp.com",
  projectId: "websitenews-1823f",
  storageBucket: "websitenews-1823f.firebasestorage.app",
  messagingSenderId: "683339274177",
  appId: "1:683339274177:web:50c910dae702c4ec000140",
  measurementId: "G-EFR2ZBZNPT"
};

const app = initializeApp(firebaseConfig);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const messaging = getMessaging(app);
export const analytics = getAnalytics(app);

