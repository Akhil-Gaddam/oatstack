import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyALCbbRnm50iOsGCTmkjvoBSKQpr-vNZ3E',
  authDomain: 'oat-stack.firebaseapp.com',
  projectId: 'oat-stack',
  storageBucket: 'oat-stack.firebasestorage.app',
  messagingSenderId: '454274583117',
  appId: '1:454274583117:web:91713c4385d68ba128aa04',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
