# Web Seleksi Semifinal Cerdas Cermat

Web ini dibuat khusus untuk menentukan peserta yang lolos ke babak semifinal berdasarkan skor akumulasi.

## Halaman

- `panel.html` — digunakan pada laptop operator.
- `display.html` — digunakan pada laptop yang terhubung ke proyektor.
- `index.html` — halaman pemilih panel atau display.

## Fitur

- Input nomor dada.
- Input skor akumulasi.
- Nomor dada yang sama dapat diperbarui skornya.
- Leaderboard otomatis dari skor terbesar ke skor terkecil.
- Jumlah peserta yang lolos dapat diatur dari panel.
- Peserta dalam kuota diberi status `LOLOS SEMIFINAL`.
- Animasi salip-menyalip ketika posisi peserta berubah.
- Animasi perubahan angka skor.
- Efek khusus ketika peserta baru masuk ke zona lolos.
- Edit dan hapus peserta.
- Reset semua data.

## Menyiapkan Firebase

1. Buat Firebase Project.
2. Tambahkan aplikasi Web.
3. Aktifkan Realtime Database.
4. Salin konfigurasi Firebase ke `firebase-config.js`.
5. Salin isi `firebase-rules.json` ke:
   `Firebase Console → Realtime Database → Rules`
6. Klik `Publish`.

Rules yang disediakan cocok untuk demo atau acara internal. Untuk penggunaan publik, tambahkan autentikasi agar hanya operator yang dapat mengubah data.

## Menjalankan Project

Jangan membuka file langsung dengan `file://`.

### Menggunakan VS Code

1. Buka folder project.
2. Pasang extension Live Server.
3. Klik kanan `index.html`.
4. Pilih `Open with Live Server`.

### Menggunakan Python

```bash
python -m http.server 8080 --bind 0.0.0.0
```

## Menggunakan Dua Laptop

Gunakan kode room yang sama.

Laptop operator:

```text
panel.html?room=utama
```

Laptop proyektor:

```text
display.html?room=utama
```

Setelah display dibuka pada laptop proyektor, tekan `F11` agar tampil layar penuh.

## Tanpa Hosting

Jika kedua laptop berada dalam Wi-Fi yang sama:

1. Jalankan server pada laptop yang menyimpan project.
2. Cari IPv4 laptop tersebut dengan perintah `ipconfig`.
3. Misalnya alamat laptop adalah `192.168.1.8`, buka:

```text
http://192.168.1.8:8080/panel.html?room=utama
http://192.168.1.8:8080/display.html?room=utama
```

Firebase Realtime Database tetap membutuhkan koneksi internet.

## Dengan Hosting

Unggah seluruh file ke Firebase Hosting, Netlify, Vercel, GitHub Pages, atau hosting statis lain.

Contoh:

```text
https://domain-anda.com/panel.html?room=utama
https://domain-anda.com/display.html?room=utama
```
