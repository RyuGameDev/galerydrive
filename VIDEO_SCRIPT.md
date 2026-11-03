# 🎬 Panduan Script Rekaman Video Penjelasan Security (ETS PemFrame)
> **Estimasi Durasi:** 5 - 8 Menit  
> **Aplikasi:** SI-ADU KAMPUS (Laravel 11.57 + SQLite)  
> **Topik Wajib ETS:** Komponen Framework yang Bertanggung Jawab untuk Keamanan Web & Mobile Responsiveness  

---

### ⏱️ Menit 00:00 - 01:15 | Pembukaan & Latar Belakang Studi Kasus
**Tindakan di Layar:**
Buka browser ke alamat portal pengaduan `https://siadu.ryudev.cloud` (atau `http://213.163.199.30`). Tunjukkan tampilan awal responsif (bisa aktifkan mode responsive via Inspect Element `Ctrl+Shift+M` untuk simulasi smartphone).

**Narasi / Bicara:**
> *"Halo, selamat pagi/siang/malam kepada Bapak/Ibu Dosen pengampu mata kuliah Pemrograman Framework. Perkenalkan saya [NAMA LENGKAP], dengan NIM/NRP [NRP/NIM].*
>
> *Pada Evaluasi Tengah Semester ini, saya mempresentasikan projek **SI-ADU KAMPUS**, yaitu Sistem Informasi Pengaduan & Whistleblowing Kampus berbasis Framework **Laravel 11**.*
>
> *Aplikasi ini dirancang dengan prinsip **Mobile-First** dan **Security-First**, di mana mahasiswa dan seluruh civitas akademika dapat melaporkan dugaan pelanggaran kekerasan seksual (PPKS), pungli, fasilitas rusak, maupun aspirasi secara terverifikasi maupun 100% anonim dengan kode tracking token rahasia."*

---

### ⏱️ Menit 01:15 - 02:45 | Demo Fitur Aplikasi & Mode Anonim Whistleblower
**Tindakan di Layar:**
1. Klik menu **"Buat Pengaduan"** (`/complaints/create`).
2. Isi formulir:
   - Pilih Kategori (misal: *Kekerasan Seksual & Perundungan PPKS*).
   - Isi Judul Aduan & Lokasi Kejadian.
   - Aktifkan toggle switch **"Laporkan Secara Anonim (Identitas Dirahasiakan)"**.
   - Lampirkan foto bukti.
3. Klik tombol **"Kirim Laporan Pengaduan"**.
4. **Sorot di Layar:** Sistem menampilkan popup sukses beserta **Kode Tracking Rahasia** (contoh: `ADU-2026-X9K3M`).
5. Buka tab **"Cek Tiket"** (`/track`), masukkan kode tracking tersebut ➔ muncul detail perkembangan laporan secara real-time tanpa mengekspos data pribadi pelapor.

**Narasi / Bicara:**
> *"Di sini kita melihat fitur utama Whistleblowing. Ketika pelapor mencentang opsi Anonim, sistem di backend tidak mengaitkan akun atau User ID pelapor ke record database.*
>
> *Sebagai gantinya, framework menghasilkan Token Pelacak Kriptografis acak yang unik. Dengan token ini, pelapor tetap bisa memantau proses investigasi tanpa khawatir identitasnya bocor atau mendapat intimidasi."*

---

### ⏱️ Menit 02:45 - 06:15 | Penjelasan 7 Komponen Framework Laravel untuk Security (Inti Rubrik ETS)
**Tindakan di Layar:**
Buka VS Code / text editor, buka file kode yang bersangkutan satu per satu:

#### 1. CSRF Protection (Cross-Site Request Forgery)
- **Buka file:** `resources/views/complaints/create.blade.php` (tunjukkan `@csrf`)
> *"Komponen pertama adalah **CSRF Middleware**. Pada setiap formulir Blade, kita menyisipkan directive `@csrf`. Laravel secara otomatis memverifikasi token sesi terenkripsi ini via middleware `ValidateCsrfToken`. Jika ada request POST berbahaya dari website pihak ketiga tanpa token yang cocok, request otomatis ditolak dengan error HTTP 419 Page Expired."*

#### 2. Password Hashing & Anti-Session Fixation
- **Buka file:** `app/Http/Controllers/AuthController.php` (tunjukkan `Hash::make()` dan `$request->session()->regenerate()`)
> *"Komponen kedua adalah **Bcrypt Password Hashing dan Session Guard**. Password pengguna di-hash satu arah menggunakan algoritma Bcrypt dengan salt acak otomatis sehingga aman dari serangan Rainbow Table. Selain itu, saat login berhasil dipanggil fungsi `regenerate()` sesi untuk mencegah celah Session Fixation."*

#### 3. Authorization & RBAC Middleware (Role-Based Access Control)
- **Buka file:** `routes/web.php` dan `app/Http/Middleware/RoleMiddleware.php`
- **Tunjukkan baris:** `middleware(['auth', 'role:investigator'])`
> *"Komponen ketiga adalah **Role-Based Access Control Middleware**. Laravel memisahkan hak akses antara Mahasiswa, Satgas PPKS/Investigator, dan Super Admin. Mahasiswa biasa yang mencoba mengetik URL admin atau investigasi secara langsung akan langsung diblokir sebelum controller dieksekusi."*

#### 4. Anti-SQL Injection via Eloquent ORM & Parameter Binding
- **Buka file:** `app/Http/Controllers/ComplaintController.php` (method `index` atau `track`)
- **Tunjukkan:** `Complaint::where('tracking_code', $code)->first()`
> *"Komponen keempat adalah **Eloquent ORM**. Laravel di belakang layar menggunakan PDO Prepared Statements. Input pencarian dari pengguna di-bind sebagai literal value, bukan dievaluasi sebagai bagian sintaks SQL, sehingga aplikasi 100% aman dari ancaman SQL Injection seperti kutip satu `' OR 1=1 --`."*

#### 5. Anti-XSS (Cross-Site Scripting) via Blade Auto-Escaping
- **Buka file:** `resources/views/complaints/show.blade.php`
- **Tunjukkan:** `{{ $complaint->description }}`
> *"Komponen kelima adalah **Blade Engine Auto-Escaping**. Sintaks kurung kurawal ganda `{{ }}` secara otomatis membungkus teks dengan fungsi PHP `htmlspecialchars()`. Jika ada input teks mengandung tag `<script>` jahat, browser tidak akan mengeksekusinya melainkan hanya menampilkannya sebagai teks biasa."*

#### 6. Strict File Upload & MIME Verification (Anti-Webshell)
- **Buka file:** `app/Http/Controllers/ComplaintController.php` (method `store`)
- **Tunjukkan:** `'evidence' => 'nullable|file|mimes:jpg,jpeg,png,pdf|max:5120'`
> *"Komponen keenam adalah **MIME Type Validation**. Laravel memeriksa *magic bytes* fisik berkas di server, bukan sekadar melihat nama ekstensi. Ini mencegah penyerang mengunggah skrip PHP backdoor atau webshell berkedok file gambar."*

#### 7. Rate Limiter (Anti-Brute Force & Anti-Spam)
- **Buka file:** `app/Http/Controllers/AuthController.php`
- **Tunjukkan:** `RateLimiter::tooManyAttempts($throttleKey, 5)`
> *"Komponen ketujuh adalah **Rate Limiting**. Sistem membatasi percobaan login maksimal 5 kali per menit per IP address, dan membatasi frekuensi submit aduan untuk mencegah serangan Brute-Force serta spam laporan palsu."*

---

### ⏱️ Menit 06:15 - 07:00 | Kesimpulan & Penutup
**Tindakan di Layar:**
Kembali ke halaman web di browser, perlihatkan dashboard responsif dan status badge.

**Narasi / Bicara:**
> *"Kesimpulannya, Framework Laravel 11 menyediakan arsitektur keamanan yang sangat komprehensif dan berlapis: mulai dari layer HTTP Middleware, layer otorisasi, layer database Eloquent PDO, hingga layer presentasi Blade Template.*
>
> *Dengan arsitektur ini, platform **SI-ADU KAMPUS** mampu menjamin kerahasiaan pelapor, integritas data investigasi, dan ketersediaan layanan secara optimal.*
>
> *Demikian presentasi dari saya untuk Evaluasi Tengah Semester Pemrograman Framework ini. Terima kasih atas perhatian Bapak/Ibu Dosen, wassalamu'alaikum wr. wb. dan salam sehat selalu."*
