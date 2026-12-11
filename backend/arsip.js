import { app } from './firebase.js';
import { getFirestore, collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { query, orderBy, limit, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// ----------------------------------------------------
// PENGATURAN CLOUD FIRESTORE
// ----------------------------------------------------

// Halaman Pemantauan menulis ke koleksi yang sama dengan yang dibaca halaman Riwayat.
const historyCollection = 'history';
const readings = collection(getFirestore(app), historyCollection);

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
