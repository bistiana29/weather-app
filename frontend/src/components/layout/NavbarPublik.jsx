import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import { tautanNavigasi } from '../../lib/navigasi'
import Button from '../ui/Button'
import PemilihBahasa from '../ui/PemilihBahasa'
import Logo from './Logo'
import NavbarPulau from './NavbarPulau'

// Pegas sorotan aktif: tidak terlalu kaku, redaman cukup agar tidak memantul
const PEGAS_SOROT = { type: 'spring', stiffness: 260, damping: 32, mass: 0.9 }

// Section Landing yang punya tautan di navbar (id elemen dan kunci kamus)
const BAGIAN_LANDING = [
  { id: 'tentang', label: 'umum.nav.tentang' },
  { id: 'cara-kerja', label: 'umum.nav.caraKerja' },
  { id: 'parameter', label: 'umum.nav.parameter' },
  { id: 'peringatan', label: 'umum.nav.peringatan' },
  { id: 'faq', label: 'umum.nav.faq' },
]

// Section Landing yang sedang berada di tengah layar, untuk menandai tautan navbar
function useBagianAktif(aktif) {
  const [bagian, setBagian] = useState(null)
  useEffect(() => {
    if (!aktif) return
    const pengamat = new IntersectionObserver(
      (entri) => {
        const terlihat = entri.find((e) => e.isIntersecting)
        if (terlihat) setBagian(terlihat.target.id)
        else if (window.scrollY < window.innerHeight / 2) setBagian(null)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    BAGIAN_LANDING.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) pengamat.observe(el)
    })
    return () => pengamat.disconnect()
  }, [aktif])
  return aktif ? bagian : null
}

// Kapsul sorotan yang bergeser antar-tautan aktif dalam satu grup
function Sorot({ grup }) {
  const kurangiGerak = useReducedMotion()
  return <motion.span layoutId={grup} className="navbar-sorot" transition={kurangiGerak ? { duration: 0 } : PEGAS_SOROT} aria-hidden="true" />
}

// Navbar area publik dan autentikasi: menu section (hanya Landing), tautan rute, dan pemilih bahasa
export default function NavbarPublik() {
  const { t } = useTranslation()
  const { pengguna, keluar } = useAuth()
  const lokasi = useLocation()
  const navigate = useNavigate()
  const beranda = lokasi.pathname === '/'
  const bagianAktif = useBagianAktif(beranda)
  const tautan = tautanNavigasi(pengguna)

  function tanganiKeluar() {
    keluar()
    navigate('/')
  }

  return (
    <NavbarPulau
      kunciUkur={`${pengguna?.role ?? 'tamu'}|${beranda}`}
      kiri={<Logo />}
      tengah={
        beranda && (
          <nav className="navbar-bagian" aria-label={t('umum.nav.bagianBeranda')}>
            {BAGIAN_LANDING.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className="navbar-tautan" aria-current={bagianAktif === id ? 'location' : undefined}>
                {bagianAktif === id && <Sorot grup="navbar-sorot-bagian" />}
                {t(label)}
              </a>
            ))}
          </nav>
        )
      }
      kanan={
        <div className="navbar-kanan">
          <nav className="navbar-nav" aria-label={t('umum.nav.navigasiUtama')}>
            {tautan.map((item) => {
              if (item.to === '/register') {
                return (
                  <Button key={item.to} as={NavLink} to={item.to} ukuran="kecil" className="navbar-daftar">
                    {t(item.label)}
                  </Button>
                )
              }
              const aktif = lokasi.pathname.startsWith(item.cocok ?? item.to)
              return (
                <NavLink key={item.to} to={item.to} className="navbar-tautan" aria-current={aktif ? 'page' : undefined}>
                  {aktif && <Sorot grup="navbar-sorot-rute" />}
                  {t(item.label)}
                </NavLink>
              )
            })}
            {pengguna && (
              <button type="button" className="navbar-tautan" onClick={tanganiKeluar}>
                {t('umum.nav.keluar')}
              </button>
            )}
          </nav>
          <PemilihBahasa />
        </div>
      }
    />
  )
}
