// ----------------------------------------------------
// PENGATURAN DATA SENSOR
// ----------------------------------------------------

import { listenToSensor } from '../backend/realtime.js';
const fields = ['suhu', 'ph', 'tds', 'turbidity_ao_v', 'jarak', 'r', 'g', 'b', 'c'];
const format = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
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
    const { saveReading } = await import('../backend/arsip.js');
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

let lastTimestamp;

listenToSensor(data => {
  sample = {};
  const issues = [];
  if (!data) {
    element('diagnostic').hidden = true;
    element('color-info').textContent = 'Menunggu data warna dari ESP32.';
    render('Firebase terhubung. Menunggu kiriman pertama dari ESP32.');
    return;
  }

  // Abaikan nilai yang ditandai gagal oleh firmware, sekalipun masih berupa angka.
  const parameters = [
    ['suhu', 'suhu_c', 'Suhu'],
    ['ph', 'ph', 'pH'],
    ['tds', 'tds_ppm', 'TDS'],
    ['jarak', 'jarak_air_cm', 'Jarak']
  ];
  for (const [field, key, label] of parameters) {
    const value = data[key];
    if (data[field + '_valid'] === false || (field === 'ph' && (value < 0 || value > 14))) {
      issues.push(label);
    } else if (Number.isFinite(value)) {
      sample[field] = value;
    }
  }
  for (const key of ['turbidity_ao_v', 'r', 'g', 'b', 'c']) {
    if (Number.isFinite(data[key])) sample[key] = data[key];
  }
  element('diagnostic').hidden = !issues.length;
  element('diagnostic').textContent = 'Pembacaan tidak valid: ' + issues.join(', ') + '.';
  element('color-info').textContent = ['r', 'g', 'b', 'c'].some(key => key in sample)
    ? 'Intensitas cahaya pada empat kanal sensor.'
    : 'ESP32 belum mengirim data warna.';

  // Saat koneksi kembali, hindari mencatat sampel yang sama dua kali.
  const timestamp = Number.isFinite(data.timestamp) ? data.timestamp : null;
  if (timestamp === null || timestamp !== lastTimestamp) {
    const time = timestamp ?? Date.now();
    for (const [field, points] of historyByField) {
      if (Number.isFinite(sample[field])) {
        points.push({time, value: sample[field]});
        if (points.length > 30) points.shift();
      }
    }
    lastTimestamp = timestamp;
  }
  render(timestamp === null ? 'Data ESP32 diterima tanpa waktu pengiriman.'
    : 'Kiriman terakhir dari ESP32: ' + new Date(timestamp).toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'}) + ' WIB.');
}, message => {
  sample = {};
  element('diagnostic').hidden = true;
  element('color-info').textContent = 'Menunggu koneksi ke ESP32.';
  render(message);
});
