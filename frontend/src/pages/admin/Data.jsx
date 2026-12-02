import { useQuery } from '@tanstack/react-query'
import { ChevronDown, DatabaseBackup, MapPin, ShieldCheck, Table2, TableProperties } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { getInventarisKolom, getKelengkapanHarian, getKelurahan, getKualitasData, getStasiunBmkg, getStatusSumber } from '../../api/admin'
import DialogBackfill from '../../components/admin/DialogBackfill'
import { BadgeStatus, BarisSkeleton, Istilah, LaciDetail, TeksStatus } from '../../components/admin/ElemenAdmin'
import HeatmapKelengkapan from '../../components/admin/HeatmapKelengkapan'
import KepalaAdmin from '../../components/admin/KepalaAdmin'
import { LABEL_SUMBER, SUMBER_PER_JAM } from '../../components/admin/label'
import Card from '../../components/ui/Card'
import Skeleton from '../../components/ui/Skeleton'
import Tooltip from '../../components/ui/Tooltip'
import { VARIAN_GRID, VARIAN_KARTU } from '../../lib/gaya'
import { formatRingkas, formatWaktuWib } from '../../lib/tanggal'
import '../../styles/pages/Admin.css'

const angka = (n, digit = 2) => Number(n).toLocaleString('id-ID', { maximumFractionDigits: digit })
const tanggalSaja = (iso) => formatWaktuWib(iso).split(' ').slice(0, 3).join(' ')
const tanggalJam = (iso) => formatWaktuWib(iso).replace(' 2026', '')
const LABEL_KUALITAS = { berhasil: 'Lolos', menunggu: 'Antri isi ulang', peringatan: 'Perlu dicek', gagal: 'Gagal' }
const LABEL_KOLOM = { berhasil: 'Lengkap', menunggu: 'Antri isi ulang', peringatan: 'Perlu dicek', gagal: 'Gagal' }

// Bagian halaman dengan kartu, judul ber-ikon, dan isi kanan kepala opsional
function Bagian({ ikon: Ikon, judul, sub, aksi, className = '', children }) {
  return (
    <motion.section variants={VARIAN_KARTU} className={className} aria-label={judul}>
      <Card className="admin-kartu">
        <div className="admin-kartu-kepala">
          <div className="admin-kartu-judul">
            <h2 className="admin-judul-kartu">
              <Ikon size={20} aria-hidden="true" />
              {judul}
            </h2>
            {sub && <p className="teks-sekunder admin-catatan">{sub}</p>}
          </div>
          {aksi}
        </div>
        {children}
      </Card>
    </motion.section>
  )
}

// Detail satu kolom inventaris di dalam laci
function DetailKolom({ k }) {
  const fakta = [
    ['Sumber', LABEL_SUMBER[k.sumber]],
    ['Satuan', k.satuan],
    ['Data mulai', formatWaktuWib(k.data_mulai)],
    ['Data terakhir', formatWaktuWib(k.data_terakhir)],
    ['Jumlah baris', angka(k.jumlah_baris)],
    ['Terisi', angka(k.jumlah_terisi)],
    ['Data kosong (seluruhnya)', `${angka(k.persen_kosong_total)}%`],
    ['Data kosong (28 hari)', `${angka(k.persen_kosong_28_hari, 1)}%`],
    ['Dipakai untuk', k.dipakai_untuk],
    ['Penyimpanan', k.penyimpanan],
  ]
  return (
    <dl className="laci-fakta">
      <div>
        <dt>Status</dt>
        <dd>
          <BadgeStatus status={k.status} label={LABEL_KOLOM[k.status]} />
        </dd>
      </div>
      {fakta.map(([dt, dd]) => (
        <div key={dt}>
          <dt>{dt}</dt>
          <dd>{dd}</dd>
        </div>
      ))}
    </dl>
  )
}

// Satu pemeriksaan kualitas; yang punya rincian bisa dibuka
function BarisKualitas({ k }) {
  const isi = (
    <>
      <TeksStatus status={k.status} label={`${k.judul}: ${k.nilai}`} className="kualitas-teks" />
      <BadgeStatus status={k.status} label={LABEL_KUALITAS[k.status]} />
    </>
  )
  if (!k.rincian.length) return <li className={`kualitas-baris status-${k.status}`}><div className="kualitas-ringkas">{isi}</div></li>
  return (
    <li className={`kualitas-baris status-${k.status}`}>
      <details>
        <summary className="kualitas-ringkas">
          {isi}
          <ChevronDown size={16} aria-hidden="true" className="kualitas-buka" />
        </summary>
        <div className="kualitas-rincian">
          <p className="teks-sekunder">{k.tindakan}.</p>
          <ul>
            {k.rincian.map((r) => (
              <li key={`${r.kolom}-${r.waktu}`}>
                <code>{r.kolom}</code> {r.nilai} · {r.kelurahan} · {tanggalJam(r.waktu)}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </li>
  )
}

const LEBAR = 96
const TINGGI = 28
const ringkasWaktu = (iso) => formatWaktuWib(iso).replace(' 2026', '').replace(' WIB', '')

// Garis kecil jumlah baris per jam 24 jam terakhir; titik merah menandai run gagal
function GarisBaris({ batang }) {
  const maks = Math.max(...batang.map((b) => b.baris), 1)
  const titik = batang.map((b, i) => ({ x: (i / (batang.length - 1)) * LEBAR, y: TINGGI - 2 - (b.baris / maks) * (TINGGI - 4), gagal: b.gagal }))
  const gagal = batang.filter((b) => b.gagal).map((b) => b.jam)
  const total = batang.reduce((n, b) => n + b.baris, 0)
  return (
    <svg
      className="garis-baris"
      viewBox={`-3 -3 ${LEBAR + 6} ${TINGGI + 6}`}
      role="img"
      aria-label={`${angka(total)} baris dalam 24 jam terakhir${gagal.length ? `; run gagal pukul ${gagal.join(', ')}` : ''}`}
    >
      <polyline points={titik.map((t) => `${t.x},${t.y}`).join(' ')} />
      {titik.filter((t) => t.gagal).map((t) => (
        <circle key={t.x} cx={t.x} cy={t.y} r="2.6" />
      ))}
    </svg>
  )
}

// Kartu status pengambilan per jam satu sumber
function KartuSumber({ kode, data, memuat }) {
  const bermasalah = data && data.status !== 'berhasil'
  return (
    <motion.section variants={VARIAN_KARTU} className="span-kecil" aria-label={LABEL_SUMBER[kode]}>
      <Card className={`admin-kartu kartu-sumber ${bermasalah ? 'bermasalah' : ''}`}>
        <div className="kartu-sumber-kepala">
          <h3>{LABEL_SUMBER[kode]}</h3>
          {memuat ? <Skeleton width={88} height={24} radius={999} /> : <BadgeStatus status={data.status} />}
        </div>
        {memuat ? (
          <>
            <Skeleton width="85%" height={14} />
            <Skeleton width="70%" height={14} />
            <Skeleton height={44} radius={10} />
          </>
        ) : (
          <>
            <dl className="kartu-sumber-waktu">
              <div>
                <dt>
                  <Istilah kata="run">Run</Istilah> berhasil
                </dt>
                <dd>{ringkasWaktu(data.run_berhasil_terakhir)}</dd>
              </div>
              <div>
                <dt>Data terbaru</dt>
                <dd>{ringkasWaktu(data.data_terbaru)}</dd>
              </div>
            </dl>
            <div className="kartu-sumber-bawah">
              <div className="kartu-sumber-gagal">
                <span className="kartu-sumber-label">Gagal 24 jam</span>
                {data.pesan ? (
                  <Tooltip label={data.pesan}>
                    <span className="angka-utama ada-gagal" tabIndex={0}>
                      {data.gagal_24_jam}
                      <span className="sr-only">: {data.pesan}</span>
                    </span>
                  </Tooltip>
                ) : (
                  <span className={`angka-utama ${data.gagal_24_jam ? 'ada-gagal' : ''}`}>{data.gagal_24_jam}</span>
                )}
              </div>
              <div className="kartu-sumber-garis">
                <span className="kartu-sumber-label">Baris/jam</span>
                <GarisBaris batang={data.batang} />
              </div>
            </div>
          </>
        )}
      </Card>
    </motion.section>
  )
}

// Halaman Data: pengambilan per jam tiap sumber, kelengkapan, kualitas, titik, dan inventaris kolom
export default function Data() {
  const [dialogIsiUlang, setDialogIsiUlang] = useState(false)
  const [kolomDipilih, setKolomDipilih] = useState(null)
  const sumberQ = useQuery({ queryKey: ['admin', 'status-sumber'], queryFn: getStatusSumber })
  const kelengkapanQ = useQuery({ queryKey: ['admin', 'kelengkapan-harian'], queryFn: getKelengkapanHarian })
  const kualitasQ = useQuery({ queryKey: ['admin', 'kualitas-data'], queryFn: getKualitasData })
  const inventarisQ = useQuery({ queryKey: ['admin', 'inventaris-kolom'], queryFn: getInventarisKolom })
  const kelurahanQ = useQuery({ queryKey: ['admin', 'kelurahan'], queryFn: getKelurahan })
  const stasiunQ = useQuery({ queryKey: ['admin', 'stasiun'], queryFn: getStasiunBmkg })

  const polylabel = kelurahanQ.data?.filter((k) => k.metode_titik === 'polylabel') ?? []
  const centroid = kelurahanQ.data?.filter((k) => k.metode_titik === 'centroid').length ?? 0
  const inventaris = inventarisQ.data?.filter((k) => k.granularitas === 'per_jam') ?? []
  const catatan = kualitasQ.data?.filter((k) => k.status !== 'berhasil').length ?? 0
  const rentang = kelengkapanQ.data && [...new Set(kelengkapanQ.data.map((d) => d.tanggal))]

  return (
    <div className="admin">
      <KepalaAdmin
        judul="Data"
        deskripsi="Pengambilan data per jam 153 kelurahan dari empat sumber otomatis."
        aksi={[{ label: 'Isi ulang data', ikon: DatabaseBackup, onClick: () => setDialogIsiUlang(true) }]}
      />

      <motion.div className="admin-grid" variants={VARIAN_GRID} initial="awal" animate="tampil">
        {SUMBER_PER_JAM.map((kode) => (
          <KartuSumber key={kode} kode={kode} memuat={sumberQ.isPending} data={sumberQ.data?.find((d) => d.sumber === kode)} />
        ))}

        <Bagian
          ikon={Table2}
          judul="Kelengkapan 28 hari terakhir"
          sub={rentang ? `Persen data terisi per kolom dan tanggal (${formatRingkas(rentang[0])} – ${formatRingkas(rentang.at(-1))} 2026). Hari ini dihitung sampai 12.00.` : 'Persen data terisi per kolom dan tanggal.'}
          className="span-penuh"
        >
          <HeatmapKelengkapan data={kelengkapanQ.data} memuat={kelengkapanQ.isPending} />
        </Bagian>

        <Bagian
          ikon={ShieldCheck}
          judul="Kualitas data"
          className="span-dua-pertiga"
          aksi={kualitasQ.data && <BadgeStatus status={catatan ? 'peringatan' : 'berhasil'} label={catatan ? `${catatan} catatan` : 'Semua lolos'} />}
        >
          {kualitasQ.isPending ? (
            <div className="kualitas" aria-hidden="true">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} height={52} radius={14} />
              ))}
            </div>
          ) : (
            <ul className="kualitas">
              {kualitasQ.data.map((k) => (
                <BarisKualitas key={k.kode} k={k} />
              ))}
            </ul>
          )}
        </Bagian>

        <Bagian ikon={MapPin} judul="Titik pengambilan" className="span-sepertiga">
          {kelurahanQ.isPending || stasiunQ.isPending ? (
            <div className="titik" aria-hidden="true">
              <Skeleton height={20} width="80%" />
              <Skeleton height={64} radius={12} />
              <Skeleton height={40} radius={12} />
            </div>
          ) : (
            <div className="titik">
              <p className="titik-ringkas">
                <strong>{kelurahanQ.data.length} kelurahan</strong> · {centroid} <Istilah kata="centroid" /> · {polylabel.length} <Istilah kata="polylabel" />
              </p>
              <div>
                <p className="titik-sub">{polylabel.length} kelurahan polylabel</p>
                <ul className="chip-daftar">
                  {polylabel.map((k) => (
                    <li key={k.kelurahan_id} className="chip" title={`Kecamatan ${k.kecamatan}`}>
                      {k.desa}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="titik-sub">Stasiun validasi BMKG</p>
                <ul className="chip-daftar">
                  {stasiunQ.data.map((s) => (
                    <li key={s.id_wmo} className="chip" title={`WMO ${s.id_wmo}, elevasi ${s.elevasi_m} m`}>
                      {s.nama.replace('Stasiun Meteorologi ', '')}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Bagian>

        <Bagian
          ikon={TableProperties}
          judul="Inventaris kolom"
          sub="Pilih baris untuk membuka rincian kolom di panel samping."
          className="span-penuh"
          aksi={inventarisQ.data && <span className="teks-sekunder admin-catatan">{inventaris.length} kolom aktif</span>}
        >
          <div className="gulir-horizontal">
            <table className="tabel tabel-pilih">
              <thead>
                <tr>
                  <th scope="col">Status</th>
                  <th scope="col">Sumber</th>
                  <th scope="col">Kolom</th>
                  <th scope="col">Data mulai</th>
                  <th scope="col">Data terakhir</th>
                  <th scope="col" className="angka">Kosong 28 hari</th>
                </tr>
              </thead>
              <tbody>
                {inventarisQ.isPending ? (
                  <BarisSkeleton kolom={6} baris={8} />
                ) : (
                  inventaris.map((k) => (
                    <tr key={`${k.sumber}-${k.kolom}`} onClick={() => setKolomDipilih(k)}>
                      <td>
                        <BadgeStatus status={k.status} label={LABEL_KOLOM[k.status]} />
                      </td>
                      <td>{LABEL_SUMBER[k.sumber]}</td>
                      <td>
                        <button type="button" className="tabel-tombol" onClick={() => setKolomDipilih(k)}>
                          {k.kolom} ({k.satuan})<span className="sr-only">, lihat rincian</span>
                        </button>
                      </td>
                      <td>{tanggalSaja(k.data_mulai)}</td>
                      <td>{tanggalSaja(k.data_terakhir)}</td>
                      <td className="angka">{angka(k.persen_kosong_28_hari, 1)}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Bagian>
      </motion.div>

      <DialogBackfill open={dialogIsiUlang} onOpenChange={setDialogIsiUlang} />
      <LaciDetail
        open={!!kolomDipilih}
        onOpenChange={(buka) => !buka && setKolomDipilih(null)}
        judul={kolomDipilih ? `${kolomDipilih.kolom} (${kolomDipilih.satuan})` : ''}
        deskripsi={kolomDipilih && LABEL_SUMBER[kolomDipilih.sumber]}
      >
        {kolomDipilih && <DetailKolom k={kolomDipilih} />}
      </LaciDetail>
    </div>
  )
}
