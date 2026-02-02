// Firebase configuration for Cocopeat Analyzer
import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyA-owgSPKINSCUvqKff1r0-7X2LHjMbYn8",
  authDomain: "copeat-9f468.firebaseapp.com",
  databaseURL: "https://copeat-9f468-default-rtdb.firebaseio.com",
  projectId: "copeat-9f468",
  storageBucket: "copeat-9f468.firebasestorage.app",
  messagingSenderId: "521278137896",
  appId: "1:521278137896:web:a591a0bf557413348e771d",
  measurementId: "G-0QJQ9STPVL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);
export const storage = getStorage(app);
export default app;
