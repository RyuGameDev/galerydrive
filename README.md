# DriveVault — 5TB Personal Cinema & Video Gallery 🎬

Galeri video personal modern dan ultra-cepat yang terhubung langsung ke penyimpanan Google Drive 5TB kamu. Dibangun dengan estetika *dark obsidian cinema*, performa tinggi, dan navigasi yang sepenuhnya responsif & ramah perangkat seluler (mobile-first).

---

## ✨ Fitur Utama

- 📱 **Mobile-First & Video-Focused**:
  - Tampilan di layar HP memprioritaskan video secara penuh (16:9 full-width).
  - Teks deskripsi panjang diminimalkan agar tidak memakan ruang layar.
  - Kapsul status kuota 5TB ramping (`36px`) di bagian atas tanpa menghalangi video.
  - Filter kategori horizontal swipe yang mulus.
  - Pencarian fleksibel dengan mobile search drawer expandable.
- 🎬 **Hold / Tap Snippet Preview**:
  - Tahan (hold) thumbnail video di layar HP untuk memutar cuplikan *highlight* video secara langsung.
  - Memblokir menu klik-kanan / context-menu bawaan browser ponsel (*copy image, open in new tab, dll.*) sehingga pengalaman murni fokus pada cuplikan video.
  - Lepas jari untuk berhenti memutar cuplikan tanpa membuka pemutar penuh secara tidak sengaja.
  - Sentuhan cepat (*quick tap*) langsung membuka Theater Mode.
- ⚡ **Theater Mode Player & Switcher Kualitas**:
  - **Kualitas Asli Tertinggi (Max / Full Bitrate)**: Memutar langsung resolusi asli 4K UHD / 1080p tanpa kompresi otomatis 360p dari Google Drive.
  - **Google Drive Player**: Pemutar resmi Google Drive untuk streaming adaptif tanpa batas ukuran file.
  - Drawer informasi video geser ke atas (*slide-up bottom sheet*) di perangkat seluler yang dapat dibuka kapan saja melalui tombol `[Info]`.
- ☁️ **Integrasi Google Drive 5TB Sederhana**:
  - Cukup masukkan **Folder ID** (folder publik / "Anyone with the link can view") dan **Google Drive API Key**.
  - Mengambil metadata lengkap: nama file, resolusi (4K/FHD/HD), durasi video, ukuran file, tanggal upload, dan thumbnail asli.
- 🎨 **Luxury Dark Cinema Aesthetic**:
  - Nuansa gelap obsidian (`#08090e`), aksen neon violet/cyan/emerald, glassmorphism, dan tipografi modern (*Outfit* & *JetBrains Mono*).
- 💾 **Mode Demo Siap Pakai**:
  - Disertai contoh video resolusi tinggi siap putar sebelum pengguna menghubungkan Google Drive pribadi mereka.

---

## 🚀 Cara Menjalankan Secara Lokal

1. Clone repositori:
   ```bash
   git clone https://github.com/RyuGameDev/galerydrive.git
   cd galerydrive
   ```

2. Install dependensi:
   ```bash
   npm install
   ```

3. Jalankan server pengembangan (dev server):
   ```bash
   npm run dev
   ```
   Buka `http://localhost:5173/` di browser kamu.

4. Build untuk produksi:
   ```bash
   npm run build
   ```

---

## ⚙️ Cara Menghubungkan Google Drive 5TB

1. Buka folder video di Google Drive kamu.
2. Klik kanan folder &rarr; **Bagikan (Share)** &rarr; ubah Akses Umum menjadi **Siapa saja yang memiliki link (Anyone with the link can view)**.
3. Salin **Folder ID** dari URL browser kamu:
   `https://drive.google.com/drive/folders/KODE_FOLDER_ID_DISINI`
4. Dapatkan **Google Drive API Key** gratis dari [Google Cloud Console](https://console.cloud.google.com/) dengan mengaktifkan *Google Drive API*.
5. Buka tombol **Pengaturan Drive** di aplikasi DriveVault, masukkan Folder ID & API Key, lalu klik **Simpan & Terapkan**.

---

## 🛠️ Teknologi

- **Frontend Core**: Vanilla JavaScript (ES Modules)
- **Styling**: Vanilla CSS (Tailored Design System, Mobile-First, Glassmorphic UI)
- **Bundler**: Vite
- **Icons**: Lucide Icons
- **Storage & State**: Browser LocalStorage & Google Drive REST API v3
