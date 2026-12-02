import { LogOut, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import { tautanAkun } from '../../lib/navigasi'
import { useKelurahan, useStatusPeta } from '../../lib/mapState'
import { MEDIA, useMediaQuery } from '../../lib/useMediaQuery'
import PilihParameter from '../map/ParameterPicker'
import Button from '../ui/Button'
import DatePicker from '../ui/DatePicker'
import PemilihBahasa from '../ui/LanguageSwitcher'
import SearchInput from '../ui/SearchInput'
import NavbarAtas from './Navbar'
import '../../styles/components/site.css'

const BASE = import.meta.env.BASE_URL

// Navbar khusus Peta Risiko: wordmark, cari kelurahan, parameter, tanggal, bahasa, akun; di mobile cukup wordmark, tombol cari, dan bahasa
export default function HeaderPeta() {
  const { t } = useTranslation()
  const { pengguna, keluar } = useAuth()
  const navigate = useNavigate()
  const mobile = useMediaQuery(MEDIA.mobile)
  const status = useStatusPeta()
  const { itemCari } = useKelurahan()
  const [cariTerbuka, setCariTerbuka] = useState(false)
  const akun = tautanAkun(pengguna)

  function tanganiKeluar() {
    keluar()
    navigate('/')
  }

  // Panel cari mobile tertutup dengan Escape
  useEffect(() => {
    if (!cariTerbuka) return
    const tutup = (e) => e.key === 'Escape' && setCariTerbuka(false)
    window.addEventListener('keydown', tutup)
    return () => window.removeEventListener('keydown', tutup)
  }, [cariTerbuka])

  const cari = (autoFocus) => (
    <SearchInput
      items={itemCari}
      onSelect={(item) => {
        status.pilihKelurahan(item.value)
        setCariTerbuka(false)
      }}
      placeholder={t('peta.cariPlaceholder')}
      label={t('peta.cariLabel')}
      autoFocus={autoFocus}
      className="peta-navbar-cari"
    />
  )

  return (
    <NavbarAtas
      className="lb-navbar peta-navbar"
      kiri={
        <Link to="/" className="lb-merek" aria-label={t('landingBaru.merekLabel')}>
          <img src={`${BASE}WordmarkOg.svg`} alt="" width="128" height="38" />
        </Link>
      }
      tengah={
        !mobile && (
          <div className="peta-navbar-kontrol">
            {cari(false)}
            <PilihParameter dipilih={status.params} onUbah={status.gantiParams} />
            <DatePicker
              value={status.tgl}
              onChange={status.gantiTanggal}
              min={status.tglMin}
              max={status.tglMaks}
              label={t('peta.tanggalPrediksi')}
              denganHari
            />
          </div>
        )
      }
      kanan={
        <div className="navbar-kanan peta-navbar-kanan">
          {mobile && (
            <button
              type="button"
              className="tombol-ikon"
              aria-expanded={cariTerbuka}
              aria-controls="peta-cari-mobile"
              aria-label={t(cariTerbuka ? 'peta.navbar.tutupCari' : 'peta.cariLabel')}
              onClick={() => setCariTerbuka((v) => !v)}
            >
              {cariTerbuka ? <X size={22} aria-hidden="true" /> : <Search size={22} aria-hidden="true" />}
            </button>
          )}
          <PemilihBahasa />
          {!mobile &&
            (pengguna ? (
              <>
                <NavLink to={akun.to} className="navbar-tautan">
                  {t(akun.label)}
                </NavLink>
                <Button
                  ukuran="kecil"
                  variant="hantu"
                  ikon={LogOut}
                  className="peta-navbar-keluar"
                  onClick={tanganiKeluar}
                >
                  {t('umum.nav.keluar')}
                </Button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="navbar-tautan">
                  {t('umum.nav.masuk')}
                </NavLink>
                <Button as={Link} to="/register" ukuran="kecil">
                  {t('umum.nav.daftar')}
                </Button>
              </>
            ))}
          {mobile && cariTerbuka && (
            <div id="peta-cari-mobile" className="peta-cari-mobile" role="search">
              {cari(true)}
            </div>
          )}
        </div>
      }
    />
  )
}
