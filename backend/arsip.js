import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getFirestore, collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { query, orderBy, limit, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// ----------------------------------------------------
// PENGATURAN CLOUD FIRESTORE
// ----------------------------------------------------

const firebaseConfig = {
  apiKey: "AIzaSyAb1gofEzRby_zfL5-J-ax4vKbTcME67EQ",
  authDomain: "flocify-f6c3c.firebaseapp.com",
  projectId: "flocify-f6c3c",
  appId: "1:697660566287:web:e8c8f235d315e9593e6c7a"
};
// Halaman Pemantauan menulis ke koleksi yang sama dengan yang dibaca halaman Riwayat.
const historyCollection = 'history';
const readings = collection(getFirestore(initializeApp(firebaseConfig)), historyCollection);

// ----------------------------------------------------
// SIMPAN PEMBACAAN SENSOR
// ----------------------------------------------------

export function saveReading(values) {
  // Waktu simpan berasal dari server agar urutan arsip konsisten antarperangkat.
  return addDoc(readings, { ...values, timestamp: serverTimestamp() });
}

// ----------------------------------------------------
// BACA RIWAYAT TERBARU
// ----------------------------------------------------

export function listenToHistory(onUpdate, onError) {
  const recent = query(readings, orderBy('timestamp', 'desc'), limit(50));
  return onSnapshot(recent, { includeMetadataChanges: true }, onUpdate, onError);
}
