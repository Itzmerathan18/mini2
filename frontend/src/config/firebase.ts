import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';
const firebaseConfig = {
  apiKey: "AIzaSyC2pgVqBkBZ2IPftfNdJvQIutoUb0YGq0A",
  authDomain: "areca-monitoring.firebaseapp.com",
  projectId: "areca-monitoring",
  storageBucket: "areca-monitoring.firebasestorage.app",
  messagingSenderId: "288408439608",
  appId: "1:288408439608:web:bd2ed596666ac16f9c8fcd",
  measurementId: "G-FSEVKZ6385"
};
// Initialize Firebase
const app = initializeApp(firebaseConfig);
console.log('Firebase (frontend) initialized with project:', firebaseConfig.projectId);
export const auth = getAuth(app);
export const database = getDatabase(app);
export const storage = getStorage(app);
export default app;

