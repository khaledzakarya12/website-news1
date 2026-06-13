// ============================================================
// src/utils/firebaseMessaging.js
// FIXED & PRODUCTION READY VERSION
// ============================================================

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
} from "firebase/messaging";

import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

// ── Firebase Config ─────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyAOC2ynmfE8FkED2bBjsJvDWWnWlq-izRkg",
  authDomain: "websitenews-1823f.firebaseapp.com",
  projectId: "websitenews-1823f",
  storageBucket: "websitenews-1823f.firebasestorage.app",
  messagingSenderId: "683339274177",
  appId: "1:683339274177:web:50c910dae702c4ec000140",
  measurementId: "G-EFR2ZBZNPT",
};

// ── VAPID KEY ───────────────────────────────────────────────
export const VAPID_KEY =
  "BHm6LUuqpVT9qa4Ob4qO67STjDUYvZj_ybaYDxFuEKRvsG4pyei5ShZ3-Kx9mY0FCy2xmRbJVhMCpXw2G5mK18Q";

// ── Firebase App Singleton ──────────────────────────────────
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// ── Firestore ───────────────────────────────────────────────
export const db = getFirestore(app);

// ── Messaging Instance ──────────────────────────────────────
let messagingInstance = null;

export async function getMessagingInstance() {
  if (messagingInstance) return messagingInstance;

  const supported = await isSupported();
  if (!supported) return null;

  messagingInstance = getMessaging(app);
  return messagingInstance;
}

// ── Service Worker ──────────────────────────────────────────
export async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;

  try {
    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
      { scope: "/" }
    );

    console.log("[FCM] SW registered:", registration.scope);
    return registration;
  } catch (err) {
    console.error("[FCM] SW error:", err);
    return null;
  }
}

// ── Firestore Tokens ────────────────────────────────────────
const TOKENS_COLLECTION = "fcmTokens";

async function tokenExists(token) {
  const q = query(
    collection(db, TOKENS_COLLECTION),
    where("token", "==", token)
  );
  const snap = await getDocs(q);
  return !snap.empty;
}

export async function saveTokenToFirestore(token) {
  const exists = await tokenExists(token);
  if (exists) return;

  await addDoc(collection(db, TOKENS_COLLECTION), {
    token,
    createdAt: serverTimestamp(),
    platform: "web",
  });

  console.log("[FCM] Token saved");
}

export async function removeInvalidToken(token) {
  const q = query(
    collection(db, TOKENS_COLLECTION),
    where("token", "==", token)
  );

  const snap = await getDocs(q);

  await Promise.all(
    snap.docs.map((d) =>
      deleteDoc(doc(db, TOKENS_COLLECTION, d.id))
    )
  );
}

// ── MAIN FLOW (FIXED) ───────────────────────────────────────
export async function requestPermissionAndGetToken() {
  try {
    const messaging = await getMessagingInstance();
    if (!messaging) {
      return { success: false, error: "notifications_not_supported" };
    }

    // ✅ FIX 1: permission FIRST
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return { success: false, error: "permission_denied" };
    }

    // ✅ FIX 2: register SW AFTER permission
    const swRegistration = await registerServiceWorker();
    if (!swRegistration) {
      return { success: false, error: "sw_failed" };
    }

    // ✅ FIX 3: get token
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: swRegistration,
    });

    if (!token) {
      return { success: false, error: "no_token" };
    }

    await saveTokenToFirestore(token);

    console.log("[FCM] TOKEN:", token);

    return { success: true, token };
  } catch (err) {
    console.error("[FCM ERROR]", err);

    if (err?.code === "messaging/invalid-vapid-key") {
      return { success: false, error: "invalid_vapid" };
    }

    return {
      success: false,
      error: err?.message || "token_error",
    };
  }
}
const result = await requestPermissionAndGetToken();
console.log("FCM RESULT:", result);

// ── FOREGROUND MESSAGES ─────────────────────────────────────
export async function subscribeForegroundMessages(callback) {
  const messaging = await getMessagingInstance();
  if (!messaging) return null;

  return onMessage(messaging, (payload) => {
    console.log("[FCM] foreground:", payload);
    callback(payload);
  });
}