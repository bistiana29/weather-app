import {
  DISTRIBUSI,
  DRIFT_PARAMETER,
  evaluasiModel,
  INVENTARIS_KOLOM,
  JUMLAH_KOLOM_PER_JAM,
  KELENGKAPAN_7_HARI,
  KELENGKAPAN_HARIAN,
  KUALITAS_DATA,
  MODEL_REGISTRY,
  NOTIFIKASI_LOG,
  PENGGUNA_ADMIN,
  RIWAYAT_MODEL,
  SIKLUS_HARIAN,
  STATUS_SUMBER,
  SUMBER_PRIORITAS,
} from '../mocks/admin'
import { KELURAHAN, STASIUN_BMKG } from '../mocks/kelurahan'
import { PAKAI_MOCK, request, tolakMock, tundaMock } from './client'

// State mock yang bisa berubah selama sesi (promosi model, kirim ulang pesan)
const mock = {
  registry: structuredClone(MODEL_REGISTRY),
  riwayat: structuredClone(RIWAYAT_MODEL),
  notifikasi: structuredClone(NOTIFIKASI_LOG),
}

export const PANJANG_ALASAN_MIN = 10

// Siklus harian terakhir: status, waktu, dan angka kunci tiap tahap
export function getSiklusHarian() {
  if (!PAKAI_MOCK) return request('/admin/siklus-harian/terakhir')
  return tundaMock(SIKLUS_HARIAN)
}

// Indikator ringkas: kelengkapan data 7 hari, pengguna peringatan aktif, uptime API
export function getIndikator() {
  if (!PAKAI_MOCK) return request('/admin/indikator')
  return tundaMock({
    kelengkapan_7_hari: KELENGKAPAN_7_HARI,
    jumlah_kolom: JUMLAH_KOLOM_PER_JAM,
    pengguna_aktif: PENGGUNA_ADMIN.filter((p) => p.notif_wa).length,
    uptime_api_30_hari: DISTRIBUSI.situs.uptime_30_hari,
  })
}

// Status pengambilan per sumber beserta baris per jam 24 jam terakhir
export function getStatusSumber() {
  if (!PAKAI_MOCK) return request('/admin/status-sumber')
  return tundaMock(STATUS_SUMBER)
}

// Kelengkapan per kolom per hari (28 hari terakhir)
export function getKelengkapanHarian() {
  if (!PAKAI_MOCK) return request('/admin/kelengkapan-harian?hari=28')
  return tundaMock(KELENGKAPAN_HARIAN)
}

export function getKualitasData() {
  if (!PAKAI_MOCK) return request('/admin/kualitas-data')
  return tundaMock(KUALITAS_DATA)
}

export function getInventarisKolom() {
  if (!PAKAI_MOCK) return request('/admin/inventaris-kolom')
  return tundaMock(INVENTARIS_KOLOM)
}

export function getKelurahan() {
  if (!PAKAI_MOCK) return request('/admin/kelurahan')
  return tundaMock(KELURAHAN)
}

export function getStasiunBmkg() {
  if (!PAKAI_MOCK) return request('/admin/stasiun-bmkg')
  return tundaMock(STASIUN_BMKG)
}

// Minta isi ulang data per jam untuk sumber dan rentang tanggal tertentu
export function mintaIsiUlang({ sumber, mulai, akhir }) {
  if (!PAKAI_MOCK) return request('/admin/isi-ulang', { method: 'POST', body: { sumber, mulai, akhir } })
  return tundaMock({ diterima: true })
}

export function getModelRegistry() {
  if (!PAKAI_MOCK) return request('/admin/model-registry')
  return tundaMock(mock.registry)
}

// RMSE harian 30 hari terakhir untuk satu parameter
export function getEvaluasiModel(parameter) {
  if (!PAKAI_MOCK) return request(`/admin/evaluasi-model?parameter=${parameter}&hari=30`)
  return tundaMock(evaluasiModel(parameter))
}

export function getDriftParameter() {
  if (!PAKAI_MOCK) return request('/admin/drift')
  return tundaMock(DRIFT_PARAMETER)
}

export function getSumberPrioritas() {
  if (!PAKAI_MOCK) return request('/admin/sumber-prioritas')
  return tundaMock(SUMBER_PRIORITAS)
}

export function getRiwayatModel() {
  if (!PAKAI_MOCK) return request('/admin/riwayat-model')
  return tundaMock(mock.riwayat)
}

// Promosikan versi staging atau rollback ke versi arsip; model aktif lama diarsipkan
export function ubahTahapModel({ modelId, aksi, alasan, admin }) {
  if (alasan.trim().length < PANJANG_ALASAN_MIN) return Promise.reject(new Error(`Alasan minimal ${PANJANG_ALASAN_MIN} karakter`))
  if (!PAKAI_MOCK) return request(`/admin/model-registry/${modelId}/${aksi}`, { method: 'POST', body: { alasan } })
  const target = mock.registry.find((m) => m.id === modelId)
  const syarat = aksi === 'promosi' ? 'staging' : 'archived'
  if (!target || target.tahap !== syarat) return tolakMock('Versi model tidak bisa diproses', 400)
  const aktif = mock.registry.find((m) => m.parameter === target.parameter && m.tahap === 'production')
  if (aktif) aktif.tahap = 'archived'
  target.tahap = 'production'
  mock.riwayat.unshift({
    id: Date.now(),
    parameter: target.parameter,
    aksi,
    dari_versi: aktif?.versi ?? null,
    ke_versi: target.versi,
    alasan: alasan.trim(),
    admin,
    dilakukan_at: new Date().toISOString(),
  })
  return tundaMock(target)
}

export function getGateway() {
  if (!PAKAI_MOCK) return request('/admin/gateway')
  return tundaMock(DISTRIBUSI.gateway)
}

// Log kiriman peringatan 12.00 WIB
export function getNotifikasiLog() {
  if (!PAKAI_MOCK) return request('/admin/notifikasi-log')
  return tundaMock(mock.notifikasi)
}

export function kirimUlangNotifikasi(id) {
  if (!PAKAI_MOCK) return request(`/admin/notifikasi-log/${id}/kirim-ulang`, { method: 'POST' })
  const baris = mock.notifikasi.find((n) => n.id === id)
  if (!baris || baris.status !== 'gagal') return tolakMock('Pesan ini tidak perlu dikirim ulang', 400)
  Object.assign(baris, { status: 'terkirim', percobaan: baris.percobaan + 1, pesan_error: null, dikirim_at: new Date().toISOString() })
  return tundaMock(baris)
}

// Pengguna peringatan; email dan nomor sudah tersamar dari server
export function getPenggunaAdmin() {
  if (!PAKAI_MOCK) return request('/admin/pengguna')
  return tundaMock(PENGGUNA_ADMIN)
}
