// ----------------------------------------------------
// PEMBACAAN TERBARU ESP32
// ----------------------------------------------------

const databaseURL = 'https://flocify-f6c3c-default-rtdb.asia-southeast1.firebasedatabase.app';

export async function listenToSensor(onUpdate, onDisconnect) {
  try {
    const [{ app }, { getDatabase, ref, onValue }] = await Promise.all([
      import('./firebase.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js')
    ]);
    const db = getDatabase(app, databaseURL);
    let stopListening;
    onValue(ref(db, '.info/connected'), connection => {
      stopListening?.();
      if (!connection.val()) {
        onDisconnect('Menunggu koneksi ke Firebase…');
        return;
      }
      // Satu peristiwa mewakili seluruh sampel yang dikirim melalui PUT oleh ESP32.
      stopListening = onValue(ref(db, 'Flocify/latest'), snapshot => {
        onUpdate(snapshot.val());
      }, () => onDisconnect('Firebase menolak akses baca data ESP32.'));
    });
  } catch {
    onDisconnect('Koneksi Firebase belum tersedia. Muat ulang halaman untuk mencoba lagi.');
  }
}
