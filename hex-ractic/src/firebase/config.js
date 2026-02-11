// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDWtze7DiaokdcRxko9AO2YmMEF_82ulKc",
  authDomain: "hexlet-practic-2.firebaseapp.com",
  projectId: "hexlet-practic-2",
  storageBucket: "hexlet-practic-2.firebasestorage.app",
  messagingSenderId: "342593366047",
  appId: "1:342593366047:web:94bd36c042e2700b690d2a",
  measurementId: "G-0LB3FPW4V3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, analytics, db, auth };
