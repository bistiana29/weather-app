import { Activity, Archive, CircleCheck, CircleMinus, CircleX, Clock, FlaskConical, TriangleAlert } from 'lucide-react'

// Label tampilan untuk kode yang tersimpan di database
export const LABEL_SUMBER = {
  nasa: 'NASA POWER',
  om_cuaca: 'Open-Meteo Historical Weather',
  om_prakiraan: 'Open-Meteo Historical Forecast',
  om_udara: 'Open-Meteo Air Quality',
  bmkg: 'BMKG',
}

export const LABEL_SUMBER_PENDEK = {
  nasa: 'NASA POWER',
  om_cuaca: 'OM Cuaca',
  om_prakiraan: 'OM Prakiraan',
  om_udara: 'OM Udara',
  bmkg: 'BMKG',
}

// Sumber yang diambil otomatis per jam, urut seperti kartu di halaman Data
export const SUMBER_PER_JAM = ['nasa', 'om_cuaca', 'om_prakiraan', 'om_udara']

// Nama tahap siklus harian dan halaman tujuannya
export const TAHAP_SIKLUS = {
  sumber: { nama: 'Sumber data', ke: '/admin/data' },
  pengambilan: { nama: 'Pengambilan data', ke: '/admin/data' },
  penyimpanan: { nama: 'Penyimpanan', ke: '/admin/data' },
  pra_proses: { nama: 'Pra-proses', ke: '/admin/data' },
  prediksi: { nama: 'Prediksi H+1', ke: '/admin/model' },
  klasifikasi: { nama: 'Klasifikasi ambang BMKG', ke: '/admin/logs' },
  situs: { nama: 'Situs web', ke: '/admin/distribution' },
  pesan: { nama: 'Aplikasi pesan', ke: '/admin/distribution' },
}

// Penjelasan singkat istilah teknis yang tetap dipakai
export const ISTILAH = {
  run: 'Satu kali eksekusi job terjadwal, mis. pengambilan data pukul 11.07.',
  Parquet: 'Format berkas kolom terkompresi untuk menyimpan data lama per bulan.',
  Postgres: 'Basis data utama; menyimpan data 130 hari terakhir.',
  RMSE: 'Root mean square error: rata-rata besar selisih prediksi dan data aktual. Makin kecil makin baik.',
  'R²': 'Seberapa besar variasi data aktual yang dijelaskan model (0–1). Makin besar makin baik.',
  MAE: 'Mean absolute error: rata-rata selisih mutlak prediksi dan data aktual.',
  DPD: 'Dew point depression: selisih suhu dan titik embun. Makin kecil, udara makin lembap.',
  centroid: 'Titik tengah geometris batas kelurahan.',
  polylabel: 'Titik terjauh dari tepi batas; dipakai bila titik tengah jatuh di luar wilayah kelurahan.',
  'baseline persistence': 'Prediksi pembanding yang menganggap besok sama dengan hari ini.',
}

// Label, nada warna, dan ikon untuk setiap status di halaman admin
const STATUS = {
  berhasil: ['Berhasil', 'berhasil', CircleCheck],
  peringatan: ['Perlu dicek', 'peringatan', TriangleAlert],
  gagal: ['Gagal', 'gagal', CircleX],
  menunggu: ['Menunggu', 'menunggu', Clock],
  berjalan: ['Berjalan', 'berjalan', Activity],
  terkirim: ['Terkirim', 'berhasil', CircleCheck],
  terhubung: ['Terhubung', 'berhasil', CircleCheck],
  terputus: ['Terputus', 'gagal', CircleX],
  production: ['Aktif', 'berhasil', CircleCheck],
  staging: ['Kandidat', 'menunggu', FlaskConical],
  archived: ['Arsip', 'netral', Archive],
}

export function infoStatus(status) {
  return STATUS[status] ?? [status, 'netral', CircleMinus]
}
