import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app, messaging } from "./firebase";
import { saveFcmToken } from "./firestore";

export async function requestAndSaveToken(userId: string) {
  if (!messaging) {
    console.log("Firebase Messaging is not available.");
    return;
  }
  if (!userId) {
    console.error("User not logged in. Cannot request and save token.");
    return;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      console.log("Notification permission granted.");
      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      });

      if (token) {
        console.log("✅ Got FCM token:", token);
        await saveFcmToken(userId, token); // Save to Firestore
      } else {
        console.log("⚠️ No registration token available. Request permission.");
      }
    } else {
        console.log("Unable to get permission to notify.");
    }
  } catch (err) {
    console.error("❌ An error occurred while retrieving token.", err);
  }
}

export const onForegroundMessage = (callback: (payload: any) => void) => {
    if (!messaging) {
        console.log("Firebase Messaging is not available for foreground messages.");
        return () => {}; // Return an empty unsubscribe function
    }

    const unsubscribe = onMessage(messaging, (payload) => {
        console.log('Message received in foreground. ', payload);
        callback(payload);
    });

    return unsubscribe;
};
