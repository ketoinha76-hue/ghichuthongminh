import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  signInAnonymously, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc, 
  query, 
  orderBy, 
  where,
  onSnapshot
} from "firebase/firestore";

// Firebase configuration from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyBurHgIltEQ1MykU6FMAOFQayJ8Q8Pr0jA",
  authDomain: "gen-lang-client-0012295398.firebaseapp.com",
  projectId: "gen-lang-client-0012295398",
  storageBucket: "gen-lang-client-0012295398.firebasestorage.app",
  messagingSenderId: "754646555923",
  appId: "1:754646555923:web:40add3ffb538831dcf4ee6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with custom databaseId if specified
const db = getFirestore(app, "ai-studio-smartnoteapp-12a21954-0425-484b-90e2-5a6fdddd721f");

const auth = getAuth(app);

export { 
  app, 
  db, 
  auth, 
  signInAnonymously, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  where,
  onSnapshot
};
