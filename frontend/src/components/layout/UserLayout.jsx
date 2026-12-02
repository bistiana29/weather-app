import { ArrowLeft, LogOut } from 'lucide-react'
import { motion, useMotionValueEvent, useScroll } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import { urlPeta } from '../../lib/kategori'
import { hariIniWib, tambahHari } from '../../lib/tanggal'
import Pesan from '../ui/Alert'
import Button from '../ui/Button'
import PemilihBahasa from '../ui/LanguageSwitcher'
import NavbarAtas from './Navbar'
import '../../styles/components/layout.css'

const BASE = import.meta.env.BASE_URL

// Ambang gulir dengan histeresis agar subjudul tidak berkedip di sekitar batas
const GULIR_SUSUT = 24
const GULIR_BUKA = 4

// Layout akun pengguna tanpa sidebar: navbar atas penuh dan wadah konten terpusat
export default function UserLayout() {
  const { t } = useTranslation()
  const { keluar } = useAuth()
  const navigate = useNavigate()
  const lokasi = useLocation()
  const besok = tambahHari(hariIniWib(), 1)
  const [diAtas, setDiAtas] = useState(() => window.scrollY < GULIR_SUSUT)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (y) => setDiAtas((lama) => (lama ? y < GULIR_SUSUT : y < GULIR_BUKA)))

  function tanganiKeluar() {
    keluar()
    navigate('/')
  }

  return (
    <div className="layout-pengguna">
      <a href="#konten" className="lewati">{t('umum.lewatiKonten')}</a>
      <NavbarAtas
        className={`navbar-pengguna ${diAtas ? '' : 'menyusut'}`}
        kiri={
          <Link to="/" className="navbar-pengguna-merek" aria-label={t('landingBaru.merekLabel')}>
            <img src={`${BASE}WordmarkOg.svg`} alt="" width="128" height="38" />
          </Link>
        }
        tengah={
          <div className="navbar-pengguna-teks">
            <h1 title={t('pengaturan.judul')}>{t('pengaturan.judul')}</h1>
            <div className="navbar-pengguna-sub" aria-hidden={!diAtas}>
              <p>{t('pengaturan.subjudul')}</p>
            </div>
          </div>
        }
        kanan={
          <div className="navbar-kanan navbar-pengguna-aksi">
            <Button
              as={Link}
              to={urlPeta({ date: besok })}
              ukuran="kecil"
              variant="sekunder"
              ikon={ArrowLeft}
              className="navbar-pengguna-peta"
              aria-label={t('umum.nav.petaRisiko')}
              title={t('umum.nav.petaRisiko')}
            >
              <span className="navbar-pengguna-label">{t('umum.nav.petaRisiko')}</span>
            </Button>
            <Button
              ukuran="kecil"
              variant="hantu"
              ikon={LogOut}
              className="navbar-pengguna-keluar"
              aria-label={t('umum.nav.keluar')}
              title={t('umum.nav.keluar')}
              onClick={tanganiKeluar}
            >
              <span className="navbar-pengguna-label">{t('umum.nav.keluar')}</span>
            </Button>
            <PemilihBahasa />
          </div>
        }
      />
      <motion.main
        key={lokasi.pathname}
        id="konten"
        tabIndex={-1}
        className="layout-pengguna-main"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {lokasi.state?.pesan && (
          <div className="layout-pesan">
            <Pesan nada="galat">{t(lokasi.state.pesan)}</Pesan>
          </div>
        )}
        <Outlet />
      </motion.main>
    </div>
  )
}
