# AGENTS.md — Aturan Kerja AI Agent (`weather-app` / WARTA)

## Tentang proyek

**WARTA** (*Warta Risiko Cuaca Ekstrem Surabaya*) adalah web pemetaan risiko cuaca ekstrem per kelurahan (153 kelurahan, 31 kecamatan) di Surabaya, dengan peringatan H-1 lewat aplikasi pesan.

Struktur repositori:
- `etl/` — pengambilan data (sudah berjalan)
- `modeling/` — eksperimen lokal
- `backend/` — belum dibuat
- `frontend/` — React (masih mode mock)
- `.github/workflows/` — cron ETL

## Aturan umum (berlaku di semua folder)

1. Kerjakan **hanya** di folder yang disebut di tugas. Jangan mengubah folder lain.
2. Jangan membuat file test apa pun (unit, integration, e2e, snapshot).
3. Hanya buat file yang benar-benar dipakai. Jangan overengineering: tanpa abstraksi, helper, atau konfigurasi yang belum dibutuhkan.
4. Komentar kode: singkat, satu baris, di atas blok, menjelaskan fitur apa itu (contoh: `// Tombol pilih tanggal prediksi`). **Dilarang** komentar dekoratif (`// -----`, `# =====`, `/* ***** */`) dan komentar panjang.
5. Kerjakan bertahap. Jika tugas dibagi menjadi beberapa bagian, berhenti dan lapor di akhir setiap bagian.
6. Jika instruksi bertentangan dengan aturan ini atau dengan fakta domain di bawah, berhenti dan tanyakan. Jangan menebak.

## Penggunaan skills dan plugin

- **Dilarang menggunakan `taste-skill`**: skill ini sudah di-uninstall dan tidak boleh dipanggil, direferensikan, atau dijalankan oleh agent mana pun.
- **Skill `impeccable` hanya saat diminta**: jangan mengaktifkan atau membaca skill `impeccable` secara otomatis/proaktif. Gunakan hanya jika pengguna memintanya secara eksplisit.
- **Skill/plugin lainnya**: jangan memakai skill atau plugin apa pun kecuali tugas menyebutnya secara eksplisit.

## Alur branch, Git, dan file yang diabaikan

### Alur branch
- `dev`: branch kerja utama untuk eksplorasi, pengembangan fitur, dan integrasi antar layanan.
- `main`: branch stabil untuk demo, arsip aplikasi utama, dan tempat jadwal GitHub Actions ETL berjalan.

### Aturan Git
- Branch kerja adalah `dev`. Jangan pindah branch dan jangan merge ke `main`.
- **Dilarang** menjalankan `git commit`, `git push`, atau perintah git yang mengubah riwayat. Di akhir tugas, tuliskan perintah git yang perlu pengguna jalankan sendiri.
- Nama branch dan pesan commit memakai kata **"progres"**, bukan **"fase"**.

### File dan folder yang tidak boleh di-commit
- Daftar terlarang: `frontend/docs/`, `frontend/PRODUCT.md`, `.impeccable/`, `.claude/`, `.agents/`, `.taste-skill/`, `modeling/data/`, `modeling/notebooks/`, `modeling/output/`, serta file `.env*` (kecuali `.env.example`).
- Semua aturan ignore ada di `.gitignore` root (satu-satunya `.gitignore`).
- `frontend/docs/` boleh **dibaca** sebagai acuan (spesifikasi, gambar inspirasi), tetapi **tidak boleh diubah**.

## Fakta domain (jangan diubah tanpa instruksi)

- **Prediksi dan waktu**: horizon H+1 (24 jam esok hari, 00.00–23.59 WIB), dibuat pukul 12.00 WIB; peringatan dikirim mulai 12.00 WIB. Semua waktu memakai WIB.
- **Parameter**: yang diprediksi dan dipetakan **hanya 4**: Curah hujan, Suhu, Kecepatan angin, Jarak pandang. Kelembapan, tutupan awan, PM2.5, dan DPD hanya fitur input model.
- **Model**: yang dibandingkan adalah ARIMAX dan LSTM.
- **Peta**: satu parameter pewarna sekaligus; **dilarang** skor gabungan atau pewarnaan berdasarkan jumlah kejadian.
- **Kelurahan**: kunci internal `kelurahan_id` (PK, int); kunci ke GeoJSON/API `kode_kel` (kode Kemendagri, text). Jangan menggabungkan data berdasarkan nama (ada nama kembar: Wonorejo). Titik: 148 centroid + 5 polylabel.
- **Teks UI**: jangan menyebut judul penelitian, skripsi, atau proyek akhir di UI.

### Kategori cuaca ekstrem (Tabel 2.1, acuan BMKG)

Satu sumber kebenaran: `frontend/src/lib/kategori.js`. Jangan menulis angka ambang di tempat lain.

| Parameter | Label | Ambang |
| --- | --- | --- |
| Curah hujan | Tidak Hujan (label tampilan) | < 1 mm/jam |
| Curah hujan | Hujan Ringan / Sedang / Lebat / Sangat Lebat | 1–<5 / 5–<10 / 10–<20 / 20–<50 mm/jam |
| Curah hujan | Hujan Ekstrem | ≥ 50 mm/jam |
| Kecepatan angin | Angin Kencang | ≥ 45 km/jam (±25 knot) |
| Suhu | Suhu Ekstrem | ≥ 3 °C di atas normal setempat |
| Jarak pandang | Jarak Pandang Mendatar Ekstrem | < 1000 m |

"Jam/kejadian berisiko" dan pemicu peringatan: hujan mulai **Hujan Lebat** (≥ 10 mm/jam), parameter lain sesuai ambangnya.

### Sumber data

| Sumber | Isi |
| --- | --- |
| NASA POWER | Parameter cuaca per jam (termasuk `CLOUD_AMT`) |
| Open-Meteo Historical Weather | Semua parameter Open-Meteo kecuali jarak pandang dan PM2.5 |
| Open-Meteo Historical Forecast | Jarak pandang (`visibility`) |
| Open-Meteo Air Quality | PM2.5 |
| BMKG | Data harian 3 stasiun (Juanda, Perak I, Maritim Tanjung Perak), validasi |

## Aturan khusus `frontend/`

- **Stack**: React 19 + Vite (JSX, tanpa TypeScript), React Router, TanStack Query, React-Leaflet, Recharts, Radix UI, Motion, Lucide, i18next. Jangan menambah library tanpa alasan yang ditulis di laporan; jangan memasang Tailwind atau UI kit jadi.
- **Struktur CSS**: semua CSS di `src/styles/` (`tokens`, `global`, `components/`, `pages/`). Tidak ada `.css` di `components/` atau `pages/`.
- **Penamaan file**: ringkas dan natural. Istilah teknis/UI standar pakai bahasa Inggris (mis. `Alert`, `Navbar`, `AdminHeader`, `LanguageSwitcher`, `MockHint`, `PageTitle`, `LoginForm`, `NotFound`, `theme.js`, `mapState.js`) — jangan menerjemahkan mentah ke bahasa Indonesia jika terdengar kaku (seperti `KepalaAdmin`, `NavbarAtas`, `PemilihBahasa`, `gaya.js`, `statusPeta.js`). Seragamkan bahasa dalam satu folder (`components/ui/`, `components/layout/`, `components/map/`, `pages/`). Istilah domain lokal yang sudah singkat dan natural boleh tetap Indonesia (mis. `lib/kategori.js`, `pages/admin/Ringkasan.jsx`, `mocks/kelurahan.js`).
- **Gaya visual**: bento grid + soft elevation (bayangan gelap lembut bernuansa navy), **tanpa** gradasi, tanpa bayangan putih/neumorphism, tanpa mode gelap, tanpa emoji sebagai ikon.
- **Palet & tipografi**: palet brand `#1B365D`, `#005A9C`, `#60C1E5`, `#A0E0EF`, putih. Font: Montserrat (heading), Plus Jakarta Sans (teks). Warna kategori data terpisah dari warna brand.
- **Aksesibilitas**: kontras WCAG AA, focus ring jelas, target sentuh ≥ 44 px, `prefers-reduced-motion` dihormati, status selalu ikon + teks.
- **Responsif**: 375, 768, 1440 px wajib dicek.
- **Loading**: skeleton loading mengikuti bentuk konten asli; tanpa spinner global.
- **Bahasa**: publik dan halaman akun ID (default) + EN lewat i18n; panel admin hanya ID. Teks natural, ringkas, kalimat aktif, tidak ambigu.
- **Data mock**: selama backend belum ada, pakai mock (`VITE_USE_MOCK`). Angka contoh harus realistis, konsisten antarhalaman, dan sesuai konteks Surabaya. **Dilarang** placeholder seperti `[ ]` atau `[n]`. Tampilkan badge "Data contoh" selama mode mock.
- **Kriteria selesai**: `npm run lint` dan `npm run build` lolos tanpa error.

## Aturan khusus `etl/`

- Nama kolom wajib menyertakan satuan, mis. `T2M (°C)`. Satuan antarsumber tidak diseragamkan.
- Nilai kosong boleh disimpan sebagai `NULL` dan wajib ditimpa saat data tersedia (upsert).
- Jangan mengubah jadwal di `.github/workflows/` tanpa instruksi eksplisit.

## Format laporan akhir setiap tugas

1. Ringkasan perubahan (per halaman/modul).
2. Daftar file yang dibuat/diubah/dihapus.
3. Keputusan yang diambil di luar instruksi, beserta alasannya.
4. Hal yang belum bisa dicek (mis. gestur sentuh sungguhan).
5. Perintah git yang perlu pengguna jalankan (tanpa file/folder yang dilarang di-commit).
