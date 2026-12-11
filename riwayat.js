const firebaseConfig = {
  apiKey: "AIzaSyAb1gofEzRby_zfL5-J-ax4vKbTcME67EQ",
  authDomain: "flocify-f6c3c.firebaseapp.com",
  projectId: "flocify-f6c3c",
  appId: "1:697660566287:web:e8c8f235d315e9593e6c7a"
};
const historyCollection = 'history';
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

function showError(error) {
  region.hidden = true;
  retry.hidden = false;
  status.textContent = error.code === 'permission-denied'
    ? 'Firestore menolak akses baca ke riwayat sensor.'
    : 'Riwayat belum dapat dimuat. Periksa koneksi lalu coba lagi.';
}

try {
  const [{ initializeApp }, { getFirestore, collection, query, orderBy, limit, onSnapshot }] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')
  ]);
  const db = getFirestore(initializeApp(firebaseConfig));
  const recent = query(collection(db, historyCollection), orderBy('timestamp', 'desc'), limit(50));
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
