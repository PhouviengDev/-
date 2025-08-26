// DO NOT USE import/export syntax in this file!
// It is a service worker, which does not support ES modules.

// Import and configure the Firebase SDK
// See: https://firebase.google.com/docs/web/setup#access-firebase
self.importScripts('https://www.gstatic.com/firebasejs/10.12.3/firebase-app-compat.js');
self.importScripts('https://www.gstatic.com/firebasejs/10.12.3/firebase-messaging-compat.js');

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

firebase.initializeApp(firebaseConfig);

// This is required to get the service worker messaging instance.
const messaging = firebase.messaging();

// Optional: If you want to handle background notifications here.
// messaging.onBackgroundMessage((payload) => {
//   console.log(
//     '[firebase-messaging-sw.js] Received background message ',
//     payload
//   );
//   // Customize notification here
//   const notificationTitle = payload.notification.title;
//   const notificationOptions = {
//     body: payload.notification.body,
//     icon: '/icon-192x192.png'
//   };

//   self.registration.showNotification(notificationTitle,
//     notificationOptions);
// });
