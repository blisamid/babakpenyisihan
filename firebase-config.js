import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";

/*
  Ganti seluruh nilai di bawah menggunakan konfigurasi Web App
  dari Firebase Console milik Anda.
*/
const firebaseConfig = {
  apiKey: "AIzaSyA5efZBf94NgX1dZ44-daeK6O3tzO5sAgU",
  authDomain: "babak-penyisihan.firebaseapp.com",
  databaseURL: "https://babak-penyisihan-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "babak-penyisihan",
  storageBucket: "babak-penyisihan.firebasestorage.app",
  messagingSenderId: "399501470692",
  appId: "1:399501470692:web:c735346a7e9353e99335f1"
};

export const isFirebaseConfigured = !Object.values(firebaseConfig).some(
  (value) => String(value).includes("GANTI_DENGAN")
);

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
