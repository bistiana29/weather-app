import { useState } from 'react'
import { mintaIsiUlang } from '../../api/admin'
import Button from '../ui/Button'
import Checkbox from '../ui/Checkbox'
import DatePicker from '../ui/DatePicker'
import Dialog, { DialogClose } from '../ui/Dialog'
import Pesan from '../ui/Alert'
import { LABEL_SUMBER, SUMBER_PER_JAM } from './label'
import '../../styles/pages/Admin.css'

const TANGGAL_MIN = '2022-01-01'
const TANGGAL_MAKS = '2026-12-02'

// Dialog meminta isi ulang data per jam untuk sumber dan rentang tanggal tertentu
export default function DialogBackfill({ open, onOpenChange }) {
  const [sumber, setSumber] = useState(() => Object.fromEntries(SUMBER_PER_JAM.map((s) => [s, true])))
  const [mulai, setMulai] = useState('2026-11-26')
  const [akhir, setAkhir] = useState(TANGGAL_MAKS)
  const [galat, setGalat] = useState('')
  const [terkirim, setTerkirim] = useState(false)
  const [memproses, setMemproses] = useState(false)
  const dipilih = Object.keys(sumber).filter((s) => sumber[s])

  function ubahTerbuka(buka) {
    if (!buka) {
      setGalat('')
      setTerkirim(false)
    }
    onOpenChange(buka)
  }

  async function kirim(e) {
    e.preventDefault()
    if (!dipilih.length) return setGalat('Pilih minimal satu sumber')
    if (mulai > akhir) return setGalat('Tanggal mulai harus sama dengan atau sebelum tanggal akhir')
    setGalat('')
    setMemproses(true)
    try {
      await mintaIsiUlang({ sumber: dipilih, mulai, akhir })
      setTerkirim(true)
    } catch (err) {
      setGalat(err.message)
    } finally {
      setMemproses(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={ubahTerbuka}
      judul="Isi ulang data"
      deskripsi="Mengambil ulang data per jam 153 kelurahan untuk rentang yang dipilih. Isi ulang memakai kuota Open-Meteo yang sama dengan pengambilan terjadwal."
    >
      {galat && <Pesan nada="galat">{galat}</Pesan>}
      {terkirim ? (
        <>
          <Pesan>Permintaan diterima. Isi ulang dimulai setelah run terjadwal berikutnya (13.07 WIB).</Pesan>
          <div className="dialog-aksi">
            <DialogClose asChild>
              <Button>Tutup</Button>
            </DialogClose>
          </div>
        </>
      ) : (
        <form className="dialog-form" onSubmit={kirim} noValidate>
          <fieldset className="backfill-sumber">
            <legend className="field-label">Sumber</legend>
            {SUMBER_PER_JAM.map((kode) => (
              <Checkbox key={kode} checked={sumber[kode]} onCheckedChange={(v) => setSumber((s) => ({ ...s, [kode]: v }))}>
                {LABEL_SUMBER[kode]}
              </Checkbox>
            ))}
          </fieldset>
          <div className="backfill-rentang">
            <div className="field">
              <span className="field-label">Mulai</span>
              <DatePicker value={mulai} onChange={setMulai} min={TANGGAL_MIN} max={TANGGAL_MAKS} label="Tanggal mulai isi ulang" />
            </div>
            <div className="field">
              <span className="field-label">Akhir</span>
              <DatePicker value={akhir} onChange={setAkhir} min={TANGGAL_MIN} max={TANGGAL_MAKS} label="Tanggal akhir isi ulang" />
            </div>
          </div>
          <p className="teks-sekunder backfill-catatan">Data tersedia mulai 1 Jan 2022 sampai hari ini. Rentang di bawah 120 hari juga diperbarui otomatis setiap 03.33 WIB.</p>
          <div className="dialog-aksi">
            <DialogClose asChild>
              <Button variant="sekunder">Batal</Button>
            </DialogClose>
            <Button type="submit" disabled={memproses}>
              {memproses ? 'Mengirim…' : 'Isi ulang data'}
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
