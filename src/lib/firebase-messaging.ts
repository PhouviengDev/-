import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { app, messaging } from './firebase';
import { saveFcmToken } from './firestore';

export const requestNotificationPermission = async (userId: string, isDriver: boolean) => {
    if (!messaging) {
        console.log("Firebase Messaging is not available.");
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            console.log('Notification permission granted.');
            // Pass the VAPID key here
            const currentToken = await getToken(messaging, { vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY });
            if (currentToken) {
                console.log('FCM Token:', currentToken);
                await saveFcmToken(userId, currentToken, isDriver);
            } else {
                console.log('No registration token available. Request permission to generate one.');
            }
        } else {
            console.log('Unable to get permission to notify.');
        }
    } catch (error) {
        console.error('An error occurred while retrieving token. ', error);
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
