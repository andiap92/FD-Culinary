# Dokumentasi Kode FD Culinary

Dokumen ini menjelaskan susunan proyek, tanggung jawab setiap file, alur kerja halaman, dan cara melakukan perubahan dengan aman. Keterangan teknis ditulis pada tingkat blok, fungsi, dan alur. Komentar yang mengulang setiap tanda kurung, deklarasi, atau baris CSS akan membuat kode lebih sulit dipindai; karena itu komentar di dekat kode menjelaskan maksud, keputusan, dan bagian yang mungkin tidak jelas.

## 1. Gambaran umum

FD Culinary adalah katalog web statis. Browser menampilkan halaman, menjalankan JavaScript untuk katalog dan keranjang, lalu membuka WhatsApp dengan ringkasan pesanan. Server Node.js hanya mengirimkan file statis. Tidak ada API pemesanan, database, ataupun penyimpanan pesanan di server.

```mermaid
flowchart LR
    DATA[src/data/catalog.js] --> APP[src/js/app.js]
    HTML[public/index.html] --> BROWSER[Browser]
    CSS[src/css/styles.css] --> BROWSER
    APP --> BROWSER
    BROWSER -->|Permintaan file| SERVER[server.js]
    SERVER --> FILES[public/ dan src/]
    BROWSER -->|Pesan checkout| WA[WhatsApp]
```

## 2. Susunan folder dan file

| Lokasi | Tanggung jawab |
| --- | --- |
| `public/index.html` | Struktur semantik halaman, navigasi, katalog, ulasan, footer, dialog keranjang, dan elemen yang diisi JavaScript. |
| `src/js/app.js` | Perilaku di browser: pencarian, filter, pilihan ukuran, kartu produk, keranjang, checkout WhatsApp, ulasan, video, menu ponsel, dan animasi masuk. |
| `src/data/catalog.js` | Konfigurasi toko, nomor WhatsApp, daftar produk, harga, gambar, dan ulasan. |
| `src/css/styles.css` | Warna, tata letak, komponen antarmuka, animasi, dan aturan responsif untuk layar kecil. |
| `server.js` | Server HTTP Node.js yang menyajikan halaman, sumber, dan aset dengan tipe konten serta header keamanan. |
| `scripts/stress-test.js` | Skrip pemeriksaan endpoint dan pengiriman permintaan paralel untuk mengamati perilaku server lokal. |
| `public/assets/` | Gambar, ikon, dan media yang dirujuk oleh HTML maupun data katalog. |
| `package.json` | Metadata, versi Node.js yang dibutuhkan, dan perintah npm. |
| `.nvmrc` | Versi Node.js yang dipilih untuk lingkungan lokal. |
| `render.yaml` | Konfigurasi deployment preview pada Render. |
| `README.md` | Ringkasan proyek, cara menjalankan lokal, dan langkah deployment preview. |
| `ALUR-SISTEM.md` | Diagram alur dan batas sistem sebagaimana diimplementasikan. |

## 3. Alur halaman dari awal sampai checkout

1. Browser meminta `/`; `server.js` memetakan alamat tersebut ke `public/index.html`.
2. HTML memuat `/src/css/styles.css` dan modul `/src/js/app.js`.
3. `app.js` mengimpor `catalogItems`, `reviews`, dan `siteConfig` dari `catalog.js`.
4. `initializeApp()` mengisi tahun dan tautan WhatsApp, menampilkan ulasan dan produk, menyiapkan media serta animasi, lalu mendaftarkan event.
5. Pengunjung memilih keluarga produk atau memasukkan kata pencarian. `getVisibleProducts()` memilih produk yang cocok dan `renderProducts()` memperbarui kartu.
6. Pilihan ukuran dan tombol tambah/kurang memperbarui `state.cart`, sebuah `Map` di memori browser. `renderCart()` menghitung ulang jumlah dan harga untuk dialog serta bar ringkasan.
7. Tombol checkout membentuk rincian pesanan, mengodekan pesan untuk URL WhatsApp, menyimpannya sementara di `sessionStorage`, mengosongkan keranjang, lalu menampilkan dialog terima kasih.
8. Sesudah tiga detik halaman dimuat ulang. Saat inisialisasi berikutnya, URL yang disimpan dibaca dan browser diarahkan ke WhatsApp. Pengunjung masih perlu memeriksa dan mengirim pesannya sendiri.

## 4. Penjelasan modul JavaScript

### `src/data/catalog.js`

- `siteConfig`: nama toko, nomor WhatsApp, pesan awal, dan jalur video. Ganti nomor di sini ketika tujuan checkout berubah.
- `catalogItems`: sumber data produk. Setiap produk memiliki `id` yang stabil, kategori/keluarga, ukuran, harga, jalur gambar, dan deskripsi. Untuk minuman, `price1L` menyediakan harga ukuran satu liter.
- `reviews`: isi testimoni, kategori yang terkait, rating, dan gambar pelanggan.
- Data ini dipisah dari perilaku antarmuka agar perubahan harga atau katalog tidak perlu mengubah logika render.

### `src/js/app.js`

#### Data dan elemen halaman

- `drinkSizes` menyatakan pilihan ukuran yang tersedia.
- `state` mengumpulkan keadaan yang berubah saat pengguna berinteraksi: kategori aktif, keluarga produk, indeks ulasan, pencarian, keranjang, dan ukuran pilihan.
- `elements` mengumpulkan referensi elemen DOM yang dipakai berulang sehingga fungsi tidak perlu mencari elemen yang sama berulang kali.
- `pendingCheckoutKey` adalah kunci `sessionStorage` untuk membawa URL checkout melewati muat ulang halaman.

#### Harga, pilihan, dan keranjang

- `formatCurrency()` menampilkan harga sebagai Rupiah untuk antarmuka.
- `formatWhatsAppAmount()` menampilkan angka ringkas di pesan pesanan.
- `getProductOption()` memilih ukuran dan harga yang sesuai dengan produk.
- `createSizeSelector()` membuat kontrol ukuran pada kartu minuman.
- `changeProductQuantity()` memperbarui jumlah item keranjang dari kartu produk.
- `getCartEntries()` menggabungkan entri keranjang dengan data produk terbaru dan menghitung subtotal tiap baris.
- `renderCart()` memperbarui angka keranjang, daftar item, subtotal, dan tombol checkout.
- `openCartDialog()` menggambar ulang isi keranjang sebelum membuka dialog.
- `handleCartItemsClick()` menangani penambahan, pengurangan, dan penghapusan item dengan satu event listener pada daftar.

#### Checkout

- `getWhatsAppUrl()` menormalisasi nomor telepon lalu mengodekan isi pesan sebagai parameter URL.
- `checkoutToWhatsApp()` menyusun baris produk, kuantitas, dan total; menyimpan URL sementara; membersihkan keranjang; lalu menjalankan transisi ke WhatsApp.
- Keranjang hanya berada di memori selama halaman aktif. Checkout disiapkan di browser, bukan disimpan sebagai transaksi di server.

#### Katalog dan pencarian

- `getVisibleProducts()` menggabungkan filter kategori, keluarga, dan teks pencarian.
- `createProductCard()` menyusun markup satu produk beserta pilihan ukuran dan jumlah.
- `renderProducts()` menampilkan seluruh hasil filter atau keadaan kosong.
- `updateProductCard()` memperbarui satu kartu setelah jumlah berubah.
- `setActiveProductFamily()` mengubah keluarga yang dipilih lalu menggambar ulang katalog dan ulasan.
- `handleProductFamilyClick()`, `handleSearchInput()`, dan `handleProductGridClick()` menerjemahkan interaksi pengguna ke pembaruan state.

#### Ulasan dan perilaku halaman

- `createReviewMarkup()` menyusun isi satu ulasan.
- `showReview()`, `showNextReview()`, dan `showPreviousReview()` memilih ulasan yang terlihat.
- `getVisibleReviews()` dan `renderReviewsForActiveCategory()` memfilter ulasan berdasarkan kategori aktif.
- `renderReviewProgress()` membuat indikator navigasi; `handleReviewProgressClick()` menangani klik indikator.
- `startReviewAutoplay()` dan `restartReviewAutoplay()` mengatur pergantian ulasan otomatis.
- `setupRevealAnimations()` menampilkan bagian halaman ketika masuk ke area pandang.
- `toggleMobileMenu()` dan `closeMobileMenu()` mengatur navigasi layar kecil.
- `setupVideoSource()` memasang sumber video dari konfigurasi dan mengatur placeholder.
- `bindEvents()` mendaftarkan semua event tombol, formulir pencarian, dialog, navigasi, katalog, dan ulasan.
- `initializeApp()` menjadi satu titik awal yang menyiapkan seluruh halaman. Pemanggilan di akhir file memulai aplikasi.

### `public/index.html`

Elemen HTML memakai `id` yang dirujuk oleh `elements` di JavaScript. Bagian utama tersusun dalam urutan berikut:

1. `<head>`: metadata bahasa, viewport, deskripsi, judul, dan stylesheet.
2. `<header>`: identitas merek, tombol navigasi ponsel, tombol keranjang, tautan bagian halaman, dan pencarian.
3. `<main>`: hero, cerita toko, katalog dinamis, bar keranjang, video, ulasan, dan ajakan penutup.
4. `<footer>`: informasi merek, tautan sosial, WhatsApp, dan tahun.
5. `<dialog>`: dialog keranjang dan konfirmasi checkout.
6. `<script type="module">`: memuat modul aplikasi setelah struktur HTML tersedia.

Kartu katalog dan kartu ulasan dibuat dari JavaScript karena isinya berasal dari data. Elemen dengan `data-*` digunakan sebagai penanda aksi atau filter.

### `src/css/styles.css`

CSS dikelompokkan berdasarkan tampilan, bukan satu aturan per berkas:

- Baris 1–105: token visual, font, reset, dan gaya dasar.
- Baris 106–288: header, pencarian, tombol, dan kontrol umum.
- Baris 289–533: hero dan bagian cerita.
- Baris 534–803: katalog, kartu produk, harga, dan kuantitas.
- Baris 804–1030: video, ulasan, dan ajakan penutup.
- Baris 1030–1112: footer dan tautan sosial.
- Baris 1113–1537: dialog, keranjang, serta kontrol jumlah.
- Baris 1538–1577: efek gambar, animasi masuk, dan utilitas interaksi.
- Baris 1578–akhir: breakpoint tablet/ponsel serta preferensi pengurangan gerak.

Untuk menyesuaikan tampilan ponsel, periksa aturan `@media` di bagian akhir. Untuk mengubah warna global, periksa variabel CSS di `:root` sebelum mengganti nilai berulang.

## 5. Server dan deployment

### `server.js`

- Membentuk jalur absolut untuk folder proyek, `public`, dan `src`.
- Mengambil host serta port dari environment, dengan nilai lokal bawaan.
- `mimeTypes` menentukan header `Content-Type` berdasarkan ekstensi.
- `securityHeaders` mengirim kebijakan keamanan browser untuk setiap respons.
- `resolveRequestPath()` mendekode URL, memetakan `/` ke halaman utama, memisahkan `/src/*` dari aset publik, dan menolak jalur yang keluar dari akar folder yang diizinkan.
- `sendError()` mengirim respons teks untuk kesalahan HTTP.
- `handleRequest()` menerima hanya GET/HEAD, membatasi panjang URL, membaca file, lalu mengembalikan 200/400/404/405/414/500 sesuai kasus.
- Konfigurasi terakhir membatasi ukuran header dan waktu request, menangani kesalahan koneksi, lalu memulai server.

### Runtime dan Render

- `package.json` menyediakan `npm start`, `npm run dev`, dan `npm run stress` serta menetapkan Node.js `>=24.22.1 <25`.
- `.nvmrc` memilih Node.js `24.22.1` untuk pengelola versi lokal.
- `render.yaml` menjalankan `npm ci` saat build dan `npm start` sebagai proses web.

## 6. Skrip pemeriksaan server

`npm run stress` menjalankan `scripts/stress-test.js`. Skrip ini:

1. Memilih port sementara dan menyalakan `server.js` sebagai proses anak.
2. Menunggu server menerima request.
3. Memeriksa halaman utama, berkas JavaScript, file yang hilang, jalur traversal, metode POST, batas URL, serta header CSP.
4. Mengirim 2.000 permintaan GET dengan 40 worker, menghitung sukses/gagal, laju request, dan latensi p95.
5. Menghentikan proses server di blok `finally`.

Ini adalah utilitas pemeriksaan beban server, bukan bagian dari aplikasi browser.

## 7. Cara melakukan perubahan

### Menambah atau mengubah produk

1. Buka `src/data/catalog.js`.
2. Tambahkan objek dengan `id` unik dan stabil serta properti yang sama dengan produk sejenis.
3. Isi harga, deskripsi, kategori, keluarga, ukuran, dan jalur gambar yang benar.
4. Untuk minuman ukuran satu liter, isi `price1L`; untuk produk lain, gunakan struktur yang sesuai dengan kartu yang sudah ada.

### Mengubah nomor WhatsApp

1. Ubah `siteConfig.whatsappNumber` di `src/data/catalog.js`.
2. Masukkan nomor yang benar; `getWhatsAppUrl()` menghapus tanda baca dan mengubah awalan lokal `0` menjadi kode negara `62`.

### Mengubah konten atau tampilan

1. Ubah struktur dan teks di `public/index.html`.
2. Pertahankan `id` yang dipakai `app.js`, kecuali referensi JavaScript ikut diperbarui.
3. Ubah gaya komponen di `src/css/styles.css`; periksa breakpoint ponsel dan tablet.

### Menjalankan aplikasi lokal

1. Gunakan Node.js `24.22.1`.
2. Jalankan `npm install` jika dependensi belum dipasang.
3. Jalankan `npm run dev` untuk server dengan pemantauan perubahan atau `npm start` untuk server biasa.
4. Buka `http://localhost:3000`.

## 8. Panduan clean code yang dipakai

- Pisahkan data, struktur, perilaku, dan presentasi ke file masing-masing.
- Gunakan nama fungsi yang menyatakan tindakan atau hasilnya.
- Jaga satu fungsi agar berfokus pada satu tugas yang dapat dijelaskan.
- Pertahankan satu sumber data produk dan konfigurasi agar nilai tidak tersebar.
- Gunakan komentar untuk menjelaskan maksud, alasan, batas, atau perilaku yang tidak terlihat dari nama; hindari komentar yang hanya menyalin sintaks kode.
- Saat menambah fungsi DOM, pastikan elemen HTML dan referensinya di JavaScript tetap sinkron.

Komentar yang bermakna di dalam `app.js`, `catalog.js`, dan HTML menjelaskan kelompok/fungsi utama. Dokumentasi ini menjadi peta menyeluruh supaya pembaca dapat memahami bagian-bagian rinci tanpa memenuhi setiap baris CSS atau markup dengan komentar berulang.
