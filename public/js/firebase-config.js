// Firebase Web SDK configuration synced with Barta(chat)-1.apk (project: barta-chat-fee98)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile as fbUpdateProfile,
  onAuthStateChanged,
  signOut
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  arrayUnion,
  arrayRemove
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getDatabase,
  ref as rtdbRef,
  set as rtdbSet,
  update as rtdbUpdate,
  get as rtdbGet,
  onValue as rtdbOnValue,
  onDisconnect,
  serverTimestamp as rtdbServerTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js';

export const firebaseConfig = {
  apiKey: "AIzaSyC3S8B7UBRJmsCT-tnzF-UNJFB5vKAx4xU",
  authDomain: "barta-chat-fee98.firebaseapp.com",
  databaseURL: "https://barta-chat-fee98-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "barta-chat-fee98",
  storageBucket: "barta-chat-fee98.firebasestorage.app",
  messagingSenderId: "478230716037",
  appId: "1:478230716037:android:57f89af6a41ebe752fd3ec"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  fbUpdateProfile,
  onAuthStateChanged,
  signOut,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  rtdbRef,
  rtdbSet,
  rtdbUpdate,
  rtdbGet,
  rtdbOnValue,
  onDisconnect,
  rtdbServerTimestamp,
  storageRef,
  uploadBytes,
  getDownloadURL
};
