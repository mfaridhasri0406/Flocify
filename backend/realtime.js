// ----------------------------------------------------
// KONEKSI KE REALTIME DATABASE
// ----------------------------------------------------

const endpoint = 'https://flocify-f6c3c-default-rtdb.asia-southeast1.firebasedatabase.app/.json';

export function listenToSensor(onUpdate, onDisconnect) {
  const stream = new EventSource(endpoint);
  function retry(message) {
    stream.close();
    onDisconnect(message + ' Mencoba kembali dalam 5 detik.');
    setTimeout(() => listenToSensor(onUpdate, onDisconnect), 5000);
  }

  function update(event) {
    const { path, data } = JSON.parse(event.data);
    onUpdate(event.type, path, data);
  }

  stream.addEventListener('put', update);
  stream.addEventListener('patch', update);
  stream.addEventListener('cancel', () => retry('Izin baca data Firebase ditolak.'));
  stream.addEventListener('auth_revoked', () => retry('Izin baca data Firebase telah berakhir.'));
  stream.onerror = () => retry('Firebase belum dapat diakses. Periksa koneksi dan izin baca data.');
}
