# Flocify

Situs statis berbahasa Indonesia untuk penelitian pemantauan kualitas air bioflok. Jalankan Live Server atau `python -m http.server` dari akar repositori, lalu buka `/frontend/index.html`. URL halaman lama mengarahkan pengunjung ke folder baru.

- `frontend/` berisi empat halaman, CSS, font, gambar, serta logika tampilan dan interaksi.
- `backend/` berisi modul akses Firebase untuk aliran sensor dan arsip pengukuran. Modul dipanggil dari peramban. Layanan backend berjalan di Firebase dan izin akses diatur melalui Firebase Security Rules.

Halaman Pemantauan membaca aliran peristiwa Firebase Realtime Database secara otomatis melalui endpoint di `backend/realtime.js`. Endpoint saat ini menunjuk ke akar database dan mengharapkan satu objek sampel terbaru dengan properti numerik `suhu` (°C), `ph`, `tds` (ppm), `kekeruhan` (NTU), `jarak` (cm), serta `r`, `g`, `b`, dan `c` (nilai mentah TCS34725). Jika perangkat menulis pada simpul lain, arahkan endpoint ke simpul sampel tersebut. Peramban memerlukan izin baca pada simpul yang dituju. Waktu yang ditampilkan adalah waktu data diterima oleh peramban.

Gambar kolam merupakan ilustrasi yang dihasilkan dengan ImageGen.

Halaman Riwayat mendengarkan 50 dokumen terbaru dari koleksi Cloud Firestore `history` di database `(default)`. Setiap dokumen mewakili satu pembacaan, dengan `timestamp` bertipe Firestore Timestamp dan nama parameter numerik yang sama seperti di atas. Waktu ditampilkan dalam WIB. Nama koleksi diatur oleh `historyCollection` di `backend/arsip.js`. Tombol **Simpan ke riwayat** pada halaman Pemantauan menulis satu dokumen berisi nilai sensor yang tersedia saat diklik dan waktu simpan dari server. Aturan Firestore perlu mengizinkan pengguna membuat dokumen dan membaca riwayat. Pembacaan Realtime Database tidak otomatis disalin ke Firestore.
