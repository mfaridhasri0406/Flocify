# Flocify

Situs statis berbahasa Indonesia untuk penelitian pemantauan kualitas air bioflok. Buka index.html atau jalankan `python -m http.server` dari direktori ini.

Pada halaman Pemantauan, buka **Sumber data sensor** dan masukkan URL yang menyediakan sampel JSON terbaru. Alamat disimpan pada peramban tersebut. Situs memeriksa data lagi lima detik setelah permintaan selesai. Waktu pada layar menunjukkan waktu penerimaan di peramban.

Objek JSON menggunakan properti numerik `suhu` (°C), `ph`, `tds` (ppm), `kekeruhan` (NTU), `jarak` (cm), serta `r`, `g`, `b`, dan `c` (nilai mentah TCS34725). Kanal tanpa nilai numerik ditampilkan sebagai tanda pisah. Untuk akses lintas origin, server data perlu mengizinkan origin situs melalui CORS. Gunakan endpoint HTTPS saat situs disajikan melalui HTTPS.

Gambar kolam merupakan ilustrasi yang dihasilkan dengan ImageGen.
