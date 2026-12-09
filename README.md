# Flocify

Situs statis berbahasa Indonesia untuk penelitian pemantauan kualitas air bioflok. Buka index.html atau jalankan `python -m http.server` dari direktori ini.

Halaman Pemantauan membaca aliran peristiwa Firebase Realtime Database secara otomatis melalui endpoint di `sensor.js`. Endpoint saat ini menunjuk ke akar database dan mengharapkan satu objek sampel terbaru dengan properti numerik `suhu` (°C), `ph`, `tds` (ppm), `kekeruhan` (NTU), `jarak` (cm), serta `r`, `g`, `b`, dan `c` (nilai mentah TCS34725). Jika perangkat menulis pada simpul lain, arahkan endpoint ke simpul sampel tersebut. Peramban memerlukan izin baca pada simpul yang dituju. Waktu yang ditampilkan adalah waktu data diterima oleh peramban.

Gambar kolam merupakan ilustrasi yang dihasilkan dengan ImageGen.
