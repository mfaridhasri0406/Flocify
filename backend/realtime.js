// ----------------------------------------------------
// BACA SEMBILAN JALUR SENSOR MELALUI SATU KONEKSI FIREBASE
// ----------------------------------------------------

const databaseURL = 'https://flocify-f6c3c-default-rtdb.asia-southeast1.firebasedatabase.app';

export async function listenToSensor(fields, onUpdate, onDisconnect) {
  try {
    const [{ app }, { getDatabase, ref, onValue }] = await Promise.all([
      import('./firebase.js'),
      import('https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js')
    ]);
    const db = getDatabase(app, databaseURL);
    const values = {};
    let connected = false;

    // Abaikan cache saat terputus agar nilai lama tidak dapat disimpan sebagai sampel baru.
    onValue(ref(db, '.info/connected'), snapshot => {
      connected = snapshot.val() === true;
      if (!connected) {
        onDisconnect('Menunggu koneksi ke Firebase…');
      } else if (Object.keys(values).length) {
        onUpdate('put', '/', { ...values });
      }
    });

    for (const field of fields) {
      onValue(ref(db, field), snapshot => {
        values[field] = snapshot.val();
        if (connected) onUpdate('put', '/' + field, values[field]);
      }, () => {
        delete values[field];
        if (connected) onUpdate('put', '/' + field, null);
      });
    }
  } catch {
    onDisconnect('Koneksi Firebase belum tersedia. Muat ulang halaman untuk mencoba lagi.');
  }
}
