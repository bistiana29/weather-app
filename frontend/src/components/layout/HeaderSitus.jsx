import { ArrowRight, Menu, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../../lib/auth'
import { urlPeta } from '../../lib/kategori'
import { MENU_SITUS, tautanAkun, useBagianAktif } from '../../lib/navigasi'
import { hariIniWib, tambahHari } from '../../lib/tanggal'
import Button from '../ui/Button'
import PemilihBahasa from '../ui/PemilihBahasa'
import NavbarAtas from './NavbarAtas'
import '../../styles/components/situs.css'

const BASE = import.meta.env.BASE_URL

// Pegas sorotan aktif: tidak terlalu kaku, redaman cukup agar tidak memantul
const PEGAS_SOROT = { type: 'spring', stiffness: 260, damping: 32, mass: 0.9 }

// Kapsul sorotan yang bergeser antar-tautan aktif dalam satu grup (layoutId sama per grup)
function SorotNavbar({ grup }) {
  const kurangiGerak = useReducedMotion()
  return <motion.span layoutId={grup} className="navbar-sorot" transition={kurangiGerak ? { duration: 0 } : PEGAS_SOROT} aria-hidden="true" />
}

// Header situs (semua halaman publik dan autentikasi): wordmark, lima menu section beranda, akun, buka peta, bahasa, menu ringkas
export default function HeaderSitus() {
  const { t } = useTranslation()
  const { pengguna } = useAuth()
  const { pathname } = useLocation()
  const beranda = pathname === '/'
  const aktif = useBagianAktif(MENU_SITUS, beranda)
  const [menuTerbuka, setMenuTerbuka] = useState(false)
  const besok = tambahHari(hariIniWib(), 1)
  const akun = tautanAkun(pengguna)
  const tutup = () => setMenuTerbuka(false)

  // Di beranda menu menjadi anchor section; di halaman lain menuju section beranda
  const tautan = (kelas, onClick) =>
    MENU_SITUS.map(({ id, label }) => {
      const sorot = kelas === 'navbar-tautan' && aktif === id && <SorotNavbar grup="situs-sorot" />
      const props = { className: kelas, onClick, 'aria-current': aktif === id ? 'location' : undefined }
      return beranda ? (
        <a key={id} {...props} href={`#${id}`}>
          {sorot}
          {t(label)}
        </a>
      ) : (
        <Link key={id} {...props} to={`/#${id}`}>
          {t(label)}
        </Link>
      )
    })

  return (
    <NavbarAtas
      className="lb-navbar"
      kiri={
        <Link to="/" className="lb-merek" aria-label={t('landingBaru.merekLabel')}>
          <img src={`${BASE}WordmarkOg.svg`} alt="" width="128" height="38" />
        </Link>
      }
      tengah={
        <nav className="navbar-bagian lb-menu" aria-label={t('umum.nav.navigasiUtama')}>
          {tautan('navbar-tautan')}
        </nav>
      }
      kanan={
        <div className="navbar-kanan">
          {akun && (
            <NavLink to={akun.to} className="navbar-tautan lb-akun">
              {t(akun.label)}
            </NavLink>
          )}
          <Button as={Link} to={urlPeta({ date: besok })} ukuran="kecil" ikonKanan={ArrowRight} className="lb-aksi-peta">
            {t('landingBaru.nav.peta')}
          </Button>
          <PemilihBahasa />
          <button
            type="button"
            className="tombol-ikon lb-menu-tombol"
            aria-expanded={menuTerbuka}
            aria-controls="lb-menu-ringkas"
            aria-label={t(menuTerbuka ? 'landingBaru.nav.tutupMenu' : 'landingBaru.nav.bukaMenu')}
            onClick={() => setMenuTerbuka((v) => !v)}
          >
            {menuTerbuka ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
          {menuTerbuka && (
            <nav id="lb-menu-ringkas" className="lb-menu-ringkas" aria-label={t('umum.nav.navigasiUtama')}>
              {tautan('lb-menu-ringkas-tautan', tutup)}
              {akun && (
                <Link to={akun.to} className="lb-menu-ringkas-tautan" onClick={tutup}>
                  {t(akun.label)}
                </Link>
              )}
              <Link to={urlPeta({ date: besok })} className="lb-menu-ringkas-tautan lb-menu-ringkas-peta" onClick={tutup}>
                {t('landingBaru.nav.peta')}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </nav>
          )}
        </div>
      }
    />
  )
}
