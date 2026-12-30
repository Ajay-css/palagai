
import { initializeApp } from
    "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import { getAuth } from
    "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import { getFirestore } from
    "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyD0CoxoQW_fZ22x8YTrjhT1YFs2AyH8eYg",
    authDomain: "notley-42349.firebaseapp.com",
    projectId: "notley-42349",
    storageBucket: "notley-42349.firebasestorage.app",
    messagingSenderId: "362283372454",
    appId: "1:362283372454:web:cac0a8218a721a7f56c967",
    measurementId: "G-4M6DF2G9B2"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);