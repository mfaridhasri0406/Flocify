const fields = ['suhu','ph','tds','kekeruhan','jarak','r','g','b','c'];
const byId = id => document.getElementById(id);
const format = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 2});
const input = byId('url');
let endpoint = '';
let timer;
let request;
try { endpoint = localStorage.getItem('flocify.endpoint') || ''; } catch {}
input.value = endpoint;

function clearValues() {
  for (const field of fields) byId(field).textContent = '–';
}

async function refresh() {
  const controller = new AbortController();
  request = controller;
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(endpoint, {signal: controller.signal, cache: 'no-store', credentials: 'omit'});
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!data || !fields.some(field => Number.isFinite(data[field]))) throw new Error();
    if (request !== controller) return;
    for (const field of fields) {
      byId(field).textContent = Number.isFinite(data[field]) ? format.format(data[field]) : '–';
    }
    byId('status').textContent = 'Data diterima pukul ' + new Date().toLocaleTimeString('id-ID') + '. Pembaruan setiap 5 detik.';
  } catch {
    if (request !== controller) return;
    clearValues();
    byId('status').textContent = 'Data belum dapat dibaca. Periksa alamat dan koneksi perangkat. Percobaan berikutnya dalam 5 detik.';
  } finally {
    clearTimeout(timeout);
    if (request === controller) timer = setTimeout(refresh, 5000);
  }
}

document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  let url;
  try {
    url = new URL(input.value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error();
  } catch {
    byId('message').textContent = 'Masukkan alamat HTTP atau HTTPS yang valid.';
    return;
  }
  endpoint = url.href;
  try { localStorage.setItem('flocify.endpoint', endpoint); } catch {}
  clearTimeout(timer);
  request?.abort();
  clearValues();
  byId('message').textContent = '';
  byId('status').textContent = 'Menghubungi sumber data…';
  refresh();
});
if (endpoint) refresh();
