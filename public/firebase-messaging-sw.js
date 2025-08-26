// public/firebase-messaging-sw.js
import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging/sw';

// NOTE: This file cannot use process.env, so the configuration is hardcoded.
// These values are public and safe to be exposed in client-side code.
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase
try {
    const app = initializeApp(firebaseConfig);
    const messaging = getMessaging(app);
    console.log("Firebase Messaging Service Worker Initialized");
} catch (error) {
    console.error("Error initializing Firebase in Service Worker:", error);
}
