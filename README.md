# Flocify

Situs statis berbahasa Indonesia untuk penelitian pemantauan kualitas air bioflok. Jalankan Live Server atau `python -m http.server` dari akar repositori, lalu buka `/index.html`.

- `frontend/` berisi halaman Pemantauan, Pengujian, dan Riwayat, CSS, font, gambar, serta logika tampilan dan interaksi.
- `backend/` berisi modul akses Firebase untuk aliran sensor dan arsip pengukuran. Modul dipanggil dari peramban. Layanan backend berjalan di Firebase dan izin akses diatur melalui Firebase Security Rules.

Halaman Pemantauan membaca satu sampel dari `/Flocify/latest` di Realtime Database. Firmware mengirim `suhu_c`, `ph`, `tds_ppm`, `jarak_air_cm`, penanda validitas masing-masing, `turbidity_ao_v` (volt), dan `timestamp` (milidetik Unix). Kanal warna opsional memakai `r`, `g`, `b`, dan `c`. Riwayat mempertahankan kolom NTU untuk data lama.

Gambar kolam merupakan ilustrasi yang dihasilkan dengan ImageGen.

Halaman Riwayat mendengarkan 50 dokumen terbaru dari koleksi Cloud Firestore `history` di database `(default)`. Setiap dokumen mewakili satu pembacaan, dengan `timestamp` bertipe Firestore Timestamp dan parameter numerik sesuai tampilan (`suhu`, `ph`, `tds`, `jarak`, `turbidity_ao_v` dan kanal warna yang tersedia). Waktu ditampilkan dalam WIB. Nama koleksi diatur oleh `historyCollection` di `backend/arsip.js`. Tombol **Simpan ke riwayat** pada halaman Pemantauan menulis satu dokumen berisi nilai sensor yang tersedia saat diklik dan waktu simpan dari server. Aturan Firestore perlu mengizinkan pengguna membuat dokumen dan membaca riwayat. Pembacaan Realtime Database tidak otomatis disalin ke Firestore.
