// DO NOT USE import/export in service workers
self.addEventListener('notificationclick', (event) => {
  const message = event.notification.data?.FCM_MSG;
  const path = message?.data?.url || message?.notification?.data?.url || '/home';
  const targetUrl = new URL(path, self.location.origin);

  // Only navigate within this application, even if malformed push data arrives.
  if (targetUrl.origin !== self.location.origin) return;

  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        const appClient = clientList.find(
          (client) => new URL(client.url).origin === targetUrl.origin,
        );

        if (appClient) {
          const navigatedClient = 'navigate' in appClient
            ? await appClient.navigate(targetUrl.href)
            : appClient;
          return navigatedClient?.focus();
        }

        return self.clients.openWindow(targetUrl.href);
      }),
  );
});

self.importScripts('https://www.gstatic.com/firebasejs/11.9.1/firebase-app-compat.js');
self.importScripts('https://www.gstatic.com/firebasejs/11.9.1/firebase-messaging-compat.js');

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

messaging.onBackgroundMessage(() => {
  // iOS may use a temporary banner even when persistence is requested. Keep
  // an app-icon badge visible until the user opens the installed web app.
  if ('setAppBadge' in self.navigator) {
    self.navigator.setAppBadge(1).catch(() => {});
  }
});

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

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
