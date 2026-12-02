import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { formatWaktuWib } from '../../lib/tanggal'
import { TeksStatus } from './ElemenAdmin'
import { infoStatus, LABEL_SUMBER, LABEL_SUMBER_PENDEK, TAHAP_SIKLUS } from './label'
import Skeleton from '../ui/Skeleton'

const URUTAN = ['sumber', 'pengambilan', 'penyimpanan', 'pra_proses', 'prediksi', 'klasifikasi', 'situs', 'pesan']
const TEPI_BELOKAN = 8
const RADIUS = 22
const LAJUR_CABANG = 30
const JARAK_CABANG = 56
const JARAK_PANAH = 34
const RADIUS_PENANDA = 18

const jamDari = (iso) => formatWaktuWib(iso).split(' ').at(-2)

// Jumlah kolom jalur menurut lebar wadah: 4 di desktop, 3 di tablet, 1 (vertikal) di mobile
function kolomUntuk(lebar) {
  if (lebar >= 900) return 4
  if (lebar >= 540) return 3
  return 1
}

// Posisi grid tiap node: baris berkelok kiri→kanan lalu kanan→kiri
function posisiGrid(indeks, kolom) {
  const baris = Math.floor(indeks / kolom)
  const urut = indeks % kolom
  const arah = baris % 2 === 0 ? 1 : -1
  return { baris, arah, kolomGrid: arah > 0 ? urut : kolom - 1 - urut }
}

// Garis siku dengan sudut membulat
function jalurBulat(titik, r = RADIUS) {
  let d = `M${titik[0].x},${titik[0].y}`
  for (let i = 1; i < titik.length - 1; i++) {
    const [a, b, c] = [titik[i - 1], titik[i], titik[i + 1]]
    const r1 = Math.min(r, Math.hypot(b.x - a.x, b.y - a.y) / 2)
    const r2 = Math.min(r, Math.hypot(c.x - b.x, c.y - b.y) / 2)
    const masuk = { x: b.x - Math.sign(b.x - a.x) * r1, y: b.y - Math.sign(b.y - a.y) * r1 }
    const keluar = { x: b.x + Math.sign(c.x - b.x) * r2, y: b.y + Math.sign(c.y - b.y) * r2 }
    d += ` L${masuk.x},${masuk.y} Q${b.x},${b.y} ${keluar.x},${keluar.y}`
  }
  const akhir = titik.at(-1)
  return `${d} L${akhir.x},${akhir.y}`
}

// Titik chevron di sepanjang garis siku, menjauhi sudut dan penanda node
function titikPanah(titik, awalJarak, lewatiAwal) {
  const hasil = []
  let jarak = awalJarak
  titik.slice(1).forEach((b, i) => {
    const a = titik[i]
    const panjang = Math.hypot(b.x - a.x, b.y - a.y)
    const sudut = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    const mulai = i === 0 ? lewatiAwal : RADIUS
    const selesai = panjang - (i === titik.length - 2 ? RADIUS_PENANDA + 8 : RADIUS)
    for (let s = mulai + 10; s <= selesai; s += JARAK_PANAH) {
      const t = s / panjang
      hasil.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, sudut, jarak: jarak + s })
    }
    jarak += panjang
  })
  return hasil
}

// Susun segmen jalur ke setiap node, termasuk cabang ke aplikasi pesan
function susunSegmen(pos, kolom, lebar) {
  const segmen = []
  let total = 0
  for (let i = 1; i < URUTAN.length - 1; i++) {
    const [a, b] = [pos[URUTAN[i - 1]], pos[URUTAN[i]]]
    let titik
    if (kolom === 1 || Math.abs(a.y - b.y) < 2) titik = [a, b]
    else {
      const sisi = posisiGrid(i - 1, kolom).arah > 0 ? lebar - TEPI_BELOKAN : TEPI_BELOKAN
      titik = [a, { x: sisi, y: a.y }, { x: sisi, y: b.y }, b]
    }
    segmen.push({ ke: URUTAN[i], titik, awal: total, lewatiAwal: RADIUS_PENANDA + 4 })
    total += titik.slice(1).reduce((n, p, j) => n + Math.hypot(p.x - titik[j].x, p.y - titik[j].y), 0)
  }

  const [s, t] = [pos.situs, pos.pesan]
  let cabang
  if (kolom === 1) {
    const p = { x: s.x, y: s.y - JARAK_CABANG }
    cabang = [p, { x: s.x - LAJUR_CABANG + 10, y: p.y }, { x: s.x - LAJUR_CABANG + 10, y: t.y }, t]
  } else {
    const arah = posisiGrid(URUTAN.indexOf('situs'), kolom).arah
    const p = { x: s.x - arah * JARAK_CABANG, y: s.y }
    cabang = [p, { x: p.x, y: s.y - LAJUR_CABANG }, { x: t.x, y: s.y - LAJUR_CABANG }, t]
  }
  segmen.push({ ke: 'pesan', titik: cabang, awal: total - JARAK_CABANG, lewatiAwal: 4 })
  return segmen
}

// Isi satu node: nama tahap, status, jam, angka kunci; node sumber memuat chip status tiap sumber
function IsiNode({ tahap, sumber }) {
  const info = TAHAP_SIKLUS[tahap.kode]
  return (
    <>
      <span className="rute-nama">{info.nama}</span>
      <span className="rute-status">
        <TeksStatus status={tahap.status} />
        <span className="teks-sekunder">{jamDari(tahap.waktu)}</span>
      </span>
      {tahap.kode === 'sumber' && sumber ? (
        <ul className="rute-chip-daftar" aria-label="Status tiap sumber">
          {sumber.map((s) => {
            const [label, nada, Ikon] = infoStatus(s.status)
            return (
              <li key={s.sumber} className={`rute-chip status-${nada}`} title={`${LABEL_SUMBER[s.sumber]}: ${label}`}>
                <Ikon size={14} aria-hidden="true" />
                {LABEL_SUMBER_PENDEK[s.sumber]}
                <span className="sr-only">: {label}</span>
              </li>
            )
          })}
        </ul>
      ) : (
        <span className="rute-angka">
          <span className="angka-utama">{tahap.angka}</span>
          <span className="teks-sekunder">{tahap.keterangan}</span>
        </span>
      )}
    </>
  )
}

// Diagram alur siklus harian bergaya roadmap: jalur berkelok bersambung dengan node tahap dan chevron yang mengalir
export default function RuteSiklus({ siklus, sumber, memuat }) {
  const wadahRef = useRef(null)
  const [lebar, setLebar] = useState(0)
  const [ukur, setUkur] = useState(null)
  const kolom = kolomUntuk(lebar)

  // Ukur pusat penanda tiap node relatif terhadap wadah; diulang saat ukuran wadah atau jumlah kolom berubah
  useLayoutEffect(() => {
    const wadah = wadahRef.current
    if (!wadah) return
    const ukurPenanda = () => {
      const kotak = wadah.getBoundingClientRect()
      const pos = {}
      wadah.querySelectorAll('[data-penanda]').forEach((el) => {
        const r = el.getBoundingClientRect()
        pos[el.dataset.penanda] = { x: r.left - kotak.left + r.width / 2, y: r.top - kotak.top + r.height / 2 }
      })
      setLebar(wadah.clientWidth)
      setUkur({ pos, lebar: wadah.clientWidth, tinggi: wadah.clientHeight })
    }
    ukurPenanda()
    const amati = new ResizeObserver(ukurPenanda)
    amati.observe(wadah)
    return () => amati.disconnect()
  }, [memuat, kolom])

  if (memuat) {
    return (
      <div className="rute rute-k4" aria-hidden="true">
        <ol className="rute-daftar">
          {URUTAN.map((k) => (
            <li key={k} className="rute-item">
              <Skeleton width={36} height={36} radius={999} className="rute-penanda-kerangka" />
              <Skeleton height={136} radius={18} />
            </li>
          ))}
        </ol>
      </div>
    )
  }

  const perKode = Object.fromEntries(siklus.tahap.map((t) => [t.kode, t]))
  const lengkap = ukur && URUTAN.every((k) => ukur.pos[k])
  const segmen = lengkap ? susunSegmen(ukur.pos, kolom, ukur.lebar) : []

  return (
    <div ref={wadahRef} className={`rute rute-k${kolom}`}>
      {lengkap && (
        <svg className="rute-jalur" width={ukur.lebar} height={ukur.tinggi} aria-hidden="true">
          {segmen.map((s) => (
            <path key={`jalur-${s.ke}`} d={jalurBulat(s.titik)} className={`rute-lintasan jalur-${infoStatus(perKode[s.ke].status)[1]}`} />
          ))}
          {segmen.map((s) => (
            <g key={`panah-${s.ke}`} className={`rute-panah jalur-${infoStatus(perKode[s.ke].status)[1]}`}>
              {titikPanah(s.titik, s.awal, s.lewatiAwal).map((p) => (
                <path
                  key={`${p.x}-${p.y}`}
                  d="M-3,-4.5 L2,0 L-3,4.5"
                  transform={`translate(${p.x} ${p.y}) rotate(${p.sudut})`}
                  style={{ animationDelay: `${((p.jarak / 110) % 1.8).toFixed(2)}s` }}
                />
              ))}
            </g>
          ))}
        </svg>
      )}
      <ol className="rute-daftar">
        {URUTAN.map((kode, i) => {
          const tahap = perKode[kode]
          const { baris, kolomGrid } = posisiGrid(i, kolom)
          const [label, nada, Ikon] = infoStatus(tahap.status)
          const ujung = kode === 'situs' || kode === 'pesan'
          return (
            <li key={kode} className={`rute-item ${ujung ? 'rute-ujung' : ''}`} style={kolom > 1 ? { gridRow: baris + 1, gridColumn: kolomGrid + 1 } : undefined}>
              <Link to={TAHAP_SIKLUS[kode].ke} className={`rute-node status-${nada}`} aria-label={`${TAHAP_SIKLUS[kode].nama}: ${label}. Buka halaman terkait`}>
                <span className="rute-penanda" data-penanda={kode}>
                  <Ikon size={18} aria-hidden="true" />
                </span>
                <span className="rute-kartu">
                  <IsiNode tahap={tahap} sumber={sumber} />
                </span>
              </Link>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
