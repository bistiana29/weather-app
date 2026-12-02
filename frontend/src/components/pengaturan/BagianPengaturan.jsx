import { useQuery } from '@tanstack/react-query'
import { BellOff, MapPinned, MessageSquareText } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { teksGalat } from '../../api/client'
import { hapusAkun, ubahPassword } from '../../api/pengguna'
import { getRisiko } from '../../api/publik'
import { susunPesan } from '../../lib/pesanWa'
import { cekPassword, PANJANG_PASSWORD_MIN } from '../../lib/validasi'
import PesanWA, { PesanWASkeleton } from '../PesanWA'
import Button from '../ui/Button'
import Dialog, { DialogClose } from '../ui/Dialog'
import Pesan from '../ui/Pesan'
import TextField from '../ui/TextField'
import '../../styles/components/pengaturan.css'

// Dialog konfirmasi hapus akun permanen (wajib mengetik kata konfirmasi sesuai bahasa aktif)
export function DialogHapusAkun({ open, onOpenChange, onTerhapus }) {
  const { t } = useTranslation()
  const [konfirmasi, setKonfirmasi] = useState('')
  const [galatServer, setGalatServer] = useState(null)
  const [memproses, setMemproses] = useState(false)
  const kata = t('pengaturan.hapus.kata')
  const cocok = konfirmasi.trim().toUpperCase() === kata

  function ubahTerbuka(buka) {
    if (!buka) {
      setKonfirmasi('')
      setGalatServer(null)
    }
    onOpenChange(buka)
  }

  async function kirim(e) {
    e.preventDefault()
    if (!cocok) return
    setMemproses(true)
    setGalatServer(null)
    try {
      await hapusAkun()
      onTerhapus()
    } catch (err) {
      setGalatServer(err)
      setMemproses(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={ubahTerbuka} judul={t('pengaturan.hapus.dialogJudul')} deskripsi={t('pengaturan.hapus.dialogTeks')}>
      {galatServer && <Pesan nada="galat">{teksGalat(t, galatServer)}</Pesan>}
      <form className="dialog-form" onSubmit={kirim} noValidate>
        <TextField
          label={t('pengaturan.hapus.ketik', { kata })}
          autoComplete="off"
          value={konfirmasi}
          onChange={(e) => setKonfirmasi(e.target.value)}
        />
        <div className="dialog-aksi">
          <DialogClose asChild>
            <Button variant="sekunder">{t('umum.batal')}</Button>
          </DialogClose>
          <Button type="submit" variant="bahaya" disabled={!cocok || memproses}>
            {memproses ? t('pengaturan.hapus.menghapus') : t('pengaturan.hapus.judul')}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

const ISIAN_KOSONG = { lama: '', baru: '', ulangi: '' }

// Dialog ubah password dengan password lama sebagai konfirmasi
export function DialogUbahPassword({ open, onOpenChange, onBerhasil }) {
  const { t } = useTranslation()
  const [isian, setIsian] = useState(ISIAN_KOSONG)
  const [galat, setGalat] = useState({})
  const [galatServer, setGalatServer] = useState(null)
  const [memproses, setMemproses] = useState(false)

  const ubah = (kunci) => (e) => setIsian((v) => ({ ...v, [kunci]: e.target.value }))
  const pesan = (kunci) => galat[kunci] && t(galat[kunci], { n: PANJANG_PASSWORD_MIN })

  function ubahTerbuka(buka) {
    if (!buka) {
      setIsian(ISIAN_KOSONG)
      setGalat({})
      setGalatServer(null)
    }
    onOpenChange(buka)
  }

  async function kirim(e) {
    e.preventDefault()
    const hasil = {}
    if (!isian.lama) hasil.lama = 'validasi.passwordLamaWajib'
    const galatBaru = cekPassword(isian.baru)
    if (galatBaru) hasil.baru = `validasi.${galatBaru}`
    else if (isian.baru === isian.lama) hasil.baru = 'validasi.passwordHarusBeda'
    if (isian.ulangi !== isian.baru) hasil.ulangi = 'validasi.passwordTidakSama'
    setGalat(hasil)
    setGalatServer(null)
    if (Object.keys(hasil).length) return
    setMemproses(true)
    try {
      await ubahPassword(isian.lama, isian.baru)
      ubahTerbuka(false)
      onBerhasil()
    } catch (err) {
      setGalatServer(err)
    } finally {
      setMemproses(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={ubahTerbuka} judul={t('pengaturan.password.judul')}>
      {galatServer && <Pesan nada="galat">{teksGalat(t, galatServer)}</Pesan>}
      <form className="dialog-form" onSubmit={kirim} noValidate>
        <TextField
          label={t('pengaturan.password.lama')}
          type="password"
          autoComplete="current-password"
          value={isian.lama}
          onChange={ubah('lama')}
          galat={pesan('lama')}
        />
        <TextField
          label={t('pengaturan.password.baru')}
          type="password"
          autoComplete="new-password"
          value={isian.baru}
          onChange={ubah('baru')}
          galat={pesan('baru')}
          bantuan={t('auth.passwordBantuan', { n: PANJANG_PASSWORD_MIN })}
        />
        <TextField
          label={t('pengaturan.password.ulangi')}
          type="password"
          autoComplete="new-password"
          value={isian.ulangi}
          onChange={ubah('ulangi')}
          galat={pesan('ulangi')}
        />
        <div className="dialog-aksi">
          <DialogClose asChild>
            <Button variant="sekunder">{t('umum.batal')}</Button>
          </DialogClose>
          <Button type="submit" disabled={memproses}>
            {memproses ? t('auth.reset.menyimpan') : t('pengaturan.password.tombol')}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

// Pratinjau pesan peringatan WA berdasarkan pilihan saat ini (belum tentu tersimpan)
export function SimulasiPesan({ memuatPengaturan, aktif, pantauan, indeksKelurahan, tgl }) {
  const { t, i18n } = useTranslation()
  const risikoQuery = useQuery({ queryKey: ['risiko', tgl], queryFn: () => getRisiko(tgl) })
  const memuat = memuatPengaturan || risikoQuery.isPending || !Object.keys(indeksKelurahan).length
  const pesan = memuat || !pantauan.length ? null : susunPesan(risikoQuery.data, pantauan, indeksKelurahan, tgl)

  return (
    <section className="simulasi" aria-labelledby="simulasi-judul" aria-busy={memuat}>
      <div className="simulasi-kepala">
        <h2 id="simulasi-judul">
          <MessageSquareText size={20} aria-hidden="true" />
          {t('pengaturan.simulasi.judul')}
        </h2>
      </div>
      <p className="teks-sekunder simulasi-catatan">{t('pengaturan.simulasi.catatan')}</p>
      {i18n.language !== 'id' && <p className="teks-sekunder simulasi-catatan">{t('landing.wa.catatanBahasa')}</p>}

      <div className="simulasi-layar">
        {memuatPengaturan && <PesanWASkeleton />}
        {!memuatPengaturan && !aktif && (
          <p className="simulasi-kosong">
            <BellOff size={20} aria-hidden="true" />
            {t('pengaturan.simulasi.nonaktif')}
          </p>
        )}
        {!memuatPengaturan && aktif && !pantauan.length && (
          <p className="simulasi-kosong">
            <MapPinned size={20} aria-hidden="true" />
            {t('pengaturan.simulasi.kosong')}
          </p>
        )}
        {!memuatPengaturan && aktif && pantauan.length > 0 && memuat && <PesanWASkeleton />}
        {aktif && pesan && <PesanWA pesan={pesan} tgl={tgl} />}
      </div>
    </section>
  )
}
