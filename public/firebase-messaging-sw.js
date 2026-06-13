// ============================================================
// public/firebase-messaging-sw.js
// Firebase Cloud Messaging Service Worker
// Handles BACKGROUND notifications when the app is not in focus.
// This file MUST live in /public so it's served from the root (/).
// ============================================================

// Import Firebase scripts via CDN (required in service workers — no ES modules)
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js");

// ── Firebase config ──────────────────────────────────────────
// Must match the config in your React app exactly.
// Replace every value below with your real Firebase project values.
const firebaseConfig = {
  apiKey: "AIzaSyAOC2ynmfE8FkED2bBjsJvDWnWlq-izRkg",
  authDomain: "websitenews-1823f.firebaseapp.com",
  projectId: "websitenews-1823f",
  storageBucket: "websitenews-1823f.firebasestorage.app",
  messagingSenderId: "683339274177",
  appId: "1:683339274177:web:50c910dae702c4ec000140",
  measurementId: "G-EFR2ZBZNPT"
};

// Initialise Firebase inside the service worker
firebase.initializeApp(firebaseConfig);

// Obtain a Messaging instance bound to this service worker
const messaging = firebase.messaging();

// ── Background message handler ───────────────────────────────
// Called when a push message arrives and the page is in the background,
// hidden, or closed.  Firebase automatically shows the notification
// defined in the `notification` key; this handler lets us customise it.
messaging.onBackgroundMessage((payload) => {
  console.log("[SW] Background message received:", payload);
  console.log("FCM PAYLOAD:", payload);
  const { title, body, image } = payload.notification ?? {};
  const { slug, newsId } = payload.data ?? {};

  const notificationTitle = title || "خبر جديد";
  const notificationOptions = {
    body: body || "",
    icon: "/images/logo.jpeg",   // adjust path to your app icon
    badge: "/images/logo.jpeg",    // small monochrome icon shown on Android
    image: image || undefined,
    // Attach custom data so we can read it in the click handler below
    data: { slug, newsId, url: slug ? `/news/${slug}` : "/" },
    // Vibrate pattern (ms on / off)
    vibrate: [200, 100, 200],
    // Keep the notification visible until the user interacts with it
    requireInteraction: true,
    // Tag groups duplicate notifications (same slug = replace old one)
    tag: slug || newsId || "default",
    actions: [
      { action: "open",    title: "اقرأ المقال" },
      { action: "dismiss", title: "إغلاق" },
    ],
  };


  // Show the notification
  self.registration.showNotification(notificationTitle, notificationOptions);
});

// ── Notification click handler ───────────────────────────────
// Fires when the user taps the notification or one of its action buttons.
self.addEventListener("notificationclick", (event) => {
  event.notification.close(); // dismiss the notification tray entry

  const action = event.action; // "open" | "dismiss" | "" (body click)
  if (action === "dismiss") return;

  // Build the target URL from the data attached above
  const targetUrl = event.notification.data?.url || "/";
  const fullUrl   = new URL(targetUrl, self.location.origin).href;

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        // If a tab with the target URL is already open, focus it
        for (const client of windowClients) {
          if (client.url === fullUrl && "focus" in client) {
            return client.focus();
          }
        }
        // Otherwise open a new tab
        if (clients.openWindow) {
          return clients.openWindow(fullUrl);
        }
      })
  );
});

// ── Service-worker lifecycle ─────────────────────────────────
// Immediately activate the new SW without waiting for old tabs to close.
self.addEventListener("install",  () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(clients.claim())
);