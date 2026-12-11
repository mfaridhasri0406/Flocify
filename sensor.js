// ----------------------------------------------------
// PENGATURAN DATA SENSOR
// ----------------------------------------------------

const endpoint = 'https://flocify-f6c3c-default-rtdb.asia-southeast1.firebasedatabase.app/.json';
const fields = ['suhu', 'ph', 'tds', 'kekeruhan', 'jarak', 'r', 'g', 'b', 'c'];
const format = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const statusLine = document.getElementById('status');
let sample = {};
const choices = [...document.querySelectorAll('.parameter-picker button')];
// Grafik memakai 30 pembacaan terakhir per parameter selama halaman ini terbuka.
const historyByField = new Map(choices.map(button => [button.dataset.field, []]));
const clock = new Intl.DateTimeFormat('id-ID', {hour: '2-digit', minute: '2-digit', second: '2-digit'});
const element = id => document.getElementById(id);
const plot = document.querySelector('.plot svg');
let selected = choices[0];

// ----------------------------------------------------
// GRAFIK DAN RIWAYAT SESI
// ----------------------------------------------------

function renderInstrument() {
  const {field, title, unit} = selected.dataset;
  const points = historyByField.get(field);
  const value = sample[field];
  element('metric-title').textContent = title;
  element('metric-value').textContent = Number.isFinite(value) ? format.format(value) : '–';
  element('metric-unit').textContent = unit;
  element('sample-count').textContent = points.length;
  element('empty-history').hidden = points.length > 0;
  const ready = points.length >= 2;
  plot.toggleAttribute('hidden', !ready);
  element('plot-note').hidden = ready;
  element('plot-note').textContent = points.length
    ? 'Tren muncul setelah pembacaan berikutnya.'
    : 'Menunggu pembacaan ' + title.toLowerCase() + '.';
  element('first-time').textContent = ready ? clock.format(points[0].time) : '';
  element('last-time').textContent = ready ? clock.format(points.at(-1).time) : '';
  if (ready) {
    const values = points.map(point => point.value);
    const low = Math.min(...values), high = Math.max(...values);
    const duration = points.at(-1).time - points[0].time;
    // Jarak horizontal mengikuti waktu penerimaan. Jika waktunya sama, gunakan urutan sampel.
    const coordinates = points.map((point, index) => {
      const x = duration ? (point.time - points[0].time) / duration : index / (points.length - 1);
      const y = high === low ? 50 : 94 - 88 * (point.value - low) / (high - low);
      return (3 + 494 * x) + ',' + y;
    });
    plot.querySelector('polyline').setAttribute('points', coordinates.join(' '));
    plot.setAttribute('aria-label', title + ', minimum ' + format.format(low) + ' ' + unit + ', maksimum ' + format.format(high) + ' ' + unit);
  }
  const rows = points.slice().reverse().map(point => {
    const row = document.createElement('li');
    const reading = document.createElement('strong');
    reading.textContent = format.format(point.value) + ' ' + unit;
    row.append(clock.format(point.time), reading);
    return row;
  });
  element('sample-list').replaceChildren(...rows);
}

for (const button of choices) {
  button.addEventListener('click', () => {
    selected.setAttribute('aria-pressed', 'false');
    selected = button;
    selected.setAttribute('aria-pressed', 'true');
    renderInstrument();
  });
}

// ----------------------------------------------------
// TOMBOL SIMPAN KE RIWAYAT
// ----------------------------------------------------

const saveButton = element('save-reading');
const saveFeedback = element('save-feedback');
let saving = false;

function updateSaveButton() {
  // Satu nilai sensor sudah cukup untuk disimpan, termasuk nilai nol.
  const hasReading = fields.some(field => Number.isFinite(sample[field]));
  saveButton.disabled = saving || !hasReading;
  element('save-label').textContent = saving ? 'Menyimpan…' : 'Simpan ke riwayat';
  if (!saving && !saveFeedback.dataset.result) {
    const hint = hasReading ? 'Simpan pembacaan yang sedang tampil.' : 'Menunggu pembacaan sensor sebelum menyimpan.';
    if (saveFeedback.textContent !== hint) saveFeedback.textContent = hint;
  }
}

saveButton.addEventListener('click', async () => {
  if (saveButton.disabled) return;
  // Salin nilai saat tombol diklik agar pembaruan sensor berikutnya tidak mengubah isi arsip ini.
  const values = Object.fromEntries(fields.filter(field => Number.isFinite(sample[field]))
    .map(field => [field, sample[field]]));
  saveFeedback.dataset.result = 'true';
  saving = true;
  updateSaveButton();
  saveFeedback.textContent = 'Menunggu konfirmasi penyimpanan dari Firestore…';
  try {
    const { saveReading } = await import('./arsip.js');
    await saveReading(values);
    saveFeedback.textContent = 'Pembacaan tersimpan. Buka Riwayat untuk melihat hasilnya.';
  } catch (error) {
    saveFeedback.textContent = error.code === 'permission-denied'
      ? 'Pembacaan belum tersimpan. Firestore menolak izin tulis.'
      : 'Pembacaan belum tersimpan. Periksa koneksi lalu coba lagi.';
  } finally {
    saving = false;
    updateSaveButton();
  }
});

// ----------------------------------------------------
// PEMBARUAN TAMPILAN PEMANTAUAN
// ----------------------------------------------------

function render(message) {
  updateSaveButton();
  for (const field of fields) {
    const value = sample[field];
    document.getElementById(field).textContent = Number.isFinite(value) ? format.format(value) : '–';
  }
  statusLine.textContent = message;
  renderInstrument();
}

// ----------------------------------------------------
// KONEKSI KE REALTIME DATABASE
// ----------------------------------------------------

function connect() {
  const stream = new EventSource(endpoint);
  function retry(message) {
    stream.close();
    // Kosongkan tampilan agar pembacaan lama tidak tersimpan sebagai data terkini saat koneksi putus.
    sample = {};
    render(message + ' Mencoba kembali dalam 5 detik.');
    setTimeout(connect, 5000);
  }

  function update(event) {
    const { path, data } = JSON.parse(event.data);
    // Pada akar Realtime Database, put mengganti seluruh sampel dan patch hanya memperbarui kanal yang dikirim.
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
    const time = Date.now();
    for (const [field, points] of historyByField) {
      // Tambahkan titik grafik hanya untuk kanal yang diterima dalam peristiwa ini.
      const received = path === '/' ? data && Object.hasOwn(data, field) : path === '/' + field;
      if (received && Number.isFinite(sample[field])) {
        points.push({time, value: sample[field]});
        if (points.length > 30) points.shift();
      }
    }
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
