import { useEffect, useRef, useState } from 'react'
import { formatRingkas } from '../../lib/tanggal'
import Skeleton from '../ui/Skeleton'
import { Istilah } from './AdminUI'
import { LABEL_SUMBER } from './label'
import '../../styles/pages/Admin.css'

const URUTAN_SUMBER = ['nasa', 'om_cuaca', 'om_prakiraan', 'om_udara']
const SKALA = [
  { kelas: 'hm-penuh', label: '100% terisi' },
  { kelas: 'hm-tinggi', label: '90–<100%' },
  { kelas: 'hm-sebagian', label: '1–<90%' },
  { kelas: 'hm-kosong', label: '0%' },
  { kelas: 'hm-tanpa', label: 'Belum ada' },
]

function persenSel(baris) {
  return (baris.jumlah_terisi / baris.jumlah_baris) * 100
}

function kelasSel(baris) {
  if (!baris?.jumlah_baris) return 'hm-tanpa'
  const persen = persenSel(baris)
  if (persen >= 100) return 'hm-penuh'
  if (persen >= 90) return 'hm-tinggi'
  if (persen > 0) return 'hm-sebagian'
  return 'hm-kosong'
}

function teksSel(baris) {
  if (!baris?.jumlah_baris) return 'belum diambil'
  const jam = Math.round(baris.jumlah_baris / 153)
  const hilang = Math.round((baris.jumlah_baris - baris.jumlah_terisi) / 153)
  const persen = persenSel(baris).toLocaleString('id-ID', { maximumFractionDigits: 1 })
  return hilang ? `${persen}% terisi, ${hilang} dari ${jam} jam kosong` : `lengkap, ${jam} jam`
}

// Heatmap kelengkapan per kolom (dikelompokkan per sumber) dan tanggal WIB
export default function HeatmapKelengkapan({ data, memuat }) {
  const gulirRef = useRef(null)
  const [aktif, setAktif] = useState(null)

  // Di layar sempit, mulai dari tanggal terbaru (paling kanan)
  useEffect(() => {
    if (gulirRef.current) gulirRef.current.scrollLeft = gulirRef.current.scrollWidth
  }, [memuat])

  if (memuat) {
    return (
      <div className="heatmap" aria-hidden="true">
        <Skeleton height={20} width="70%" />
        <Skeleton height={420} radius={12} />
      </div>
    )
  }

  const tanggal = [...new Set(data.map((d) => d.tanggal))]
  const hariIni = tanggal.at(-1)
  const grup = URUTAN_SUMBER.map((sumber) => ({
    sumber,
    kolom: [...new Set(data.filter((d) => d.sumber === sumber).map((d) => d.kolom))],
  })).filter((g) => g.kolom.length)
  // Label tanggal: tanggal pertama dan awal bulan memuat nama bulan
  const labelTanggal = (t, i) => (i === 0 || t.endsWith('-01') || t === hariIni ? formatRingkas(t) : Number(t.slice(8)))
  const satuan = (sumber, kolom) => data.find((d) => d.sumber === sumber && d.kolom === kolom)?.satuan
  const sel = (sumber, kolom, t) => data.find((d) => d.sumber === sumber && d.kolom === kolom && d.tanggal === t)

  return (
    <div className="heatmap">
      <div className="gulir-horizontal" ref={gulirRef}>
        <table className="heatmap-tabel">
          <caption className="sr-only">Kelengkapan data per jam 153 kelurahan per kolom dan tanggal</caption>
          <thead>
            <tr>
              <th scope="col" className="heatmap-param heatmap-kepala">Parameter</th>
              {tanggal.map((t, i) => (
                <th key={t} scope="col" className={`heatmap-tgl ${t === hariIni ? 'hari-ini' : ''}`}>
                  {labelTanggal(t, i)}
                </th>
              ))}
            </tr>
          </thead>
          {grup.map(({ sumber, kolom }) => (
            <tbody key={sumber}>
              <tr>
                <th scope="colgroup" colSpan={tanggal.length + 1} className="heatmap-grup">
                  <span>{LABEL_SUMBER[sumber]}</span>
                </th>
              </tr>
              {kolom.map((k) => (
                <tr key={k}>
                  <th scope="row" className="heatmap-param">
                    {k === 'DPD' ? <Istilah kata="DPD" /> : k} ({satuan(sumber, k)})
                  </th>
                  {tanggal.map((t) => {
                    const baris = sel(sumber, k, t)
                    const info = { kolom: k, satuan: satuan(sumber, k), tanggal: formatRingkas(t), teks: teksSel(baris) }
                    const keterangan = `${info.kolom} (${info.satuan}), ${info.tanggal}: ${info.teks}`
                    return (
                      <td
                        key={t}
                        tabIndex={0}
                        aria-label={keterangan}
                        className={`heatmap-sel ${kelasSel(baris)}`}
                        onMouseEnter={() => setAktif(info)}
                        onFocus={() => setAktif(info)}
                        onClick={() => setAktif(info)}
                      >
                        <span className="sr-only">{info.teks}</span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="heatmap-info teks-sekunder" aria-live="polite">
        {aktif
          ? `${aktif.kolom} (${aktif.satuan}) · ${aktif.tanggal}: ${aktif.teks}`
          : 'Pilih atau sorot sel untuk melihat rincian kelengkapan per jam.'}
      </p>
      <ul className="heatmap-legenda" aria-label="Legenda persen data terisi">
        {SKALA.map((s) => (
          <li key={s.kelas}>
            <span className={`heatmap-sel ${s.kelas}`} aria-hidden="true" />
            {s.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
