import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app, messaging } from "./firebase";
import { saveFcmToken as saveFcmTokenToFirestore } from "./firestore";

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
      let registration;
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
        await navigator.serviceWorker.ready;
      }

      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
        serviceWorkerRegistration: registration,
      });

      if (token) {
        // Trim the token to remove any leading/trailing whitespace or quotes
        const cleanToken = token.trim().replace(/^"|"$/g, '');
        console.log("✅ Got FCM token, cleaning and saving:", cleanToken);
        await saveFcmTokenToFirestore(userId, cleanToken); // Save to Firestore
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
