import { useQueries } from '@tanstack/react-query'
import { createElement, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getPrakiraan } from '../../api/publik'
import { useFormat } from '../../lib/format'
import { MEDIA, useMediaQuery } from '../../lib/useMediaQuery'
import { AMBANG, batasEkstrem, kategoriDari, masukPeringatan, PARAMETER, WARNA_DATA, warnaKategori } from '../../lib/kategori'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import { IKON_PARAMETER, ikonHujan } from './weatherIcons'
import '../../styles/components/map.css'

// Geometri baris grafik (px): ruang label angka di atas titik tertinggi, ruang di bawah titik terendah, deret ikon hujan
const ATAS = 24
const BAWAH = 10
const IKON = 28
// Tinggi area grafik per baris: 1–2 parameter boleh lebih tinggi agar tidak terlihat kosong
const TINGGI_AREA = { desktop: 120, tablet: 115, mobile: 110, sedikit: 160 }
const JAM_SKELETON = 24
// Garis batas hanya digambar bila berada dalam ±25% rentang data; ruang atas/bawah skala 12%
const TOLERANSI_BATAS = 0.25
const RUANG_SKALA = 0.12

// Nilai dalam satuan tampilan grafik (jarak pandang selalu km agar satu baris satu satuan)
const keTampil = (p, n) => (p === 'jarak-pandang' ? n / 1000 : n)

// Hitung skala Y dari rentang data, posisi titik, dan letak batas ekstrem (garis bila dekat, teks bila di luar rentang)
function susunBaris(p, data, plot) {
  const batas = batasEkstrem(p, { normal: data.normal })
  const nilai = data.prediksi.map((titik) => keTampil(p, titik.nilai))
  const nilaiBatas = batas ? keTampil(p, batas.nilai) : null
  const min = Math.min(...nilai)
  const maks = Math.max(...nilai)
  const rentang = maks - min
  const batasDekat = nilaiBatas != null && nilaiBatas >= min - rentang * TOLERANSI_BATAS && nilaiBatas <= maks + rentang * TOLERANSI_BATAS
  const lo = batasDekat ? Math.min(min, nilaiBatas) : min
  const hi = batasDekat ? Math.max(maks, nilaiBatas) : maks
  const pad = (hi - lo) * RUANG_SKALA || 1
  const bawah = p === 'hujan' ? Math.max(0, lo - pad) : lo - pad
  const atas = hi + pad
  const y = (v) => ATAS + (1 - (v - bawah) / (atas - bawah)) * plot
  const iPuncak = nilai.indexOf(PARAMETER[p].jenisNilai === 'min' ? min : maks)
  const titik = data.prediksi.map((t, i) => {
    const kategori = kategoriDari(p, t.nilai, { normal: data.normal })
    // Jam berisiko mengikuti pemicu ringkasan dan peringatan WA (hujan mulai Hujan Lebat)
    const berisiko = masukPeringatan(p, kategori)
    const kecil = p === 'hujan' && t.nilai < AMBANG.hujanRingan
    const warna = p === 'hujan' ? (kecil ? null : warnaKategori(p, kategori)) : berisiko ? WARNA_DATA.ekstrem : null
    return {
      waktu: t.waktu,
      tampil: nilai[i],
      x: ((i + 0.5) / data.prediksi.length) * 100,
      y: y(nilai[i]),
      warna,
      berisiko,
      kecil,
      puncak: i === iPuncak,
    }
  })
  // Rentang jam berisiko berurutan digabung menjadi satu pita per baris
  const pita = []
  titik.forEach((x, i) => {
    if (!x.berisiko) return
    const akhir = pita.at(-1)
    if (akhir && akhir.selesai === i) akhir.selesai = i + 1
    else pita.push({ mulai: i, selesai: i + 1 })
  })
  const arahLuar = nilaiBatas == null || batasDekat ? null : nilaiBatas > maks ? 'atas' : 'bawah'
  return { plot, titik, pita, batas, nilaiBatas, yBatas: batasDekat ? y(nilaiBatas) : null, arahLuar, n: data.prediksi.length }
}

// Satu baris grafik per parameter: ikon + label + satuan di kiri, pita jam berisiko, area dan garis berwarna parameter, titik, batas ekstrem
function BarisGrafik({ p, baris, jamAktif, f, t }) {
  const { plot, titik, pita, batas, nilaiBatas, yBatas, arahLuar, n } = baris
  const tinggi = ATAS + plot + BAWAH + (p === 'hujan' ? IKON : 0)
  const angka = (v) => (p === 'jarak-pandang' ? f.angka(v, 1) : f.nilai(p, v))
  const satuan = t(p === 'jarak-pandang' ? 'satuan.km' : `satuan.${p}`)
  const puncak = titik.find((x) => x.puncak)
  const teksBatas = batas ? `${batas.arah === 'bawah' ? '< ' : '≥ '}${angka(nilaiBatas)}` : ''
  const garis = titik.map((x, i) => `${i + 0.5},${x.y}`).join(' ')
  const ringkas = t('peta.jam.ringkasBaris', {
    parameter: f.parameterLabel(p),
    satuan,
    jenis: t(PARAMETER[p].jenisNilai === 'min' ? 'peta.jam.terendah' : 'peta.jam.puncak'),
    nilai: angka(puncak.tampil),
    jam: f.jam(puncak.waktu.slice(11, 16)),
    n: titik.filter((x) => x.berisiko).length,
    batas: teksBatas,
  })

  return (
    <div className="gj-baris" data-parameter={p} role="img" aria-label={ringkas}>
      <div className="gj-label">
        {createElement(IKON_PARAMETER[p], { size: 18, 'aria-hidden': true, className: 'gj-label-ikon' })}
        <span className="gj-label-teks">
          <span className="gj-label-nama">{f.parameterLabel(p)}</span>
          <span className="gj-label-satuan">{satuan}</span>
        </span>
      </div>
      <div className="gj-area" style={{ height: tinggi }} aria-hidden="true">
        <div className="gj-plot gj-pita-baris">
          {pita.map((r) => (
            <span key={r.mulai} style={{ left: `${(r.mulai / n) * 100}%`, width: `${((r.selesai - r.mulai) / n) * 100}%` }} />
          ))}
        </div>
        {yBatas != null && (
          <>
            <span className="gj-batas" style={{ top: yBatas }} />
            <span className="gj-batas-label" style={{ top: yBatas }}>
              {t(`peta.jam.batas.${p}`)} {teksBatas}
            </span>
          </>
        )}
        {arahLuar && (
          <span className="gj-batas-luar" style={{ top: arahLuar === 'atas' ? ATAS : ATAS + plot }}>
            {t('peta.jam.batasLuar', { nilai: batas.arah === 'bawah' ? teksBatas : angka(nilaiBatas) })} {arahLuar === 'atas' ? '↑' : '↓'}
          </span>
        )}
        <div className="gj-plot">
          <svg className="gj-garis" viewBox={`0 0 ${n} ${tinggi}`} preserveAspectRatio="none" focusable="false">
            <polygon className="gj-area-isi" points={`0.5,${ATAS + plot} ${garis} ${n - 0.5},${ATAS + plot}`} />
            <polyline points={garis} />
          </svg>
          {titik.map((x) => (
            <span
              key={x.waktu}
              className={`gj-titik ${x.berisiko ? 'berisiko' : ''} ${x.kecil ? 'kecil' : ''}`}
              style={{ left: `${x.x}%`, top: x.y, ...(x.warna && { background: x.warna }) }}
            />
          ))}
          {titik.map(
            (x, i) =>
              !x.kecil && (
                <span
                  key={`n${x.waktu}`}
                  className={`gj-nilai ${x.berisiko ? 'berisiko' : ''} ${x.puncak ? 'puncak' : ''} ${jamAktif === i ? 'aktif' : ''}`}
                  style={{ left: `${x.x}%`, top: x.y }}
                >
                  {angka(x.tampil)}
                </span>
              ),
          )}
          {p === 'hujan' &&
            titik.map((x) => (
              <span key={`i${x.waktu}`} className={`gj-ikon ${x.berisiko ? 'berisiko' : ''}`} style={{ left: `${x.x}%`, top: ATAS + plot + BAWAH }}>
                {createElement(ikonHujan(x.tampil), { size: 18, strokeWidth: 1.75 })}
              </span>
            ))}
        </div>
      </div>
    </div>
  )
}

// Prakiraan per jam sebagai grafik garis bertumpuk: satu baris per parameter tercentang (pewarna dulu), sumbu jam bersama
export default function DeretPerJam({ kodeKel, namaKelurahan, color, params, tgl }) {
  const { t } = useTranslation()
  const f = useFormat()
  const gulirRef = useRef(null)
  const urutan = [color, ...params.filter((p) => p !== color)]
  const queries = useQueries({
    queries: urutan.map((p) => ({
      queryKey: ['prakiraan', kodeKel, p, tgl],
      queryFn: () => getPrakiraan(kodeKel, p, tgl),
      enabled: Boolean(kodeKel),
    })),
  })
  const prakiraan = Object.fromEntries(urutan.map((p, i) => [p, queries[i].data]))
  const jam = urutan.map((p) => prakiraan[p]).find(Boolean)?.prediksi.map((titik) => titik.waktu.slice(11, 16))
  const lengkap = Boolean(kodeKel) && urutan.every((p) => prakiraan[p])
  const gagal = queries.some((q) => q.isError)
  const kunciUrutan = urutan.join(',')
  const desktop = useMediaQuery(MEDIA.desktop)
  const mobile = useMediaQuery(MEDIA.mobile)
  const tinggiArea = urutan.length <= 2 ? TINGGI_AREA.sedikit : desktop ? TINGGI_AREA.desktop : mobile ? TINGGI_AREA.mobile : TINGGI_AREA.tablet
  const plot = tinggiArea - ATAS - BAWAH
  const baris = lengkap ? Object.fromEntries(urutan.map((p) => [p, susunBaris(p, prakiraan[p], plot)])) : null
  // Jam yang disorot garis bantu: arahkan kursor (desktop) atau ketuk (layar sentuh)
  const [jamAktif, setJamAktif] = useState(null)

  // Saat grafik bisa digeser (tablet/mobile), geser ke jam berisiko paling awal di semua baris
  useEffect(() => {
    const gulir = gulirRef.current
    if (!gulir || !lengkap || gulir.scrollWidth <= gulir.clientWidth) return
    const kiri = gulir.getBoundingClientRect().left + (gulir.querySelector('.gj-label')?.offsetWidth ?? 0)
    const posisi = [...gulir.querySelectorAll('.gj-titik.berisiko')].map((el) => el.getBoundingClientRect().left - kiri + gulir.scrollLeft)
    gulir.scrollLeft = posisi.length ? Math.min(...posisi) - 24 : 0
  }, [lengkap, namaKelurahan, kunciUrutan])

  return (
    <section className="gj" aria-labelledby="gj-judul" aria-busy={!lengkap}>
      <div className="gj-kepala">
        <h2 id="gj-judul" className="gj-judul">
          {t('peta.jam.judul')}
          {namaKelurahan && <span className="teks-sekunder"> · {namaKelurahan}</span>}
        </h2>
        <ul className="gj-legenda" aria-label={t('peta.jam.legenda')}>
          <li>
            <span className="gj-legenda-batas" aria-hidden="true" />
            {t('peta.jam.legendaBatas')}
          </li>
          <li>
            <span className="gj-legenda-titik" aria-hidden="true" />
            {t('peta.jam.legendaBerisiko')}
          </li>
          <li>
            <span className="gj-legenda-rentang" aria-hidden="true" />
            {t('peta.jam.legendaRentang')}
          </li>
        </ul>
      </div>

      {gagal && (
        <div className="gj-galat" role="alert">
          <p>{t('peta.jam.gagal')}</p>
          <Button variant="sekunder" ukuran="kecil" onClick={() => queries.forEach((q) => q.isError && q.refetch())}>
            {t('umum.cobaLagi')}
          </Button>
        </div>
      )}

      <div className="gj-gulir" ref={gulirRef} tabIndex={0} role="region" aria-label={t('peta.jam.wilayahGeser')} hidden={gagal}>
        <div className="gj-isi">
          {jamAktif != null && (
            <div className="gj-bantu" aria-hidden="true">
              <span style={{ left: `${((jamAktif + 0.5) / 24) * 100}%` }} />
            </div>
          )}
          {urutan.map((p) =>
            baris ? (
              <BarisGrafik key={p} p={p} baris={baris[p]} jamAktif={jamAktif} f={f} t={t} />
            ) : (
              <div key={p} className="gj-baris" aria-hidden="true">
                <div className="gj-label">
                  <Skeleton width={18} height={18} radius={6} />
                  <span className="gj-label-teks">
                    <Skeleton width={84} height={16} />
                    <Skeleton width={48} height={13} />
                  </span>
                </div>
                <div className="gj-area" style={{ height: tinggiArea + (p === 'hujan' ? IKON : 0) }}>
                  <div className="gj-plot gj-plot-skeleton" style={{ top: ATAS }}>
                    <Skeleton height={plot} radius={12} />
                  </div>
                </div>
              </div>
            ),
          )}
          <div className="gj-baris gj-sumbu" aria-hidden="true">
            <div className="gj-label" />
            <div className="gj-area">
              <div className="gj-plot gj-sumbu-jam">
                {(jam ?? Array.from({ length: JAM_SKELETON }, () => null)).map((j, i) => (
                  <span key={j ?? i} className={jamAktif === i ? 'aktif' : ''}>
                    {j ? f.jam(j) : <Skeleton width={30} height={12} />}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {baris && (
            <div className="gj-sentuh" aria-hidden="true" onPointerLeave={(e) => e.pointerType === 'mouse' && setJamAktif(null)}>
              {jam.map((j, i) => (
                <span
                  key={j}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setJamAktif(i)}
                  onPointerUp={(e) => e.pointerType !== 'mouse' && setJamAktif((lama) => (lama === i ? null : i))}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
