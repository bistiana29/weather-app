import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { getKelurahanGeojson } from '../api/publik'
import { PARAMETER, PARAMETER_PETA, parameterDariUrl } from './kategori'
import { hariIniWib, isoValid, tambahHari } from './tanggal'

const RENTANG_HARI_LALU = 30
const RENTANG_HARI_DEPAN = 5

// Baca daftar parameter dari query "params" (slug URL); kosong atau tidak valid berarti semua
function bacaParams(teks) {
  const daftar = (teks ?? '').split(',').map(parameterDariUrl).filter(Boolean)
  return daftar.length ? PARAMETER_PETA.filter((p) => daftar.includes(p)) : PARAMETER_PETA
}

// Status Peta Risiko dari URL (tanggal, parameter, pewarna, kelurahan) beserta pengubahnya; dipakai halaman dan navbar peta
export function useStatusPeta() {
  const [searchParams, setSearchParams] = useSearchParams()
  const hariIni = hariIniWib()
  const besok = tambahHari(hariIni, 1)
  const tglMin = tambahHari(hariIni, -RENTANG_HARI_LALU)
  const tglMaks = tambahHari(hariIni, RENTANG_HARI_DEPAN)
  const tglUrl = searchParams.get('date')
  const tgl = isoValid(tglUrl) && tglUrl >= tglMin && tglUrl <= tglMaks ? tglUrl : besok
  const params = bacaParams(searchParams.get('params'))
  const colorUrl = parameterDariUrl(searchParams.get('color'))
  const color = params.includes(colorUrl) ? colorUrl : params.includes('hujan') ? 'hujan' : params[0]

  // Ubah query URL tanpa menambah riwayat
  function ubahQuery(ubah) {
    setSearchParams(
      (lama) => {
        const baru = new URLSearchParams(lama)
        ubah(baru)
        return baru
      },
      { replace: true },
    )
  }

  // Centang parameter; jika pewarna dihapus, pewarna pindah ke parameter tercentang pertama
  function gantiParams(baru) {
    ubahQuery((q) => {
      if (baru.length === PARAMETER_PETA.length) q.delete('params')
      else q.set('params', baru.map((p) => PARAMETER[p].slugUrl).join(','))
      if (!baru.includes(color)) q.set('color', PARAMETER[baru[0]].slugUrl)
    })
  }

  return {
    hariIni,
    besok,
    tglMin,
    tglMaks,
    tglUrl,
    tgl,
    params,
    color,
    kelUrl: searchParams.get('kel'),
    ubahQuery,
    gantiParams,
    pilihKelurahan: (kode) => ubahQuery((q) => q.set('kel', kode)),
    tutupFokus: () => ubahQuery((q) => q.delete('kel')),
    gantiTanggal: (tanggal) => ubahQuery((q) => q.set('date', tanggal)),
    gantiWarna: (p) => ubahQuery((q) => q.set('color', PARAMETER[p].slugUrl)),
  }
}

// Batas kelurahan (GeoJSON), indeks per kode, dan daftar item kolom cari
export function useKelurahan() {
  const { t } = useTranslation()
  const geojsonQuery = useQuery({ queryKey: ['geojson'], queryFn: getKelurahanGeojson, staleTime: Infinity, gcTime: Infinity })
  const indeksKelurahan = useMemo(
    () => Object.fromEntries((geojsonQuery.data?.features ?? []).map((ft) => [ft.properties.kode_kel, ft.properties])),
    [geojsonQuery.data],
  )
  const itemCari = useMemo(
    () =>
      Object.values(indeksKelurahan)
        .map((p) => ({ value: p.kode_kel, label: p.kelurahan, keterangan: t('peta.kec', { nama: p.kecamatan }) }))
        .sort((a, b) => a.label.localeCompare(b.label, 'id')),
    [indeksKelurahan, t],
  )
  return { geojsonQuery, indeksKelurahan, itemCari }
}
