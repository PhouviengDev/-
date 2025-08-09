
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    projectId: "vehicle-booking-defa7",
    appId: "1:676021112125:web:5728c14a5988ac86260954",
    storageBucket: "vehicle-booking-defa7.firebasestorage.app",
    apiKey: "AIzaSyDKEG4hk7jTEiGmHgEhoa7WM7j7xKTi03o",
    authDomain: "vehicle-booking-defa7.firebaseapp.com",
    messagingSenderId: "676021112125",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
