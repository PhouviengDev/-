import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app, messaging } from "./firebase";
import { saveFcmToken as saveTokenToDb } from "./firestore";

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

// Helper to show instructions if permission is blocked
const showPermissionInstructions = () => {
  // In a real app, you'd show a modal or a more user-friendly message.
  console.log('Please enable notifications in your browser settings to receive updates.');
  if (confirm('Notifications are blocked. Would you like to learn how to enable them in Chrome?')) {
      window.open('https://support.google.com/chrome/answer/3220216', '_blank');
  }
};

// Gets the FCM token.
export const getFCMToken = async (): Promise<string | null> => {
    if (!messaging) {
        console.log("Firebase Messaging is not available.");
        return null;
    }
    try {
        const token = await getToken(messaging, { vapidKey: VAPID_KEY });
        if (token) {
            console.log('FCM token obtained:', token);
            return token;
        } else {
            console.log('No registration token available. This happens if permission is not granted.');
            return null;
        }
    } catch (error) {
        console.error('An error occurred while retrieving token. This is normal if permission is denied.', error);
        return null;
    }
};

// Requests notification permission from the user.
export const requestNotificationPermission = async (): Promise<boolean> => {
    try {
        if (!('Notification' in window)) {
            console.log('This browser does not support desktop notification');
            return false;
        }

        const currentPermission = Notification.permission;

        if (currentPermission === 'granted') {
            console.log('Notification permission already granted.');
            return true;
        }

        if (currentPermission === 'denied') {
            console.log('Notification permission has been blocked.');
            // Optionally, guide the user on how to unblock.
            showPermissionInstructions();
            return false;
        }

        // If permission is 'default', request it from the user.
        if (currentPermission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                console.log('Notification permission granted.');
                return true;
            } else {
                console.log('User denied notification permission.');
                return false;
            }
        }
        return false;
    } catch (error) {
        console.error('Error requesting notification permission:', error);
        return false;
    }
};

// Saves the FCM token for the currently logged-in user.
export const saveTokenForCurrentUser = async (userId: string): Promise<void> => {
    if (!userId) {
        console.error("Cannot save token without a user ID.");
        return;
    }

    console.log(`[FCM] Attempting to save token for user: ${userId}`);
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
        console.log("[FCM] Permission not granted. Aborting token save.");
        return;
    }

    try {
        console.log("[FCM] Permission granted. Attempting to get token...");
        const token = await getFCMToken();
        if (token) {
            console.log(`[FCM] Token found. Saving to Firestore for user ${userId}...`);
            await saveTokenToDb(userId, token);
            console.log(`[FCM] Token successfully saved for user: ${userId}`);
        } else {
            console.log("[FCM] Could not get token even though permission was granted.");
        }
    } catch (error) {
        console.error('[FCM] Error getting or saving FCM token:', error);
    }
};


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
