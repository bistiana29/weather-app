import { useQueries } from '@tanstack/react-query'
import { createElement, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { getPrakiraan } from '../../api/publik'
import { useFormat } from '../../lib/format'
import { AMBANG, apakahEkstrem, batasEkstrem, kategoriDari, melewatiBatas, PARAMETER, WARNA_DATA, warnaKategori } from '../../lib/kategori'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import { IKON_PARAMETER, ikonHujan } from './ikonCuaca'
import '../../styles/components/peta.css'

// Geometri satu baris grafik (px): zona angka di atas garis, tinggi plot, ruang bawah, dan deret ikon hujan
const ATAS = 24
const PLOT = 60
const BAWAH = 10
const IKON = 26
const JAM_SKELETON = 24
// Garis batas hanya digambar bila berada dalam ±25% rentang data; ruang atas/bawah skala 12%
const TOLERANSI_BATAS = 0.25
const RUANG_SKALA = 0.12

// Nilai dalam satuan tampilan grafik (jarak pandang selalu km agar satu baris satu satuan)
const keTampil = (p, n) => (p === 'jarak-pandang' ? n / 1000 : n)

// Hitung skala Y dari rentang data, posisi titik, dan letak batas ekstrem (garis bila dekat, teks bila di luar rentang)
function susunBaris(p, data) {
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
  const y = (v) => ATAS + (1 - (v - bawah) / (atas - bawah)) * PLOT
  const iPuncak = nilai.indexOf(PARAMETER[p].jenisNilai === 'min' ? min : maks)
  const titik = data.prediksi.map((t, i) => {
    const kategori = kategoriDari(p, t.nilai, { normal: data.normal })
    const warna = p === 'hujan' ? warnaKategori(p, kategori) : apakahEkstrem(p, kategori) ? WARNA_DATA.ekstrem : WARNA_DATA.netral
    return {
      waktu: t.waktu,
      tampil: nilai[i],
      x: ((i + 0.5) / data.prediksi.length) * 100,
      y: y(nilai[i]),
      warna,
      ekstrem: melewatiBatas(t.nilai, batas),
      kecil: p === 'hujan' && t.nilai < AMBANG.hujanRingan,
      puncak: i === iPuncak,
    }
  })
  const arahLuar = nilaiBatas == null || batasDekat ? null : nilaiBatas > maks ? 'atas' : 'bawah'
  return { titik, batas, nilaiBatas, yBatas: batasDekat ? y(nilaiBatas) : null, arahLuar, n: data.prediksi.length }
}

// Satu baris grafik per parameter: ikon + label + satuan di kiri, area dan garis berwarna parameter, titik berwarna kategori, batas ekstrem
function BarisGrafik({ p, baris, f, t }) {
  const { titik, batas, nilaiBatas, yBatas, arahLuar, n } = baris
  const tinggi = ATAS + PLOT + BAWAH + (p === 'hujan' ? IKON : 0)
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
    n: titik.filter((x) => x.ekstrem).length,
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
        {yBatas != null && (
          <>
            <span className="gj-batas" style={{ top: yBatas }} />
            <span className="gj-batas-label" style={{ top: yBatas }}>
              {t(`peta.jam.batas.${p}`)} {teksBatas}
            </span>
          </>
        )}
        {arahLuar && (
          <span className="gj-batas-luar" style={{ top: arahLuar === 'atas' ? ATAS : ATAS + PLOT }}>
            {t('peta.jam.batasLuar', { nilai: batas.arah === 'bawah' ? teksBatas : angka(nilaiBatas) })} {arahLuar === 'atas' ? '↑' : '↓'}
          </span>
        )}
        <div className="gj-plot">
          <svg className="gj-garis" viewBox={`0 0 ${n} ${tinggi}`} preserveAspectRatio="none" focusable="false">
            <polygon className="gj-area-isi" points={`0.5,${ATAS + PLOT} ${garis} ${n - 0.5},${ATAS + PLOT}`} />
            <polyline points={garis} />
          </svg>
          {titik.map((x) => (
            <span
              key={x.waktu}
              className={`gj-titik ${x.ekstrem ? 'ekstrem' : ''} ${x.kecil ? 'kecil' : ''}`}
              style={{ left: `${x.x}%`, top: x.y, background: x.warna, '--cincin-titik': x.warna }}
            />
          ))}
          {titik
            .filter((x) => !x.kecil)
            .map((x) => (
              <span key={`n${x.waktu}`} className={`gj-nilai ${x.ekstrem ? 'ekstrem' : ''} ${x.puncak ? 'puncak' : ''}`} style={{ left: `${x.x}%`, top: x.y }}>
                {angka(x.tampil)}
              </span>
            ))}
          {p === 'hujan' &&
            titik.map((x) => (
              <span key={`i${x.waktu}`} className={`gj-ikon ${x.ekstrem ? 'ekstrem' : ''}`} style={{ left: `${x.x}%`, top: ATAS + PLOT + BAWAH }}>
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
  const baris = lengkap ? Object.fromEntries(urutan.map((p) => [p, susunBaris(p, prakiraan[p])])) : null
  // Jam dengan kejadian ekstrem di parameter mana pun yang dicentang, untuk pita vertikal lintas baris
  const jamEkstrem = baris && jam ? jam.map((_, i) => urutan.some((p) => baris[p].titik[i]?.ekstrem)) : []

  // Saat grafik bisa digeser (tablet/mobile), geser ke jam ekstrem paling awal di semua baris
  useEffect(() => {
    const gulir = gulirRef.current
    if (!gulir || !lengkap || gulir.scrollWidth <= gulir.clientWidth) return
    const kiri = gulir.getBoundingClientRect().left + (gulir.querySelector('.gj-label')?.offsetWidth ?? 0)
    const posisi = [...gulir.querySelectorAll('.gj-titik.ekstrem')].map((el) => el.getBoundingClientRect().left - kiri + gulir.scrollLeft)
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
            <span className="gj-legenda-jam" aria-hidden="true">
              <span className="gj-legenda-titik" />
            </span>
            {t('peta.jam.legendaEkstrem')}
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
          {jamEkstrem.some(Boolean) && (
            <div className="gj-pita" aria-hidden="true">
              {jamEkstrem.map((ekstrem, i) => (
                <span key={i} className={ekstrem ? 'aktif' : ''} />
              ))}
            </div>
          )}
          {urutan.map((p) =>
            baris ? (
              <BarisGrafik key={p} p={p} baris={baris[p]} f={f} t={t} />
            ) : (
              <div key={p} className="gj-baris" aria-hidden="true">
                <div className="gj-label">
                  <Skeleton width={18} height={18} radius={6} />
                  <span className="gj-label-teks">
                    <Skeleton width={84} height={16} />
                    <Skeleton width={48} height={13} />
                  </span>
                </div>
                <div className="gj-area" style={{ height: ATAS + PLOT + BAWAH + (p === 'hujan' ? IKON : 0) }}>
                  <div className="gj-plot gj-plot-skeleton">
                    <Skeleton height={PLOT} radius={12} />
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
                  <span key={j ?? i}>{j ? f.jam(j) : <Skeleton width={30} height={12} />}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
