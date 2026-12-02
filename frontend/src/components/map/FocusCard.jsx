import { X } from 'lucide-react'
import { createElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormat } from '../../lib/format'
import { apakahEkstrem, kategoriDari, masukPeringatan, PARAMETER, warnaKategori } from '../../lib/kategori'
import Badge from '../ui/Badge'
import Skeleton from '../ui/Skeleton'
import { ikonNilai } from './weatherIcons'
import '../../styles/components/map.css'

const jamKe = (j) => (j >= 24 ? '23:59' : `${String(j).padStart(2, '0')}:00`)

// Rentang jam berurutan per kategori kejadian, dikelompokkan per kategori dari yang paling parah (mis. Hujan Ekstrem: 13.00–16.00)
function kejadianPerKategori(parameter, prakiraan) {
  const rentang = []
  prakiraan?.prediksi.forEach((titik, j) => {
    const kategori = kategoriDari(parameter, titik.nilai, { normal: prakiraan.normal })
    if (!masukPeringatan(parameter, kategori)) return
    const akhir = rentang.at(-1)
    if (akhir && akhir.kategori === kategori && akhir.selesai === j) akhir.selesai = j + 1
    else rentang.push({ kategori, mulai: j, selesai: j + 1 })
  })
  const urutan = PARAMETER[parameter].kategori.map((k) => k.label).reverse()
  return urutan
    .map((kategori) => ({ kategori, rentang: rentang.filter((r) => r.kategori === kategori).sort((a, b) => a.mulai - b.mulai) }))
    .filter((g) => g.rentang.length)
}

// Jam puncak (atau terendah untuk jarak pandang) dari deret per jam
function jamPuncak(parameter, prakiraan) {
  const deret = prakiraan?.prediksi
  if (!deret?.length) return null
  const pakaiMin = PARAMETER[parameter].jenisNilai === 'min'
  return deret.reduce((a, b) => ((pakaiMin ? b.nilai < a.nilai : b.nilai > a.nilai) ? b : a)).waktu.slice(11, 16)
}

// Kerangka kartu fokus saat data dimuat
function FokusSkeleton() {
  return (
    <div className="fokus" aria-hidden="true">
      <Skeleton width={150} height={14} />
      <Skeleton width={200} height={28} />
      <Skeleton width={180} height={64} radius={12} />
      <Skeleton width={220} height={26} radius={999} />
      <Skeleton width="100%" height={88} radius={12} />
      <div className="fokus-lain">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} height={42} radius={10} />
        ))}
      </div>
    </div>
  )
}

// Kartu kelurahan fokus: konteks, nama, nilai besar pewarna, kategori + jam puncak, jam kejadian ekstrem, nilai parameter lain
export default function KartuFokus({ properti, data, prakiraan, color, params, alasan, labelTanggal, dipilih, memuat, onTutup }) {
  const { t } = useTranslation()
  const f = useFormat()
  if (memuat || !properti || !data) return <FokusSkeleton />

  const utama = data[PARAMETER[color].slugUrl]
  const lainnya = params.filter((p) => p !== color)
  const pakaiMin = PARAMETER[color].jenisNilai === 'min'
  const puncak = jamPuncak(color, prakiraan)
  const kejadian = kejadianPerKategori(color, prakiraan)
  const konteks = dipilih ? t('peta.fokus.terpilih') : alasan === 'pantauan' ? t('peta.fokus.pantauan') : t(pakaiMin ? 'peta.fokus.terendah' : 'peta.fokus.tertinggi', { tanggal: labelTanggal })

  return (
    <article className="fokus" aria-labelledby="fokus-nama">
      <div className="fokus-kepala">
        <div className="fokus-nama-blok">
          <p className="fokus-alasan">{konteks}</p>
          <h2 id="fokus-nama" className="fokus-nama">{t('peta.kel', { nama: properti.kelurahan })}</h2>
          <p className="teks-sekunder fokus-kec">{t('peta.kec', { nama: properti.kecamatan })}</p>
        </div>
        {dipilih && (
          <button type="button" className="tombol-ikon fokus-tutup" aria-label={t('peta.fokus.tutup')} onClick={onTutup}>
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="fokus-nilai">
        <p className="fokus-angka">
          <span className="angka-utama">{f.nilai(color, utama.nilai)}</span>
          <span className="fokus-satuan">{f.satuan(color, utama.nilai)}</span>
        </p>
        {createElement(ikonNilai(color, utama.nilai, { normal: prakiraan?.normal }), { size: 40, strokeWidth: 1.5, 'aria-hidden': true, className: 'fokus-ikon' })}
      </div>

      <div className="fokus-kategori">
        <Badge warna={warnaKategori(color, utama.kategori)}>{f.kategori(color, utama.kategori)}</Badge>
        {puncak && <span className="teks-sekunder">{t(pakaiMin ? 'peta.fokus.terendahJam' : 'peta.fokus.puncakJam', { jam: f.jam(puncak) })}</span>}
      </div>

      <section className="fokus-kejadian" aria-labelledby="fokus-kejadian-judul">
        <h3 id="fokus-kejadian-judul" className="fokus-subjudul">{t('peta.fokus.jamEkstrem')}</h3>
        {!prakiraan ? (
          <Skeleton height={44} radius={10} />
        ) : kejadian.length ? (
          <ul className="fokus-kejadian-daftar">
            {kejadian.map((g) => (
              <li key={g.kategori} className="fokus-kejadian-baris" style={{ '--warna-kategori': warnaKategori(color, g.kategori) }}>
                <span className="fokus-kejadian-jam">{g.rentang.map((r) => `${f.jam(jamKe(r.mulai))}–${f.jam(jamKe(r.selesai))}`).join(' · ')}</span>
                <span className="fokus-kejadian-kategori">{f.kategoriPendek(color, g.kategori)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="teks-sekunder fokus-kosong">{t('peta.fokus.tanpaKejadian')}</p>
        )}
      </section>

      {lainnya.length > 0 && (
        <dl className="fokus-lain" aria-label={t('peta.fokus.lainnya')}>
          {lainnya.map((p) => {
            const isi = data[PARAMETER[p].slugUrl]
            return (
              <div key={p} className="fokus-lain-baris">
                <dt>{t(`peta.fokus.ringkas.${p}`)}</dt>
                <dd className={apakahEkstrem(p, isi.kategori) ? 'ekstrem' : ''}>
                  {f.nilaiLengkap(p, isi.nilai)} · {f.kategoriPendek(p, isi.kategori).toLocaleLowerCase(f.bahasa)}
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </article>
  )
}
