import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyABS7FaZUTurMm-2sCQDk-in_U3nTmN2QA",
  authDomain: "healthduo-b8e94.firebaseapp.com",
  projectId: "healthduo-b8e94",
  storageBucket: "healthduo-b8e94.firebasestorage.app",
  messagingSenderId: "998620635040",
  appId: "1:998620635040:web:7274739a1ce69946d48ec5",
  measurementId: "G-PG1HLWBQBF"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Garantiza que la sesión se mantenga guardada en el iPhone
setPersistence(auth, browserLocalPersistence).catch(() => {});
