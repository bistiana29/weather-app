import { useQuery } from '@tanstack/react-query'
import { ScrollText } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { getSiklusHarian, getStatusSumber } from '../../api/admin'
import { BadgeStatus, BarisSkeleton } from '../../components/admin/AdminUI'
import KepalaAdmin from '../../components/admin/AdminHeader'
import { LABEL_SUMBER, TAHAP_SIKLUS } from '../../components/admin/label'
import Card from '../../components/ui/Card'
import Select from '../../components/ui/Select'
import { VARIAN_GRID, VARIAN_KARTU } from '../../lib/theme'
import { formatPanjang } from '../../lib/tanggal'
import '../../styles/pages/Admin.css'

const menit = (jam) => {
  const [h, m] = jam.split(/[:.]/).map(Number)
  return h * 60 + m
}
const teksJam = (jam) => jam.replace(':', '.')

// Susun daftar kejadian kronologis dari setiap segmen siklus dan catatan gagal sumber
function susunKejadian(siklus, sumber = []) {
  if (!siklus) return []
  const pesanSumber = sumber
    .filter((s) => s.pesan)
    .map((s) => `${LABEL_SUMBER[s.sumber]}: ${s.pesan}`)
    .join('; ')
  const daftar = []
  siklus.tahap.forEach((t) => {
    t.segmen.forEach(([mulai, selesai], idx) => {
      const lewat = t.batas ? menit(selesai) - menit(t.batas) : 0
      const catatan =
        t.kode === 'pengambilan' && pesanSumber
          ? pesanSumber
          : lewat > 0
            ? `Melewati batas ${teksJam(t.batas)} (+${lewat} mnt)`
            : t.batas
              ? `Batas ${teksJam(t.batas)} WIB`
              : '–'
      daftar.push({
        id: `${t.kode}-${idx}`,
        tahap: TAHAP_SIKLUS[t.kode]?.nama ?? t.kode,
        waktu: `${teksJam(mulai)}–${teksJam(selesai)} WIB`,
        urut: menit(mulai),
        status: t.status,
        ringkas: `${t.angka} ${t.keterangan}`,
        catatan,
      })
    })
  })
  return daftar.sort((a, b) => b.urut - a.urut)
}

const OPSI_STATUS = [
  { value: 'semua', label: 'Semua status' },
  { value: 'peringatan', label: 'Perlu dicek' },
  { value: 'berhasil', label: 'Berhasil' },
]

// Halaman log kejadian per run siklus harian
export default function Log() {
  const [filterStatus, setFilterStatus] = useState('semua')
  const siklusQ = useQuery({ queryKey: ['admin', 'siklus-harian'], queryFn: getSiklusHarian })
  const sumberQ = useQuery({ queryKey: ['admin', 'status-sumber'], queryFn: getStatusSumber })

  const semuaKejadian = useMemo(() => susunKejadian(siklusQ.data, sumberQ.data), [siklusQ.data, sumberQ.data])
  const kejadian = useMemo(
    () => (filterStatus === 'semua' ? semuaKejadian : semuaKejadian.filter((k) => k.status === filterStatus)),
    [semuaKejadian, filterStatus],
  )
  const memuat = siklusQ.isPending || sumberQ.isPending

  return (
    <div className="admin">
      <KepalaAdmin
        judul="Log"
        deskripsi={siklusQ.data ? `Kejadian tiap tahap pada siklus ${formatPanjang(siklusQ.data.tanggal_run)}.` : 'Kejadian tiap tahap, dikelompokkan per run.'}
      />

      <motion.div className="admin-grid" variants={VARIAN_GRID} initial="awal" animate="tampil">
        <motion.section variants={VARIAN_KARTU} className="span-penuh" aria-labelledby="log-kejadian-judul">
          <Card className="admin-kartu">
            <div className="admin-kartu-kepala">
              <div className="admin-kartu-judul">
                <h2 id="log-kejadian-judul" className="admin-judul-kartu">
                  <ScrollText size={20} aria-hidden="true" />
                  Log kejadian
                </h2>
                <p className="teks-sekunder admin-catatan">Urutan eksekusi dari tahap terbaru beserta status batas waktu.</p>
              </div>
              <div className="admin-filter">
                <Select label="Filter status" sembunyikanLabel value={filterStatus} onValueChange={setFilterStatus} options={OPSI_STATUS} />
              </div>
            </div>

            <div className="gulir-horizontal">
              <table className="tabel">
                <thead>
                  <tr>
                    <th scope="col">Waktu</th>
                    <th scope="col">Tahap</th>
                    <th scope="col">Status</th>
                    <th scope="col">Ringkasan</th>
                    <th scope="col">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {memuat ? (
                    <BarisSkeleton kolom={5} baris={6} />
                  ) : kejadian.length ? (
                    kejadian.map((k) => (
                      <tr key={k.id}>
                        <td className="angka" style={{ textAlign: 'left' }}>{k.waktu}</td>
                        <td>{k.tahap}</td>
                        <td><BadgeStatus status={k.status} /></td>
                        <td>{k.ringkas}</td>
                        <td>{k.catatan}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="teks-sekunder">Tidak ada kejadian untuk filter ini.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.section>
      </motion.div>
    </div>
  )
}
