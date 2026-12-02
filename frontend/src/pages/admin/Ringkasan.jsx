import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Clock3, ListChecks, Route, TriangleAlert } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { getDriftParameter, getIndikator, getKualitasData, getModelRegistry, getNotifikasiLog, getSiklusHarian, getStatusSumber } from '../../api/admin'
import { BadgeStatus, TeksStatus } from '../../components/admin/ElemenAdmin'
import KepalaAdmin from '../../components/admin/KepalaAdmin'
import { LABEL_SUMBER, TAHAP_SIKLUS } from '../../components/admin/label'
import RuteSiklus from '../../components/admin/RuteSiklus'
import Card from '../../components/ui/Card'
import Skeleton from '../../components/ui/Skeleton'
import { VARIAN_GRID, VARIAN_KARTU } from '../../lib/gaya'
import { useFormat } from '../../lib/format'
import { formatPanjang } from '../../lib/tanggal'
import '../../styles/pages/Admin.css'

const BOBOT = { gagal: 0, peringatan: 1, menunggu: 2 }
const angka = (n, digit = 1) => n.toLocaleString('id-ID', { maximumFractionDigits: digit })

// Susun daftar masalah singkat dari status sumber, kualitas data, drift model, kiriman, dan keterlambatan tahap
function susunPerluDicek({ sumber, kualitas, drift, notif, siklus, f }) {
  const daftar = []
  sumber?.filter((s) => s.gagal_24_jam > 0).forEach((s) => {
    daftar.push({ status: 'peringatan', teks: `${LABEL_SUMBER[s.sumber]}: ${s.gagal_24_jam} run gagal dalam 24 jam`, detail: s.pesan, ke: '/admin/data' })
  })
  kualitas?.filter((k) => k.status !== 'berhasil').forEach((k) => {
    daftar.push({ status: k.status, teks: k.judul, detail: `${k.ringkas}. ${k.tindakan}.`, ke: '/admin/data' })
  })
  Object.entries(drift ?? {}).filter(([, ada]) => ada).forEach(([p]) => {
    daftar.push({ status: 'peringatan', teks: `Model ${f.parameterJudul(p).toLowerCase()}: RMSE 7 hari melewati batas drift`, detail: 'Pertimbangkan melatih ulang atau rollback.', ke: '/admin/model' })
  })
  const gagal = notif?.filter((n) => n.status === 'gagal').length ?? 0
  if (gagal) daftar.push({ status: 'peringatan', teks: `Aplikasi pesan: ${gagal} pesan gagal terkirim`, detail: 'Kirim ulang dari halaman Distribusi.', ke: '/admin/distribution' })
  siklus?.tahap.filter((t) => t.batas && menit(t.segmen.at(-1)[1]) > menit(t.batas)).forEach((t) => {
    const selesai = t.segmen.at(-1)[1]
    daftar.push({
      status: 'peringatan',
      teks: `${TAHAP_SIKLUS[t.kode].nama} selesai ${selesai.replace(':', '.')}, lewat ${menit(selesai) - menit(t.batas)} mnt dari batas`,
      detail: 'Lihat urutan kejadian di Log.',
      ke: '/admin/logs',
    })
  })
  return daftar.sort((a, b) => BOBOT[a.status] - BOBOT[b.status])
}

// Satu indikator kecil di baris bawah
function Indikator({ judul, nilai, sub, memuat }) {
  return (
    <motion.div variants={VARIAN_KARTU}>
      <Card className="admin-kartu indikator">
        <p className="indikator-judul">{judul}</p>
        {memuat ? (
          <>
            <Skeleton width="50%" height={28} radius={8} />
            <Skeleton width="80%" height={14} />
          </>
        ) : (
          <>
            <p className="indikator-nilai angka-utama">{nilai}</p>
            <p className="indikator-sub teks-sekunder">{sub}</p>
          </>
        )}
      </Card>
    </motion.div>
  )
}

const MULAI = 10 * 60
const AKHIR = 12 * 60 + 30
const TANDA = ['10.00', '10.30', '11.00', '11.30', '12.00', '12.30']

const menit = (jam) => {
  const [h, m] = jam.split(/[:.]/).map(Number)
  return h * 60 + m
}
const persen = (m) => `${((m - MULAI) / (AKHIR - MULAI)) * 100}%`
const teksJam = (jam) => jam.replace(':', '.')

// Linimasa tahap siklus hari ini (10.00–12.30): batang waktu, batas tiap tahap, dan keterlambatan
function LinimasaSiklus({ tahap, memuat }) {
  if (memuat) {
    return (
      <div className="linimasa" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} height={28} radius={8} />
        ))}
      </div>
    )
  }

  const baris = tahap.filter((t) => t.segmen.length)
  return (
    <div className="linimasa">
      <div className="linimasa-sumbu" aria-hidden="true">
        {TANDA.map((t) => (
          <span key={t} style={{ left: persen(menit(t)) }}>{t}</span>
        ))}
      </div>
      <ul className="linimasa-daftar">
        {baris.map((t) => {
          const selesai = t.segmen.at(-1)[1]
          const lewat = menit(selesai) - menit(t.batas)
          return (
            <li key={t.kode} className="linimasa-baris">
              <span className="linimasa-nama">
                <TeksStatus status={t.status} label={TAHAP_SIKLUS[t.kode].nama} />
              </span>
              <span className="linimasa-lajur">
                {TANDA.map((j) => (
                  <i key={j} className="linimasa-grid" style={{ left: persen(menit(j)) }} aria-hidden="true" />
                ))}
                {t.segmen.map(([a, b]) => {
                  const batasM = menit(t.batas)
                  const [ma, mb] = [menit(a), menit(b)]
                  const tepat = Math.min(mb, batasM)
                  return (
                    <span key={a}>
                      {tepat > ma && <i className="linimasa-batang" style={{ left: persen(ma), width: `calc(${persen(tepat)} - ${persen(ma)} + 4px)` }} aria-hidden="true" />}
                      {mb > batasM && <i className="linimasa-batang terlambat" style={{ left: persen(Math.max(ma, batasM)), width: `calc(${persen(mb)} - ${persen(Math.max(ma, batasM))} + 4px)` }} aria-hidden="true" />}
                    </span>
                  )
                })}
                <i className="linimasa-batas" style={{ left: persen(menit(t.batas)) }} title={`Batas ${teksJam(t.batas)}`} aria-hidden="true" />
              </span>
              <span className={`linimasa-selesai ${lewat > 0 ? 'terlambat' : ''}`}>
                {lewat > 0 && <TriangleAlert size={14} aria-hidden="true" />}
                {teksJam(selesai)}
                <span className="linimasa-selisih">{lewat > 0 ? `lewat ${lewat} mnt` : `batas ${teksJam(t.batas)}`}</span>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="linimasa-legenda teks-sekunder">
        <span><i className="linimasa-batang" aria-hidden="true" />Waktu berjalan</span>
        <span><i className="linimasa-batang terlambat" aria-hidden="true" />Melewati batas</span>
        <span><i className="linimasa-batas-legenda" aria-hidden="true" />Batas selesai</span>
      </p>
    </div>
  )
}

// Ringkasan siklus harian: berhasil sampai ujung atau tidak, dan macet di mana
export default function Ringkasan() {
  const f = useFormat()
  const siklusQ = useQuery({ queryKey: ['admin', 'siklus-harian'], queryFn: getSiklusHarian })
  const sumberQ = useQuery({ queryKey: ['admin', 'status-sumber'], queryFn: getStatusSumber })
  const kualitasQ = useQuery({ queryKey: ['admin', 'kualitas-data'], queryFn: getKualitasData })
  const driftQ = useQuery({ queryKey: ['admin', 'drift'], queryFn: getDriftParameter })
  const notifQ = useQuery({ queryKey: ['admin', 'notifikasi-log'], queryFn: getNotifikasiLog })
  const registryQ = useQuery({ queryKey: ['admin', 'model-registry'], queryFn: getModelRegistry })
  const indikatorQ = useQuery({ queryKey: ['admin', 'indikator'], queryFn: getIndikator })

  const siklus = siklusQ.data
  const bermasalah = siklus?.tahap.filter((t) => t.kode !== 'sumber' && t.status !== 'berhasil') ?? []
  const adaGagal = bermasalah.some((t) => t.status === 'gagal')
  const statusUmum = siklus && (
    <BadgeStatus
      status={bermasalah.length ? (adaGagal ? 'gagal' : 'peringatan') : 'berhasil'}
      label={bermasalah.length ? `${bermasalah.length} tahap ${adaGagal ? 'gagal' : 'perlu dicek'}` : 'Semua tahap berhasil'}
    />
  )

  const memuatDicek = [siklusQ, sumberQ, kualitasQ, driftQ, notifQ].some((q) => q.isPending)
  const perluDicek = susunPerluDicek({ sumber: sumberQ.data, kualitas: kualitasQ.data, drift: driftQ.data, notif: notifQ.data, siklus, f })
  const aktif = registryQ.data?.filter((m) => m.tahap === 'production') ?? []
  const jumlahJenis = (jenis) => aktif.filter((m) => m.jenis_model === jenis).length
  const terkirim = notifQ.data?.filter((n) => n.status === 'terkirim').length ?? 0

  return (
    <div className="admin">
      <KepalaAdmin judul="Ringkasan" deskripsi={siklus ? `Siklus harian ${formatPanjang(siklus.tanggal_run)}` : 'Siklus harian'} status={statusUmum} />

      <motion.div className="admin-grid" variants={VARIAN_GRID} initial="awal" animate="tampil">
        <motion.section variants={VARIAN_KARTU} className="span-penuh" aria-labelledby="rute-judul">
          <Card className="admin-kartu">
            <div className="admin-kartu-kepala">
              <h2 id="rute-judul" className="admin-judul-kartu">
                <Route size={20} aria-hidden="true" />
                Alur siklus hari ini
              </h2>
              {siklus && <p className="teks-sekunder admin-catatan">Prediksi untuk {formatPanjang(siklus.tanggal_prakiraan)}, 00.00–23.59 WIB. Pilih tahap untuk melihat rinciannya.</p>}
            </div>
            <RuteSiklus siklus={siklus} sumber={sumberQ.data} memuat={siklusQ.isPending || sumberQ.isPending} />
          </Card>
        </motion.section>

        <div className="span-tujuh kolom-kiri">
          <motion.section variants={VARIAN_KARTU} className="kolom-linimasa" aria-labelledby="linimasa-judul">
            <Card className="admin-kartu">
              <h2 id="linimasa-judul" className="admin-judul-kartu">
                <Clock3 size={20} aria-hidden="true" />
                Linimasa hari ini
              </h2>
              <LinimasaSiklus tahap={siklus?.tahap} memuat={siklusQ.isPending} />
            </Card>
          </motion.section>
          <div className="indikator-grid">
            <Indikator
              judul="Kelengkapan data 7 hari"
              memuat={indikatorQ.isPending}
              nilai={indikatorQ.data && `${angka(indikatorQ.data.kelengkapan_7_hari)}%`}
              sub={indikatorQ.data && `Jam terisi, ${indikatorQ.data.jumlah_kolom} kolom × 153 kelurahan`}
            />
            <Indikator
              judul="Model aktif"
              memuat={registryQ.isPending}
              nilai={`${aktif.length} dari 4`}
              sub={`${jumlahJenis('ARIMAX')} ARIMAX, ${jumlahJenis('LSTM')} LSTM`}
            />
            <Indikator
              judul="Pengguna peringatan"
              memuat={indikatorQ.isPending || notifQ.isPending}
              nilai={indikatorQ.data && angka(indikatorQ.data.pengguna_aktif, 0)}
              sub={`${terkirim} menerima pesan hari ini`}
            />
            <Indikator
              judul="Uptime API 30 hari"
              memuat={indikatorQ.isPending}
              nilai={indikatorQ.data && `${angka(indikatorQ.data.uptime_api_30_hari)}%`}
              sub="Situs web dan API publik"
            />
          </div>
        </div>

        <motion.section variants={VARIAN_KARTU} className="span-lima kolom-dicek" aria-labelledby="dicek-judul">
          <Card className="admin-kartu">
            <h2 id="dicek-judul" className="admin-judul-kartu">
              <ListChecks size={20} aria-hidden="true" />
              Perlu dicek
            </h2>
            {memuatDicek ? (
              <div className="dicek" aria-hidden="true">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} height={58} radius={14} />
                ))}
              </div>
            ) : perluDicek.length ? (
              <ul className="dicek">
                {perluDicek.map((p) => (
                  <li key={p.teks}>
                    <Link to={p.ke} className="dicek-item">
                      <span className="dicek-teks">
                        <TeksStatus status={p.status} label={p.teks} />
                        <span className="teks-sekunder">{p.detail}</span>
                      </span>
                      <ChevronRight size={18} aria-hidden="true" className="dicek-panah" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dicek-kosong">
                <TeksStatus status="berhasil" label="Tidak ada yang perlu dicek. Semua tahap selesai tepat waktu." />
              </p>
            )}
          </Card>
        </motion.section>
      </motion.div>
    </div>
  )
}
