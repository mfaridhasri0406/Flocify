// ----------------------------------------------------
// KOLOM DAN FORMAT TABEL RIWAYAT
// ----------------------------------------------------

// Urutan ini mengikuti kolom tabel di riwayat.html setelah kolom waktu.
const keys = ['suhu', 'ph', 'tds', 'kekeruhan', 'jarak', 'r', 'g', 'b', 'c'];
const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Jakarta'
});
const status = document.querySelector('#archive-status');
const region = document.querySelector('.archive-scroll');
const rows = region.querySelector('tbody');
const retry = document.querySelector('.archive-retry');
retry.addEventListener('click', () => location.reload());

// ----------------------------------------------------
// PESAN SAAT RIWAYAT GAGAL DIMUAT
// ----------------------------------------------------

function showError(error) {
  region.hidden = true;
  retry.hidden = false;
  status.textContent = error.code === 'permission-denied'
    ? 'Firestore menolak akses baca ke riwayat sensor.'
    : 'Riwayat belum dapat dimuat. Periksa koneksi lalu coba lagi.';
}

// ----------------------------------------------------
// BACA DAN TAMPILKAN RIWAYAT
// ----------------------------------------------------

try {
  const { readings, query, orderBy, limit, onSnapshot } = await import('./arsip.js');
  const recent = query(readings, orderBy('timestamp', 'desc'), limit(50));
  // Perubahan metadata memberi tahu halaman saat hasil dari cache telah dikonfirmasi oleh server.
  onSnapshot(recent, { includeMetadataChanges: true }, snapshot => {
    const records = snapshot.docs.map(doc => {
      const data = doc.data();
      const time = data.timestamp?.toDate?.();
      const row = document.createElement('tr');
      const values = [time ? date.format(time) : '–', ...keys.map(key =>
        Number.isFinite(data[key]) ? number.format(data[key]) : '–')];
      for (const value of values) row.insertCell().textContent = value;
      return row;
    });
    rows.replaceChildren(...records);
    region.hidden = snapshot.empty;
    if (snapshot.metadata.fromCache) {
      status.textContent = snapshot.empty ? 'Menunggu koneksi ke Firestore…' : 'Menampilkan riwayat dari cache peramban.';
    } else {
      status.textContent = snapshot.empty ? 'Belum ada pengukuran tersimpan.' : records.length + ' pembacaan, diurutkan dari yang terbaru.';
    }
  }, showError);
} catch (error) {
  showError(error);
}
