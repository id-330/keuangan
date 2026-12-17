# Keuangan — PWA Mandiri

Aplikasi catatan keuangan bulanan yang ringan dan mandiri, di luar Muse.
HTML/CSS/JavaScript murni, tanpa framework dan tanpa dependensi eksternal:
semua file (termasuk font Nunito dan ikon) ada di folder ini, jadi aplikasi
bisa jalan **offline** dan file sumbernya sepenuhnya milikmu.

Fitur:

- Pendapatan Utama per bulan, transaksi Pemasukan dan Pengeluaran
  (notes wajib), Sisa Pendapatan terhitung otomatis.
- List riwayat per bulan, pencarian, filter jenis, ubah dan hapus transaksi.
- Mode Light/Dark, pilihan tersimpan.
- Export spreadsheet `.xlsx` **hanya bulan yang sedang dibuka**
  (misalnya `keuangan-desember-2026.xlsx`), satu sheet per bulan.
- Cadangan JSON (semua bulan) dan pulihkan cadangan.
- Data tersimpan **lokal di perangkat** (localStorage browser), mulai kosong.

## Isi folder

```
index.html              halaman utama
styles.css              tampilan (palet hijau krem, Light/Dark)
app.js                  logika aplikasi
xlsx.js                 pembuat file .xlsx (tanpa library)
manifest.webmanifest    identitas PWA (nama "Keuangan", ikon)
sw.js                   service worker (cache offline)
icons/                  ikon 192, 512, dan apple-touch-icon 180
fonts/Nunito.woff2      font Nunito lokal
fonts/OFL.txt           lisensi font (SIL Open Font License 1.1)
README.md               berkas ini
```

## Cara deploy gratis ke hosting statis milik sendiri

Aplikasi ini hanya file statis, jadi bisa ditaruh di hosting statis apa pun
yang kamu miliki. Syarat PWA di iPhone: alamatnya harus **HTTPS**
(semua pilihan di bawah sudah HTTPS). Pilih salah satu:

### Pilihan 1: Netlify Drop (paling cepat, tanpa git)

1. Buat akun gratis di <https://www.netlify.com>.
2. Buka <https://app.netlify.com/drop>.
3. Seret folder ini (atau file `keuangan-pwa.zip`) ke halaman itu.
4. Netlify memberi alamat seperti `https://nama-acak.netlify.app`.
   Nama situs bisa diganti di Site settings → Change site name.

### Pilihan 2: Cloudflare Pages

1. Buat akun gratis di <https://dash.cloudflare.com>.
2. Menu **Workers & Pages → Create → Pages → Upload assets**.
3. Beri nama proyek, lalu unggah isi folder ini
   (pastikan `index.html` ada di root unggahan).
4. Alamatnya menjadi `https://nama-proyek.pages.dev`.

### Pilihan 3: GitHub Pages

1. Buat akun di <https://github.com>, buat repository baru
   (misalnya `keuangan-pwa`).
2. Unggah semua isi folder ini ke repository tersebut
   (`index.html` harus di root repository).
3. Di repository: **Settings → Pages → Build and deployment**,
   Source: **Deploy from a branch**, Branch: `main`, folder `/ (root)`, Save.
4. Alamatnya menjadi `https://username.github.io/keuangan-pwa/`.

Catatan: alamat hasil deploy itulah yang dibuka di iPhone. Selama file-file
ini kamu simpan, aplikasi bisa dipindah ke hosting mana pun kapan saja —
tidak terikat satu layanan.

## Cara pasang di iPhone

1. Buka alamat hasil deploy di **Safari** di iPhone
   (harus Safari, bukan browser lain, agar bisa dipasang).
2. Ketuk tombol **Share** (kotak dengan panah ke atas).
3. Pilih **Add to Home Screen**, lalu **Add**.
4. Ikon **Keuangan** muncul di Home Screen. Ketuk untuk membuka;
   aplikasi tampil layar penuh seperti aplikasi biasa dan bisa offline
   setelah pertama kali dibuka.

## Cara backup dan restore

Data hanya ada di iPhone itu (lihat peringatan di bawah), jadi cadangan
penting:

- **Cadangan JSON** (tombol di bawah Export): membuat satu file
  `keuangan-cadangan.json` berisi **semua bulan**. Simpan file ini di
  tempat aman, misalnya iCloud Drive atau kirim ke email sendiri.
  Lakukan berkala, misalnya tiap akhir bulan.
- **Pulihkan cadangan**: pilih file JSON cadangan tadi. Aplikasi meminta
  konfirmasi karena data yang ada sekarang akan **ditimpa** isi cadangan.
  Pakai ini saat ganti iPhone atau setelah data browser terhapus:
  pasang lagi PWA-nya dari alamat deploy, buka, lalu pulihkan.
- **Export spreadsheet (.xlsx)**: laporan satu bulan yang sedang dibuka,
  untuk dibuka di Excel/Google Sheets. Ini laporan, bukan cadangan penuh.

## Peringatan data lokal

- Data tersimpan di penyimpanan browser (localStorage) **di perangkat itu
  saja**. Tidak ada server, tidak ada akun, tidak sinkron ke perangkat lain.
- Data bisa hilang bila: kamu menghapus ikon PWA dari Home Screen,
  membersihkan data situs Safari, atau mengganti iPhone tanpa cadangan.
  Karena itu buat **Cadangan JSON** secara berkala.
- Siapa pun yang bisa membuka iPhone-mu yang tidak terkunci bisa melihat
  catatan ini; aplikasi tidak memakai kata sandi sendiri.

## Mengembangkan / memperbarui

Tidak ada proses build. Ubah file, unggah ulang ke hosting.
Bila mengubah file aplikasi, naikkan angka versi cache di `sw.js`
(misalnya `keuangan-pwa-v1` menjadi `keuangan-pwa-v2`) agar perangkat
mengambil versi baru.

Untuk mencoba di komputer: jalankan server statis sederhana di folder ini,
misalnya `python3 -m http.server 8000`, lalu buka
<http://localhost:8000>. Membuka `index.html` langsung sebagai file juga
bisa untuk melihat tampilan, tetapi service worker/offline hanya jalan
lewat http(s).
