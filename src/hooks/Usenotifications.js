// ============================================================
// src/hooks/useNotifications.js
//
// React hook that wraps the FCM utility layer.
// Exposes:
//   - status        : "idle" | "loading" | "granted" | "denied" | "unsupported"
//   - foregroundMsg : latest MessagePayload received while app is open
//   - enableNotifications() : triggers the full permission → token flow
//   - isSupported   : boolean — browser supports push
// ============================================================

import { useState, useEffect, useCallback, useRef } from "react";
import {
  requestPermissionAndGetToken,
  subscribeForegroundMessages,
} from "../utils/firebaseMessaging";

/**
 * @typedef {"idle"|"loading"|"granted"|"denied"|"unsupported"|"error"} NotificationStatus
 */

/**
 * Custom hook for Firebase Cloud Messaging.
 *
 * Usage:
 *   const { status, enableNotifications, foregroundMsg } = useNotifications();
 *
 * @returns {{
 *   status: NotificationStatus,
 *   enableNotifications: () => Promise<void>,
 *   foregroundMsg: import("firebase/messaging").MessagePayload | null,
 *   errorMessage: string | null,
 * }}
 */
export function useNotifications() {
  // ── State ────────────────────────────────────────────────
  const [status, setStatus]           = useState(/** @type {NotificationStatus} */ ("idle"));
  const [foregroundMsg, setForegroundMsg] = useState(null);
  const [errorMessage, setErrorMessage]   = useState(null);

  // Ref to hold the unsubscribe fn returned by onMessage
  const unsubscribeRef = useRef(null);

  // ── Derive initial status from current browser permission ──
  useEffect(() => {
    // If the user already granted permission in a previous visit,
    // reflect that immediately so the UI doesn't show "enable" again.
    if (!("Notification" in window)) {
      setStatus("unsupported");
      return;
    }
    if (Notification.permission === "granted") {
      setStatus("granted");
    } else if (Notification.permission === "denied") {
      setStatus("denied");
    }
  }, []);

  // ── Subscribe to foreground messages after permission granted ──
  useEffect(() => {
    if (status !== "granted") return;

    let active = true;

    (async () => {
      const unsub = await subscribeForegroundMessages((payload) => {
        if (active) setForegroundMsg(payload);
      });
      if (active) unsubscribeRef.current = unsub;
    })();

    return () => {
      active = false;
      // Clean up the onMessage listener when the hook unmounts
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
    };
  }, [status]);

  // ── enableNotifications ──────────────────────────────────
  /**
   * Called when the user clicks the "Enable Notifications" button.
   * Runs the full permission → token → Firestore flow.
   */
  const enableNotifications = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(null);

    const result = await requestPermissionAndGetToken();

    if (result.success) {
      setStatus("granted");
    } else {
      // Map error codes to human-readable status
      if (result.error === "permission_denied") {
        setStatus("denied");
        setErrorMessage(
          "لقد رفضت الإذن. يمكنك تفعيله من إعدادات المتصفح."
        );
      } else if (result.error === "notifications_not_supported") {
        setStatus("unsupported");
        setErrorMessage("متصفحك لا يدعم الإشعارات.");
      } else {
        setStatus("error");
        setErrorMessage("حدث خطأ أثناء تفعيل الإشعارات. حاول مجدداً.");
      }
    }
  }, []);

  return {
    status,
    enableNotifications,
    foregroundMsg,
    errorMessage,
  };
}