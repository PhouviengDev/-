// This file is intentionally left blank in the initial setup.
// Firebase will automatically generate the necessary service worker logic.
// For custom background message handling, you would add logic here.
import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging/sw';

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

// Background message handler (optional)
// self.addEventListener('push', (event) => {
//   const notification = event.data.json().notification;
//   event.waitUntil(
//     self.registration.showNotification(notification.title, {
//       body: notification.body,
//       icon: notification.icon,
//     })
//   );
// });
