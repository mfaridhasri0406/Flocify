const endpoint = 'https://flocify-f6c3c-default-rtdb.asia-southeast1.firebasedatabase.app/.json';
const fields = ['suhu', 'ph', 'tds', 'kekeruhan', 'jarak', 'r', 'g', 'b', 'c'];
const format = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const statusLine = document.getElementById('status');
let sample = {};

function render(message) {
  for (const field of fields) {
    const value = sample[field];
    document.getElementById(field).textContent = Number.isFinite(value) ? format.format(value) : '–';
  }
  statusLine.textContent = message;
}

function connect() {
  const stream = new EventSource(endpoint);
  function retry(message) {
    stream.close();
    sample = {};
    render(message + ' Mencoba kembali dalam 5 detik.');
    setTimeout(connect, 5000);
  }

  function update(event) {
    const { path, data } = JSON.parse(event.data);
    if (path === '/') {
      if (event.type === 'put') sample = {};
      for (const field of fields) {
        if (data && Object.hasOwn(data, field)) sample[field] = data[field];
      }
    } else {
      const field = path.slice(1);
      if (!fields.includes(field)) return;
      sample[field] = data;
    }
    const hasData = fields.some(field => Number.isFinite(sample[field]));
    render(hasData
      ? 'Data diterima pukul ' + new Date().toLocaleTimeString('id-ID') + '.'
      : 'Menunggu pembacaan sensor dari ESP32.');
  }

  stream.addEventListener('put', update);
  stream.addEventListener('patch', update);
  stream.addEventListener('cancel', () => retry('Izin baca data Firebase ditolak.'));
  stream.addEventListener('auth_revoked', () => retry('Izin baca data Firebase telah berakhir.'));
  stream.onerror = () => retry('Firebase belum dapat diakses. Periksa koneksi dan izin baca data.');
}
connect();
