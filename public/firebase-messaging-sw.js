// DO NOT USE import/export in service workers
self.importScripts('https://www.gstatic.com/firebasejs/10.12.3/firebase-app-compat.js');
self.importScripts('https://www.gstatic.com/firebasejs/10.12.3/firebase-messaging-compat.js');

// IMPORTANT: Replace these with your actual Firebase project configuration values.
const firebaseConfig = {
  apiKey: "AIzaSyDKEG4hk7jTEiGmHgEhoa7WM7j7xKTi03o",
  authDomain: "vehicle-booking-defa7.firebaseapp.com",
  projectId: "vehicle-booking-defa7",
  storageBucket: "vehicle-booking-defa7.firebasestorage.app",
  messagingSenderId: "676021112125",
  appId: "1:676021112125:web:5728c14a5988ac86260954"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

// Optional: You can add a background message handler here if needed.
// messaging.onBackgroundMessage((payload) => {
//   console.log('[firebase-messaging-sw.js] Received background message ', payload);
//   const notificationTitle = payload.notification.title;
//   const notificationOptions = {
//     body: payload.notification.body,
//     icon: '/icon-192x192.png'
//   };
//   self.registration.showNotification(notificationTitle, notificationOptions);
// });
