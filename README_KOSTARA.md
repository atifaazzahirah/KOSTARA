# KOSTARA

**KOSTARA** adalah aplikasi web untuk membantu pengelolaan kos,
khususnya dalam pencatatan data penghuni, penyewaan kamar, pembayaran,
dan penyampaian notifikasi kepada penghuni melalui Telegram Bot.

Aplikasi menggunakan **React** pada sisi frontend, **Google Apps
Script** sebagai penghubung dan pengolah permintaan, **Google Sheets**
sebagai penyimpanan data, serta **Telegram Bot API** untuk pengiriman
notifikasi.

## Fitur Utama

### 1. Data Penghuni

-   Menampilkan dan mengelola data penghuni kos.
-   Menambahkan data penghuni melalui formulir pada website.
-   Menghubungkan penghuni dengan Telegram Bot.

### 2. Data Sewa

-   Mencatat penyewaan kamar.
-   Menyimpan tanggal masuk, tanggal jatuh tempo, dan tanggal keluar.
-   Menampilkan status sewa, seperti **Aktif** dan **Selesai**.
-   Menyediakan tindakan **Akhiri** untuk mengakhiri masa sewa melalui
    website.

### 3. Pembayaran

-   Mengelola dan menampilkan riwayat pembayaran penghuni.
-   Menampilkan informasi transaksi dan status pembayaran.
-   Pada implementasi saat ini, perubahan status pembayaran masih dapat
    dilakukan secara manual oleh admin. Admin perlu memastikan
    pembayaran benar-benar diterima sebelum menetapkan status berhasil.

### 4. Notifikasi Telegram

-   Menghubungkan penghuni dengan Telegram Bot.
-   Mengirimkan informasi atau pengingat terkait tagihan dan pembayaran.
-   Menyediakan pemeriksaan status bot dan proses pemeriksaan/pengiriman
    ulang notifikasi yang belum berhasil sesuai fungsi backend.

### 5. Backup Data

-   Menyediakan fungsi backup spreadsheet secara manual oleh admin.
-   Sistem membuat salinan spreadsheet Google Sheets ke Google Drive.
-   File backup disimpan dalam folder bernama `BACKUP_KOSTARA` dengan
    nama file yang menyertakan tanggal dan waktu.
-   Backup belum berjalan otomatis. Pemulihan dari salinan backup masih
    memerlukan tindakan admin.

## Teknologi

  Bagian               Teknologi
  -------------------- --------------------
  Frontend             React
  Penghubung/backend   Google Apps Script
  Penyimpanan data     Google Sheets
  Notifikasi           Telegram Bot API
  Penyimpanan backup   Google Drive

## Gambaran Arsitektur

1.  Admin menggunakan website KOSTARA melalui browser.
2.  Frontend React mengirim permintaan ke Google Apps Script.
3.  Google Apps Script memproses permintaan dan membaca atau memperbarui
    data di Google Sheets.
4.  Untuk notifikasi, Google Apps Script berkomunikasi dengan Telegram
    Bot API.
5.  Untuk backup, Google Apps Script menyalin file spreadsheet ke folder
    backup di Google Drive.

## Alur Penggunaan Singkat

1.  Admin masuk ke website KOSTARA.
2.  Admin mengelola data penghuni.
3.  Admin mencatat data sewa dan memantau status penyewaan.
4.  Admin mencatat serta memeriksa pembayaran.
5.  Penghuni dapat dihubungkan dengan Telegram Bot untuk menerima
    notifikasi.
6.  Admin dapat menjalankan backup spreadsheet secara manual melalui
    fungsi backup yang tersedia.

## Konfigurasi dan Menjalankan Aplikasi

Petunjuk instalasi yang tepat bergantung pada struktur repository dan
konfigurasi proyek. Secara umum, persiapkan:

-   Node.js dan npm untuk menjalankan frontend React.
-   Source code frontend KOSTARA.
-   Google Spreadsheet yang digunakan sebagai penyimpanan data.
-   Project Google Apps Script yang terhubung dengan spreadsheet.
-   Telegram Bot dan token bot yang dikonfigurasi secara aman pada sisi
    Apps Script.

### Frontend

Masuk ke direktori frontend, kemudian instal dependensi:

``` bash
npm install
```

Jalankan aplikasi dalam mode pengembangan:

``` bash
npm start
```

Jika proyek menggunakan perintah atau bundler yang berbeda, ikuti script
pada `package.json`.

### Google Apps Script

1.  Siapkan Google Spreadsheet untuk penyimpanan data KOSTARA.
2.  Buka project Google Apps Script yang digunakan oleh aplikasi.
3.  Pastikan konfigurasi akses spreadsheet dan Telegram Bot sudah
    sesuai.
4.  Deploy Apps Script sebagai Web App sesuai kebutuhan aplikasi.
5.  Pastikan URL deployment yang digunakan frontend sesuai dengan
    konfigurasi API proyek.

> Catatan: nama sheet, struktur kolom, URL deployment, token Telegram,
> dan variabel konfigurasi harus mengikuti source code serta pengaturan
> proyek yang sebenarnya. Jangan memasukkan token atau kredensial
> rahasia ke repository publik.

## Catatan Implementasi

-   Google Sheets merupakan penyimpanan data utama KOSTARA.
-   Jika Google Sheets atau Apps Script tidak dapat diakses, fitur yang
    membutuhkan pembacaan atau penulisan data dapat terganggu.
-   Jika Telegram mengalami gangguan, pengiriman notifikasi dapat
    terhambat meskipun pengelolaan data melalui website masih dapat
    berjalan selama Google Sheets dan Apps Script tersedia.
-   Backup saat ini dilakukan secara manual, bukan terjadwal otomatis.
-   Status pembayaran yang diubah manual perlu diverifikasi berdasarkan
    pembayaran yang benar-benar diterima.

## Pengembangan Selanjutnya

Beberapa pengembangan yang dapat dipertimbangkan:

-   Menambahkan backup otomatis terjadwal.
-   Menyediakan prosedur pemulihan data yang lebih terarah.
-   Menambahkan audit log untuk mencatat perubahan status pembayaran.
-   Memperkuat verifikasi bukti dan penerimaan pembayaran.
-   Menambahkan mekanisme antrean atau percobaan ulang notifikasi ketika
    Telegram mengalami gangguan.

