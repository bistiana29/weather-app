import { KELURAHAN } from './kelurahan'

// Data contoh panel admin untuk siklus harian Rabu, 2 Des 2026. Satu sumber angka untuk semua halaman admin.
// Semua waktu dalam WIB (+07:00).

const TANGGAL_RUN = '2026-12-02'
const TANGGAL_PRAKIRAAN = '2026-12-03'
const JUMLAH_KELURAHAN = KELURAHAN.length
const JAM_HARI_INI = 13
const wib = (tanggal, jam) => `${tanggal}T${jam}:00+07:00`
const hariIni = (jam) => wib(TANGGAL_RUN, jam)

// Jam (0–23) run per jam yang berhasil dan gagal dalam 24 jam terakhir (13.00 kemarin s.d. 12.00 hari ini)
const URUTAN_JAM = Array.from({ length: 24 }, (_, i) => (13 + i) % 24)
function batangPerJam({ berhasil, gagal = [], baris }) {
  return URUTAN_JAM.map((jam) => ({
    jam: `${String(jam).padStart(2, '0')}.07`,
    baris: berhasil.includes(jam) ? (typeof baris === 'function' ? baris(jam) : baris) : 0,
    gagal: gagal.includes(jam),
  }))
}

const SEMUA_JAM = URUTAN_JAM
// Open-Meteo diambil bila ≥ 2,5 jam sejak run berhasil terakhir, sehingga tiap run membawa 3 jam data
const TIAP_3_JAM = (mulai) => URUTAN_JAM.filter((j) => (j - mulai + 24) % 3 === 0)

// Status pengambilan tiap sumber, dengan batang baris per jam (atau per hari untuk BMKG)
export const STATUS_SUMBER = [
  {
    sumber: 'nasa',
    status: 'berhasil',
    run_berhasil_terakhir: hariIni('12:07'),
    data_terbaru: hariIni('12:00'),
    gagal_24_jam: 0,
    satuan_batang: 'baris per jam',
    batang: batangPerJam({ berhasil: SEMUA_JAM, baris: JUMLAH_KELURAHAN }),
  },
  {
    sumber: 'om_cuaca',
    status: 'berhasil',
    run_berhasil_terakhir: hariIni('10:07'),
    data_terbaru: hariIni('10:00'),
    gagal_24_jam: 0,
    satuan_batang: 'baris per jam',
    batang: batangPerJam({ berhasil: TIAP_3_JAM(10), baris: JUMLAH_KELURAHAN * 3 }),
  },
  {
    sumber: 'om_prakiraan',
    status: 'peringatan',
    run_berhasil_terakhir: hariIni('12:07'),
    data_terbaru: hariIni('12:00'),
    gagal_24_jam: 2,
    pesan: 'HTTP 429 (kuota terlampaui) pada run 10.07 dan 11.07',
    satuan_batang: 'baris per jam',
    batang: batangPerJam({ berhasil: [...TIAP_3_JAM(7).filter((j) => j !== 10), 12], gagal: [10, 11], baris: (j) => (j === 12 ? JUMLAH_KELURAHAN * 5 : JUMLAH_KELURAHAN * 3) }),
  },
  {
    sumber: 'om_udara',
    status: 'berhasil',
    run_berhasil_terakhir: hariIni('11:07'),
    data_terbaru: hariIni('11:00'),
    gagal_24_jam: 0,
    satuan_batang: 'baris per jam',
    batang: batangPerJam({ berhasil: TIAP_3_JAM(11), baris: JUMLAH_KELURAHAN * 3 }),
  },
  {
    sumber: 'bmkg',
    status: 'berhasil',
    run_berhasil_terakhir: wib('2026-12-01', '09:15'),
    data_terbaru: wib('2026-11-30', '00:00'),
    gagal_24_jam: 0,
    satuan_batang: 'baris per hari',
    batang: Array.from({ length: 14 }, (_, i) => {
      const t = new Date(Date.UTC(2026, 10, 19 + i)).toISOString().slice(0, 10)
      return { jam: `${Number(t.slice(8))}/${Number(t.slice(5, 7))}`, baris: t <= '2026-11-30' ? 3 : 0, gagal: false }
    }),
  },
]

// Kelengkapan per kolom per hari (28 hari); jam hilang per kolom dan tanggal, hari ini baru 13 jam (00.00–12.00)
const TANGGAL_28 = Array.from({ length: 28 }, (_, i) => new Date(Date.UTC(2026, 10, 5 + i)).toISOString().slice(0, 10))
const KOLOM_HEATMAP = [
  ['nasa', 'T2M'],
  ['nasa', 'T2MDEW'],
  ['nasa', 'RH2M'],
  ['nasa', 'WS2M'],
  ['nasa', 'PRECTOTCORR'],
  ['nasa', 'CLOUD_AMT'],
  ['nasa', 'DPD'],
  ['om_cuaca', 'temperature_2m'],
  ['om_cuaca', 'dew_point_2m'],
  ['om_cuaca', 'relative_humidity_2m'],
  ['om_cuaca', 'wind_speed_10m'],
  ['om_cuaca', 'precipitation'],
  ['om_cuaca', 'cloud_cover'],
  ['om_cuaca', 'DPD'],
  ['om_prakiraan', 'visibility'],
  ['om_udara', 'pm2_5'],
]
// Satuan dan pemakaian tiap kolom per jam
const INFO_KOLOM = {
  T2M: ['°C', 'Suhu'],
  T2MDEW: ['°C', 'DPD (titik embun)'],
  RH2M: ['%', 'Kelembapan'],
  WS2M: ['m/s', 'Kecepatan angin'],
  PRECTOTCORR: ['mm/jam', 'Curah hujan'],
  CLOUD_AMT: ['%', 'Tutupan awan'],
  temperature_2m: ['°C', 'Suhu'],
  dew_point_2m: ['°C', 'DPD (titik embun)'],
  relative_humidity_2m: ['%', 'Kelembapan'],
  wind_speed_10m: ['km/jam', 'Kecepatan angin'],
  precipitation: ['mm', 'Curah hujan'],
  cloud_cover: ['%', 'Tutupan awan'],
  visibility: ['m', 'Jarak pandang'],
  pm2_5: ['µg/m³', 'PM2.5'],
  DPD: ['°C', 'Fitur model (selisih suhu dan titik embun)'],
}

const JAM_HILANG = {
  'visibility|2026-11-08': 3,
  'pm2_5|2026-11-12': 6,
  'cloud_cover|2026-11-15': 2,
  'pm2_5|2026-11-20': 24,
  'visibility|2026-11-22': 6,
  'precipitation|2026-11-26': 1,
  'pm2_5|2026-11-27': 4,
  'visibility|2026-11-28': 1,
  'visibility|2026-11-29': 1,
  'cloud_cover|2026-11-30': 2,
  'pm2_5|2026-12-01': 3,
  'T2MDEW|2026-12-02': 2,
  'CLOUD_AMT|2026-12-02': 2,
  'nasa.DPD|2026-12-02': 2,
}

export const KELENGKAPAN_HARIAN = KOLOM_HEATMAP.flatMap(([sumber, kolom]) =>
  TANGGAL_28.map((tanggal) => {
    const jam = tanggal === TANGGAL_RUN ? JAM_HARI_INI : 24
    const hilang = JAM_HILANG[`${sumber}.${kolom}|${tanggal}`] ?? JAM_HILANG[`${kolom}|${tanggal}`] ?? 0
    return { sumber, kolom, satuan: INFO_KOLOM[kolom][0], tanggal, jumlah_baris: jam * JUMLAH_KELURAHAN, jumlah_terisi: (jam - hilang) * JUMLAH_KELURAHAN }
  }),
)

// Rata-rata persen terisi tiap kolom per jam selama n hari terakhir
function persenKolomHari(hari, sumber, kolom) {
  const batas = hari < TANGGAL_28.length ? TANGGAL_28.at(-(hari + 1)) : ''
  const sel = KELENGKAPAN_HARIAN.filter((b) => (!batas || b.tanggal > batas) && (!kolom || (b.sumber === sumber && b.kolom === kolom)))
  return (sel.reduce((n, b) => n + b.jumlah_terisi / b.jumlah_baris, 0) / sel.length) * 100
}
export const KELENGKAPAN_7_HARI = Math.round(persenKolomHari(7) * 10) / 10
export const JUMLAH_KOLOM_PER_JAM = KOLOM_HEATMAP.length

// Pemeriksaan kualitas data terbaru
export const KUALITAS_DATA = [
  {
    kode: 'rentang',
    judul: 'Nilai di luar rentang wajar',
    nilai: '3',
    status: 'peringatan',
    ringkas: '3 nilai ditandai dalam 7 hari',
    tindakan: 'Diganti data kosong sebelum pra-proses',
    rincian: [
      { kolom: 'wind_speed_10m', nilai: '168 km/jam', kelurahan: 'Sememi', waktu: wib('2026-12-01', '14:00') },
      { kolom: 'precipitation', nilai: '212 mm/jam', kelurahan: 'Peneleh', waktu: wib('2026-11-30', '16:00') },
      { kolom: 'temperature_2m', nilai: '47,8 °C', kelurahan: 'Margorejo', waktu: wib('2026-11-29', '13:00') },
    ],
  },
  {
    kode: 'nasa_999',
    judul: 'Nilai −999 NASA POWER (jam terakhir)',
    nilai: '2 kolom × 2 jam, akan diisi ulang',
    status: 'menunggu',
    ringkas: '2 kolom × 2 jam (11.00–12.00) di 153 kelurahan',
    tindakan: 'Diisi ulang otomatis saat penyegaran ulang 03.33 WIB',
    rincian: [
      { kolom: 'T2MDEW', nilai: '−999', kelurahan: '153 kelurahan', waktu: hariIni('11:00') },
      { kolom: 'CLOUD_AMT', nilai: '−999', kelurahan: '153 kelurahan', waktu: hariIni('11:00') },
    ],
  },
  {
    kode: 'basi',
    judul: 'Data tidak diperbarui > 6 jam',
    nilai: '0',
    status: 'berhasil',
    ringkas: 'Semua sumber otomatis diperbarui dalam 3 jam terakhir',
    tindakan: 'BMKG diunggah manual dan tidak dihitung',
    rincian: [],
  },
]

// Inventaris kolom: semua kolom per jam dari heatmap ditambah kolom harian BMKG
// Kolom bernilai −999 di jam terakhir (dan DPD NASA yang dihitung darinya) menunggu penyegaran ulang
const MENUNGGU_ISI_ULANG = ['nasa.T2MDEW', 'nasa.CLOUD_AMT', 'nasa.DPD']
const JAM_TOTAL = 1796 * 24 + JAM_HARI_INI
const KOSONG_TOTAL = { visibility: 0.31, pm2_5: 0.87, CLOUD_AMT: 0.05, T2MDEW: 0.03 }

export const INVENTARIS_KOLOM = [
  ...KOLOM_HEATMAP.map(([sumber, kolom]) => {
    const kosong28 = Math.round((100 - persenKolomHari(28, sumber, kolom)) * 100) / 100
    const kosongTotal = KOSONG_TOTAL[kolom] ?? 0.02
    const baris = JAM_TOTAL * JUMLAH_KELURAHAN
    return {
      sumber,
      kolom,
      satuan: INFO_KOLOM[kolom][0],
      dipakai_untuk: INFO_KOLOM[kolom][1],
      granularitas: 'per_jam',
      status: MENUNGGU_ISI_ULANG.includes(`${sumber}.${kolom}`) ? 'menunggu' : kosong28 >= 2 ? 'peringatan' : 'berhasil',
      data_mulai: '2022-01-01T00:00:00+07:00',
      data_terakhir: hariIni('12:00'),
      jumlah_baris: baris,
      jumlah_terisi: Math.round(baris * (1 - kosongTotal / 100)),
      persen_kosong_total: kosongTotal,
      persen_kosong_28_hari: kosong28,
      penyimpanan: kolom === 'DPD' ? 'Dihitung saat pra-proses dari suhu dan titik embun' : 'Postgres (≤ 130 hari) dan Parquet bulanan',
    }
  }),
  ...[
    ['RR', 'mm', 'Validasi curah hujan'],
    ['TAVG', '°C', 'Validasi suhu'],
    ['FF_AVG', 'm/s', 'Validasi kecepatan angin'],
    ['RH_AVG', '%', 'Validasi kelembapan'],
  ].map(([kolom, satuan, dipakai]) => ({
    sumber: 'bmkg',
    kolom,
    satuan,
    dipakai_untuk: dipakai,
    granularitas: 'harian',
    status: 'berhasil',
    data_mulai: '2024-06-14T00:00:00+07:00',
    data_terakhir: wib('2026-11-30', '00:00'),
    jumlah_baris: 2700,
    jumlah_terisi: kolom === 'RR' ? 2689 : 2700,
    persen_kosong_total: kolom === 'RR' ? 0.41 : 0,
    persen_kosong_28_hari: 0,
    penyimpanan: 'Postgres (tabel observasi BMKG)',
  })),
]

// Usulan tabel model_registry: ARIMAX dan LSTM per parameter
const model = (id, parameter, jenis_model, versi, tahap, sumber_data, dilatih_pada, [rmse, mae, r2], latih_akhir = '2025-12-31') => ({
  id,
  parameter,
  jenis_model,
  versi,
  tahap,
  sumber_data,
  rentang_latih_mulai: '2022-01-01',
  rentang_latih_akhir: latih_akhir,
  dilatih_pada,
  rmse,
  mae,
  r2,
  fitur: ['curah hujan', 'suhu', 'kecepatan angin', 'kelembapan', 'tutupan awan', 'PM2.5', 'DPD'],
  jendela_latih: jenis_model === 'LSTM' ? '72 jam' : '168 jam',
})

export const MODEL_REGISTRY = [
  model(21, 'hujan', 'LSTM', 'v4', 'staging', 'om_cuaca', wib('2026-11-28', '21:40'), [3.4, 2.3, 0.58], '2026-10-31'),
  model(18, 'hujan', 'ARIMAX', 'v3', 'production', 'om_cuaca', wib('2026-11-16', '20:15'), [3.2, 2.1, 0.62], '2026-10-31'),
  model(12, 'hujan', 'LSTM', 'v2', 'archived', 'om_cuaca', wib('2026-10-02', '19:05'), [3.9, 2.6, 0.49]),
  model(17, 'suhu', 'LSTM', 'v2', 'production', 'nasa', wib('2026-11-04', '18:30'), [1.1, 0.8, 0.81], '2026-09-30'),
  model(11, 'suhu', 'ARIMAX', 'v1', 'archived', 'nasa', wib('2026-10-03', '18:10'), [1.4, 1.0, 0.72]),
  model(19, 'angin', 'LSTM', 'v3', 'staging', 'om_cuaca', wib('2026-11-27', '22:00'), [4.6, 3.4, 0.43], '2026-10-31'),
  model(16, 'angin', 'ARIMAX', 'v2', 'production', 'om_cuaca', wib('2026-10-30', '22:00'), [4.3, 3.1, 0.47], '2026-09-30'),
  model(15, 'jarak-pandang', 'LSTM', 'v2', 'production', 'om_prakiraan', wib('2026-10-30', '23:10'), [1850, 1240, 0.44], '2026-09-30'),
  model(10, 'jarak-pandang', 'ARIMAX', 'v1', 'archived', 'om_prakiraan', wib('2026-10-04', '17:45'), [2120, 1490, 0.31]),
]

// Baseline persistence dan batas drift per parameter (RMSE)
const ACUAN_MODEL = {
  hujan: { baseline: 4.1, batas_drift: 3.8, rmse_7_hari: 3.3, satuan: 'mm/jam' },
  suhu: { baseline: 1.6, batas_drift: 1.4, rmse_7_hari: 1.1, satuan: '°C' },
  angin: { baseline: 5.6, batas_drift: 5.2, rmse_7_hari: 4.5, satuan: 'km/jam' },
  'jarak-pandang': { baseline: 2410, batas_drift: 2500, rmse_7_hari: 2680, satuan: 'm' },
}

// Usulan tabel evaluasi_model: RMSE harian 30 hari terakhir (2 Nov–1 Des) per parameter
function acak(benih) {
  const x = Math.sin(benih * 12.9898) * 43758.5453
  return x - Math.floor(x)
}
export function evaluasiModel(parameter) {
  const acuan = ACUAN_MODEL[parameter]
  const produksi = MODEL_REGISTRY.find((m) => m.parameter === parameter && m.tahap === 'production')
  const benih = parameter.length * 7
  return Array.from({ length: 30 }, (_, i) => {
    const tanggal = new Date(Date.UTC(2026, 10, 2 + i)).toISOString().slice(0, 10)
    const naik = parameter === 'jarak-pandang' ? Math.max(0, i - 20) * 0.022 : 0
    const rmse = produksi.rmse * (0.9 + acak(benih + i) * 0.2 + naik)
    return {
      tanggal,
      rmse_produksi: Math.round(rmse * 100) / 100,
      rmse_persistence: Math.round(acuan.baseline * (0.93 + acak(benih + i + 50) * 0.14) * 100) / 100,
      batas_drift: acuan.batas_drift,
    }
  })
}

export const DRIFT_PARAMETER = Object.fromEntries(Object.entries(ACUAN_MODEL).map(([p, a]) => [p, a.rmse_7_hari > a.batas_drift]))

// Usulan tabel sumber_prioritas: hasil validasi ke 3 stasiun BMKG
export const SUMBER_PRIORITAS = [
  { parameter: 'hujan', sumber: 'om_cuaca', kolom_sumber: 'precipitation', metrik: 'RMSE vs BMKG', nilai_metrik: 6.8, satuan: 'mm/hari', divalidasi_pada: wib('2026-12-01', '10:02') },
  { parameter: 'suhu', sumber: 'nasa', kolom_sumber: 'T2M', metrik: 'RMSE vs BMKG', nilai_metrik: 0.9, satuan: '°C', divalidasi_pada: wib('2026-12-01', '10:02') },
  { parameter: 'angin', sumber: 'om_cuaca', kolom_sumber: 'wind_speed_10m', metrik: 'RMSE vs BMKG', nilai_metrik: 1.7, satuan: 'm/s', divalidasi_pada: wib('2026-12-01', '10:02') },
  { parameter: 'jarak-pandang', sumber: 'om_prakiraan', kolom_sumber: 'visibility', metrik: 'Satu-satunya sumber', nilai_metrik: null, satuan: 'm', divalidasi_pada: null },
]

// Usulan tabel riwayat_model: catatan promosi dan rollback
export const RIWAYAT_MODEL = [
  { id: 6, parameter: 'hujan', aksi: 'promosi', dari_versi: 'v2', ke_versi: 'v3', alasan: 'RMSE validasi ARIMAX v3 3,2 mm/jam, lebih rendah dari LSTM v2 (3,9 mm/jam)', admin: 'admin@warta.id', dilakukan_at: wib('2026-11-18', '09:12') },
  { id: 5, parameter: 'suhu', aksi: 'promosi', dari_versi: 'v1', ke_versi: 'v2', alasan: 'LSTM v2 menurunkan RMSE suhu dari 1,4 ke 1,1 °C', admin: 'admin@warta.id', dilakukan_at: wib('2026-11-05', '10:40') },
]

// Siklus harian hari ini: urutan tahap dari sumber sampai distribusi
export const SIKLUS_HARIAN = {
  tanggal_run: TANGGAL_RUN,
  tanggal_prakiraan: TANGGAL_PRAKIRAAN,
  tahap: [
    { kode: 'sumber', status: 'peringatan', waktu: hariIni('12:07'), angka: '5', keterangan: 'sumber, 4 otomatis', segmen: [], batas: null },
    { kode: 'pengambilan', status: 'peringatan', waktu: hariIni('11:21'), angka: '2', keterangan: 'run gagal dalam 24 jam', segmen: [['10:07', '10:18'], ['11:07', '11:21']], batas: '11:30' },
    { kode: 'penyimpanan', status: 'berhasil', waktu: hariIni('11:23'), angka: '130', keterangan: 'hari di Postgres, sisanya Parquet', segmen: [['10:18', '10:20'], ['11:21', '11:23']], batas: '11:30' },
    { kode: 'pra_proses', status: 'berhasil', waktu: hariIni('11:44'), angka: '0,9%', keterangan: 'data kosong diisi', segmen: [['11:30', '11:44']], batas: '11:45' },
    { kode: 'prediksi', status: 'berhasil', waktu: hariIni('12:06'), angka: '4', keterangan: 'model aktif (2 ARIMAX, 2 LSTM)', segmen: [['12:00', '12:06']], batas: '12:10' },
    { kode: 'klasifikasi', status: 'berhasil', waktu: hariIni('12:07'), angka: '80', keterangan: 'kelurahan Hujan Lebat ke atas', segmen: [['12:06', '12:07']], batas: '12:10' },
    { kode: 'situs', status: 'berhasil', waktu: hariIni('12:08'), angka: '99,6%', keterangan: 'uptime API 30 hari', segmen: [['12:07', '12:08']], batas: '12:10' },
    { kode: 'pesan', status: 'peringatan', waktu: hariIni('12:19'), angka: '142/150', keterangan: 'pesan terkirim, 8 gagal', segmen: [['12:08', '12:19']], batas: '12:15' },
  ],
}

// Status distribusi: situs web (API publik) dan aplikasi pesan
export const DISTRIBUSI = {
  situs: {
    status: 'berhasil',
    uptime_30_hari: 99.6,
    latensi_p95_ms: 420,
    prediksi_terakhir: hariIni('12:08'),
    versi_geojson: '2026.12.02-1208',
    galat_24_jam: 3,
  },
  gateway: {
    status: 'terhubung',
    penyedia: 'WhatsApp Cloud API',
    nomor_pengirim: '+62 811-****-**21',
    diperiksa_at: hariIni('12:35'),
  },
}

// Pengguna peringatan aktif (150) dengan kelurahan pantauan dari daftar 153 kelurahan
const CONTOH_PANTAUAN = ['Tambak Sarioso', 'Ketintang', 'Peneleh', 'Margorejo', 'Sememi', 'Gubeng', 'Karah', 'Ngagel', 'Dukuh Sutorejo', 'Manyar Sabrangan']
const DESA = KELURAHAN.map((k) => k.desa)
function pantauan(i) {
  const jumlah = 1 + (i % 3)
  return Array.from({ length: jumlah }, (_, j) => (j === 0 ? CONTOH_PANTAUAN[i % CONTOH_PANTAUAN.length] : DESA[(i * 7 + j * 31) % DESA.length]))
}
const samarWa = (i) => `+62 8**-****-**${String((i * 37 + 11) % 100).padStart(2, '0')}`
const nomorPengguna = (i) => String(i + 1).padStart(3, '0')

export const PENGGUNA_ADMIN = Array.from({ length: 150 }, (_, i) => ({
  id: `u-${nomorPengguna(i)}`,
  nama: `Pengguna ${nomorPengguna(i)}`,
  email_samar: `p***${nomorPengguna(i)}@contoh.id`,
  no_wa_samar: samarWa(i),
  notif_wa: true,
  jumlah_pantauan: pantauan(i).length,
  kelurahan: pantauan(i),
  persetujuan_wa_at: new Date(Date.UTC(2026, 7, 1 + (i % 120), 1 + (i % 12), 14)).toISOString().replace('Z', '+00:00'),
  terverifikasi_at: new Date(Date.UTC(2026, 7, 1 + (i % 120), 1 + (i % 12), 16)).toISOString().replace('Z', '+00:00'),
}))

// Usulan tabel notifikasi_log untuk kiriman 12.00 WIB (prakiraan esok hari): 142 terkirim, 8 gagal
const GAGAL = {
  7: 'Nomor tidak terdaftar di WhatsApp',
  23: 'Gateway tidak merespons (batas waktu 30 dtk)',
  41: 'Nomor tidak terdaftar di WhatsApp',
  58: 'Gateway tidak merespons (batas waktu 30 dtk)',
  76: 'Pengguna memblokir nomor pengirim',
  97: 'Gateway tidak merespons (batas waktu 30 dtk)',
  118: 'Nomor tidak terdaftar di WhatsApp',
  139: 'Batas kiriman per menit terlampaui',
}
export const NOTIFIKASI_LOG = PENGGUNA_ADMIN.map((p, i) => {
  const detik = 8 * 60 + i * 4 + (GAGAL[i] ? 120 : 0)
  return {
    id: 900 + i,
    pengguna: p.nama,
    no_wa_samar: p.no_wa_samar,
    tanggal_prakiraan: TANGGAL_PRAKIRAAN,
    kelurahan: p.kelurahan,
    status: GAGAL[i] ? 'gagal' : 'terkirim',
    percobaan: GAGAL[i] ? 3 : 1,
    pesan_error: GAGAL[i] ?? null,
    dikirim_at: hariIni(`12:${String(Math.floor(detik / 60)).padStart(2, '0')}`).replace(':00+', `:${String(detik % 60).padStart(2, '0')}+`),
  }
})
