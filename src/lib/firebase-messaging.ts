import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported,
  onMessage,
} from "firebase/messaging";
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
type PushDevicePlatform = "android" | "ios" | "desktop";

export const PUSH_SETUP_STATUS_EVENT = "vehicle-booking:push-setup-status";
const IPHONE_PUSH_REPAIR_KEY = "vehicle-booking:iphone-push-repair";
const IPHONE_PUSH_REPAIR_VERSION = "2026-09-30-v1";

function publishPushSetupStatus(status: PushSetupResult) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PUSH_SETUP_STATUS_EVENT, { detail: status }));
}

export function isIosDevice() {
  if (typeof navigator === "undefined") return false;

  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isIphoneDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPod/.test(navigator.userAgent);
}

function getPushDevicePlatform(): PushDevicePlatform {
  if (/Android/i.test(navigator.userAgent)) return "android";
  if (isIosDevice()) return "ios";
  return "desktop";
}

export function needsIphonePushRepair() {
  if (!isIphoneDevice() || typeof window === "undefined") return false;

  try {
    return window.localStorage.getItem(IPHONE_PUSH_REPAIR_KEY) !==
      IPHONE_PUSH_REPAIR_VERSION;
  } catch {
    // Keep the repair action available when iOS blocks local storage.
    return true;
  }
}

function markIphonePushRepairComplete() {
  if (!isIphoneDevice() || typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      IPHONE_PUSH_REPAIR_KEY,
      IPHONE_PUSH_REPAIR_VERSION,
    );
  } catch {
    // A valid subscription does not depend on this convenience marker.
  }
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

let registrationInFlight: Promise<PushSetupResult> | null = null;

async function performRegistrationAndSaveToken(
  userId: string,
  forceRefresh = false,
): Promise<PushSetupResult> {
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

    // Ask Safari to activate the newest worker before binding a subscription.
    // Failure here (for example while offline) should not block token recovery.
    await registration.update().catch((error) => {
      console.warn("Unable to check for a service worker update.", error);
    });
    await navigator.serviceWorker.ready;

    const messaging = getMessaging(app);
    if (forceRefresh) {
      // iOS can retain a granted permission while its underlying APNs-backed
      // PushSubscription is no longer usable. Rebuilding both layers produces
      // a fresh FCM registration for this Home Screen installation.
      await deleteToken(messaging).catch((error) => {
        console.warn("Unable to delete the previous FCM token.", error);
      });

      const existingSubscription = await registration.pushManager.getSubscription();
      if (existingSubscription) {
        await existingSubscription.unsubscribe().catch((error) => {
          console.warn("Unable to remove the previous push subscription.", error);
        });
      }
    }

    const token = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      console.warn("No FCM registration token was returned.");
      return "error";
    }

    await saveFcmTokenToFirestore(
      userId,
      token.trim().replace(/^"|"$/g, ""),
      getPushDevicePlatform(),
    );
    markIphonePushRepairComplete();
    publishPushSetupStatus("enabled");
    return "enabled";
  } catch (error) {
    console.error("Unable to register for push notifications.", error);
    publishPushSetupStatus("error");
    return "error";
  }
}

function registerAndSaveToken(
  userId: string,
  forceRefresh = false,
): Promise<PushSetupResult> {
  if (registrationInFlight) return registrationInFlight;

  registrationInFlight = performRegistrationAndSaveToken(userId, forceRefresh)
    .finally(() => {
      registrationInFlight = null;
    });
  return registrationInFlight;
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

  return registerAndSaveToken(userId, isIphoneDevice() && needsIphonePushRepair());
}

// Provides a user-gesture recovery path for an iPhone whose permission is
// granted but whose APNs-backed web push subscription has become stale.
export async function repairAndSaveToken(userId: string): Promise<PushSetupResult> {
  const environment = getPushEnvironmentStatus();
  if (environment !== "ready" && environment !== "permission-required") {
    return environment;
  }

  if (Notification.permission === "default") {
    const permission = await Notification.requestPermission();
    if (permission === "denied") return "permission-denied";
    if (permission !== "granted") return "permission-required";
  }

  return registerAndSaveToken(userId, true);
}

// Existing grants can be refreshed on startup without showing a permission
// prompt. This keeps tokens current while preserving Apple's gesture rule.
export async function syncExistingPushToken(userId: string): Promise<PushSetupResult> {
  const environment = getPushEnvironmentStatus();
  if (environment !== "ready") return environment;
  return registerAndSaveToken(userId, isIphoneDevice() && needsIphonePushRepair());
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
