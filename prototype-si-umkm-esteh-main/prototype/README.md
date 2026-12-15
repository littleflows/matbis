# Prototipe SIA UMKM Es Teh

Prototipe web sederhana untuk mencatat transaksi usaha, melihat jurnal, dan meninjau laporan keuangan. Dibuat dengan HTML, CSS, dan JavaScript tanpa instalasi dependensi.

## Menjalankan aplikasi

1. Pastikan `index.html`, `styles.css`, dan `app.js` berada di folder yang sama.
2. Buka `index.html` menggunakan browser modern seperti Chrome, Edge, atau Firefox.
3. Dashboard akan tampil dengan data contoh bulan Juni 2026.

## Cara menggunakan

### Dashboard

Dashboard menampilkan saldo kas, pendapatan, beban, dan laba/rugi untuk bulan yang dipilih. Gunakan pemilih periode untuk melihat ringkasan bulan lain.

### Mencatat transaksi

1. Klik **Transaksi baru**.
2. Isi tanggal, keterangan, serta nomor bukti jika ada.
3. Isi keterangan transaksi.
4. Pilih akun pada setiap baris jurnal, lalu isi nilai pada kolom debit atau kredit.
5. Klik **Tambah baris** jika transaksi melibatkan lebih dari dua baris.
6. Pastikan total debit sama dengan total kredit. Jurnal yang belum seimbang tidak dapat disimpan.
7. Klik **Simpan jurnal**. Transaksi yang berhasil akan muncul di dashboard, jurnal umum, daftar akun, dan laporan.

### Jurnal umum

Buka menu **Transaksi** untuk melihat jurnal. Gunakan filter tanggal dan kolom pencarian untuk menemukan transaksi. Klik **Ekspor CSV** untuk mengunduh jurnal.

### Daftar akun

Buka **Daftar Akun** untuk melihat tipe akun, saldo normal, dan saldo berdasarkan jurnal. Tombol **Tambah akun** membuka dialog untuk menambahkan akun ke prototipe.

### Laporan

1. Buka menu **Laporan**.
2. Pilih tanggal awal dan akhir.
3. Pilih tab **Laba Rugi**, **Perubahan Modal**, atau **Posisi Keuangan**.
4. Klik **Ekspor** untuk mengunduh CSV laporan yang sedang dipilih.

Laporan laba rugi dan perubahan modal menggunakan rentang tanggal pilihan. Posisi keuangan menunjukkan saldo sampai tanggal akhir.

### Panduan untuk pemula

Buka menu **Panduan** untuk membaca langkah dasar pencatatan, memahami istilah akuntansi yang digunakan, melihat aturan pengaruh Debit/Kredit pada setiap jenis akun, dan meninjau contoh jurnal penjualan, pembelian bahan, serta setoran modal. Debit dan Kredit di sini adalah posisi pencatatan akuntansi, bukan cicilan, pinjaman, atau metode pembayaran.

### Pengaturan

Buka **Pengaturan** untuk mengubah nama usaha yang ditampilkan pada prototipe.

## Data contoh

Data awal berisi tiga jurnal berimbang:

| Transaksi | Debit | Kredit |
| --- | --- | --- |
| Setoran modal awal Rp1.000.000 | Kas Rp1.000.000 | Modal Pemilik Rp1.000.000 |
| Pembelian bahan baku Rp200.000 | Beban Bahan Rp200.000 | Kas Rp200.000 |
| Penjualan tunai Rp500.000 | Kas Rp500.000 | Pendapatan Penjualan Rp500.000 |

Hasil yang ditampilkan: saldo kas Rp1.300.000, laba bersih Rp300.000, dan posisi keuangan seimbang.

## Batasan prototipe

- Data disimpan sementara di memori halaman. Memuat ulang atau menutup halaman akan mengembalikan data contoh dan menghapus perubahan selama sesi.
- Aplikasi belum terhubung ke database atau server; belum ada login dan backup/restore.
- Ekspor CSV tersedia untuk demonstrasi, tetapi bukan pengganti backup data.
- Prototipe ini untuk demonstrasi alur dan antarmuka, bukan untuk pembukuan resmi.
