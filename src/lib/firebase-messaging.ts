import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { app } from "./firebase";
import { saveFcmToken as saveFcmTokenToFirestore } from "./firestore";

export type PushSetupResult =
  | "enabled"
  | "ios-install-required"
  | "permission-denied"
  | "permission-required"
  | "unsupported"
  | "error";

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

export function isIosDevice() {
  if (typeof navigator === "undefined") return false;

  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isStandaloneWebApp() {
  if (typeof window === "undefined") return false;

  return window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as NavigatorWithStandalone).standalone);
}

export function getPushEnvironmentStatus(): PushSetupResult | "ready" {
  if (typeof window !== "undefined" && isIosDevice() && !isStandaloneWebApp()) {
    return "ios-install-required";
  }

  if (typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)) {
    return "unsupported";
  }

  if (Notification.permission === "denied") return "permission-denied";
  if (Notification.permission === "default") return "permission-required";
  return "ready";
}

async function registerAndSaveToken(userId: string): Promise<PushSetupResult> {
  if (!userId) {
    console.error("User not logged in. Cannot save a push token.");
    return "error";
  }

  try {
    if (!(await isSupported())) return "unsupported";

    const registration = await navigator.serviceWorker.register(
      "/firebase-messaging-sw.js",
      { scope: "/" },
    );
    await navigator.serviceWorker.ready;

    const token = await getToken(getMessaging(app), {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      console.warn("No FCM registration token was returned.");
      return "error";
    }

    await saveFcmTokenToFirestore(userId, token.trim().replace(/^"|"$/g, ""));
    return "enabled";
  } catch (error) {
    console.error("Unable to register for push notifications.", error);
    return "error";
  }
}

// This must be called from a click/tap handler. Apple requires the permission
// request and subscription to be started by a user gesture.
export async function requestAndSaveToken(userId: string): Promise<PushSetupResult> {
  const environment = getPushEnvironmentStatus();
  if (environment !== "ready" && environment !== "permission-required") {
    return environment;
  }

  if (Notification.permission === "default") {
    const permission = await Notification.requestPermission();
    if (permission === "denied") return "permission-denied";
    if (permission !== "granted") return "permission-required";
  }

  return registerAndSaveToken(userId);
}

// Existing grants can be refreshed on startup without showing a permission
// prompt. This keeps tokens current while preserving Apple's gesture rule.
export async function syncExistingPushToken(userId: string): Promise<PushSetupResult> {
  const environment = getPushEnvironmentStatus();
  if (environment !== "ready") return environment;
  return registerAndSaveToken(userId);
}

export const onForegroundMessage = (callback: (payload: any) => void) => {
  let unsubscribe = () => {};
  let active = true;

  void isSupported().then((supported) => {
    if (!supported || !active) return;

    unsubscribe = onMessage(getMessaging(app), (payload) => {
      console.log("Message received in foreground.", payload);
      callback(payload);
    });
  }).catch((error) => {
    console.warn("Foreground messaging is unavailable.", error);
  });

  return () => {
    active = false;
    unsubscribe();
  };
};
