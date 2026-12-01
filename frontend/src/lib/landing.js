import { useQuery } from '@tanstack/react-query'
import { BrainCircuit, CloudDownload, MapPinned, Send } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getKelurahanGeojson, getRisiko } from '../api/publik'
import { useAuth } from './auth'
import { ringkasanDari, risikoParameter } from './kategori'
import { susunPesan } from './pesanWa'
import { hariIniWib, tambahHari } from './tanggal'

export const LANGKAH = [
  { kunci: 'kumpul', ikon: CloudDownload },
  { kunci: 'prediksi', ikon: BrainCircuit },
  { kunci: 'petakan', ikon: MapPinned },
  { kunci: 'kirim', ikon: Send },
]
export const PERTANYAAN = ['resmi', 'akurasi', 'gratis', 'berhenti', 'data']
// Alamat email untuk pertanyaan di luar FAQ
export const EMAIL_KONTAK = 'ridhobistian@gmail.com'

// Data bersama halaman beranda (kedua varian): batas kelurahan, risiko esok hari, ringkasan, contoh pesan WA, ajakan
export function useDataLanding() {
  const { t } = useTranslation()
  const { pengguna } = useAuth()
  const besok = tambahHari(hariIniWib(), 1)
  const geojsonQuery = useQuery({ queryKey: ['geojson'], queryFn: getKelurahanGeojson, staleTime: Infinity, gcTime: Infinity })
  const risikoQuery = useQuery({ queryKey: ['risiko', besok], queryFn: () => getRisiko(besok) })

  const geojson = geojsonQuery.data
  const fitur = geojson?.features
  const indeks = useMemo(() => Object.fromEntries((fitur ?? []).map((ft) => [ft.properties.kode_kel, ft.properties])), [fitur])
  const itemCari = useMemo(
    () =>
      Object.values(indeks)
        .map((p) => ({ value: p.kode_kel, label: p.kelurahan, keterangan: t('peta.kec', { nama: p.kecamatan }) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'id')),
    [indeks, t],
  )
  const risikoHujan = risikoParameter(risikoQuery.data, 'hujan')

  // Contoh pesan WA dari dua kelurahan bernilai hujan tertinggi
  const contohPantauan = Object.entries(risikoHujan ?? {})
    .sort(([, a], [, b]) => b.nilai - a.nilai)
    .slice(0, 2)
    .map(([kode]) => kode)

  return {
    besok,
    geojson,
    indeks,
    itemCari,
    risikoHujan,
    jumlahKelurahan: fitur?.length,
    jumlahKecamatan: fitur && new Set(fitur.map((ft) => ft.properties.kecamatan)).size,
    ringkasan: ringkasanDari(risikoQuery.data),
    contohPesan: risikoQuery.data && fitur ? susunPesan(risikoQuery.data, contohPantauan, indeks, besok) : null,
    ajakan: pengguna?.role === 'user' ? { to: '/settings', label: t('landing.wa.atur') } : pengguna ? null : { to: '/register', label: t('landing.wa.daftar') },
  }
}
