import { LayoutDashboard, LogIn, LogOut, Map as IkonPeta, Settings, UserPlus } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import DialogKetentuan from '../DialogKetentuan'
import KartuPeringatanWA from '../KartuPeringatanWA'
import Button from '../ui/Button'
import PemilihBahasa from '../ui/PemilihBahasa'
import Logo from './Logo'
import '../../styles/components/layout.css'

const KELAS_TAUTAN = ({ isActive }) => `navbar-tautan ${isActive ? 'aktif' : ''}`
const BATAS_GULIR_PULAU = 40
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

function langgananGulir(ubah) {
  window.addEventListener('scroll', ubah, { passive: true })
  return () => window.removeEventListener('scroll', ubah)
}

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

// Lebar pulau navbar mengikuti isinya (bahasa, status login, dan breakpoint bisa mengubah lebar tautan)
function useLebarPulau(ref, pulau, bahasa, pengguna) {
  useLayoutEffect(() => {
    const isi = ref.current
    if (!isi) return
    function ukur() {
      if (!pulau) return isi.style.removeProperty('--lebar-pulau')
      const gaya = getComputedStyle(isi)
      const anak = [...isi.children].filter((el) => el.offsetWidth > 0)
      // Ukur lebar akhir: logo hanya tanda (teksnya sedang menyempit), padding dari variabel pulau
      const lebarAnak = (el) =>
        el.classList.contains('logo')
          ? Math.max(el.querySelector('.logo-tanda').offsetWidth, parseFloat(getComputedStyle(el).minWidth) || 0)
          : el.getBoundingClientRect().width
      const lebar =
        anak.reduce((n, el) => n + lebarAnak(el), 0) +
        parseFloat(gaya.columnGap) * (anak.length - 1) +
        parseFloat(gaya.getPropertyValue('--pad-pulau-kiri')) +
        parseFloat(gaya.getPropertyValue('--pad-pulau-kanan'))
      isi.style.setProperty('--lebar-pulau', `${Math.ceil(lebar)}px`)
    }
    ukur()
    window.addEventListener('resize', ukur)
    return () => window.removeEventListener('resize', ukur)
  }, [ref, pulau, bahasa, pengguna])
}

// Daftar tautan navigasi sesuai status login (label berupa kunci kamus)
function tautanNavigasi(pengguna) {
  const peta = { to: '/risk-map', cocok: '/risk-map', label: 'umum.nav.petaRisiko', labelPendek: 'umum.nav.peta', ikon: IkonPeta }
  if (!pengguna) {
    return [peta, { to: '/login', label: 'umum.nav.masuk', ikon: LogIn }, { to: '/register', label: 'umum.nav.daftar', ikon: UserPlus }]
  }
  if (pengguna.role === 'admin') {
    return [peta, { to: '/admin', label: 'umum.nav.panelAdmin', labelPendek: 'umum.nav.admin', ikon: LayoutDashboard }]
  }
  return [peta, { to: '/settings', label: 'umum.nav.pengaturan', ikon: Settings }]
}

// Layout area publik: navbar atas, footer disclaimer, navigasi bawah di mobile
export default function PublicLayout() {
  const { t, i18n } = useTranslation()
  const { pengguna, keluar } = useAuth()
  const isiRef = useRef(null)
  const kurangiGerak = useReducedMotion()
  const lokasi = useLocation()
  const navigate = useNavigate()
  const tautan = tautanNavigasi(pengguna)
  const segmen = lokasi.pathname.split('/')[1]
  const [ketentuanTerbuka, setKetentuanTerbuka] = useState(false)
  const beranda = lokasi.pathname === '/'
  // Di Landing, navbar menyusut menjadi pulau mengambang setelah halaman digulir
  const tergulir = useSyncExternalStore(langgananGulir, () => window.scrollY > BATAS_GULIR_PULAU)
  const pulau = beranda && tergulir
  const bagianAktif = useBagianAktif(beranda)
  useLebarPulau(isiRef, pulau, i18n.language, pengguna)

  function tanganiKeluar() {
    keluar()
    navigate('/')
  }

  return (
    <div className="layout-publik">
      <a href="#konten" className="lewati">{t('umum.lewatiKonten')}</a>
      <header className={`navbar ${pulau ? 'pulau' : ''}`}>
        <div className="navbar-isi" ref={isiRef}>
        <Logo />
        {beranda && (
          <nav className="navbar-bagian" aria-label={t('umum.nav.bagianBeranda')}>
            {BAGIAN_LANDING.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className="navbar-tautan" aria-current={bagianAktif === id ? 'location' : undefined}>
                {bagianAktif === id && (
                  <motion.span layoutId="navbar-sorot" className="navbar-sorot" transition={kurangiGerak ? { duration: 0 } : PEGAS_SOROT} aria-hidden="true" />
                )}
                {t(label)}
              </a>
            ))}
          </nav>
        )}
        <div className="navbar-kanan">
          <nav className="navbar-nav" aria-label={t('umum.nav.navigasiUtama')}>
            {tautan.map((item) =>
              item.to === '/register' ? (
                <Button key={item.to} as={NavLink} to={item.to} ukuran="kecil" className="navbar-daftar">
                  {t(item.label)}
                </Button>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={() => KELAS_TAUTAN({ isActive: lokasi.pathname.startsWith(item.cocok ?? item.to) })}
                >
                  {t(item.label)}
                </NavLink>
              ),
            )}
            {pengguna && (
              <button type="button" className="navbar-tautan" onClick={tanganiKeluar}>
                {t('umum.nav.keluar')}
              </button>
            )}
          </nav>
          <PemilihBahasa />
        </div>
        </div>
      </header>

      <motion.main
        key={segmen}
        id="konten"
        tabIndex={-1}
        className="layout-publik-main"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <Outlet />
      </motion.main>

      <footer className="footer">
        <div className="footer-utama">
          <p className="footer-sumber">{t('umum.footer.sumber')}</p>
          <p>{t('umum.disclaimer')}</p>
        </div>
        <div className="footer-aksi">
          <button type="button" className="tautan-teks" onClick={() => setKetentuanTerbuka(true)}>
            {t('auth.daftar.ketentuan.judul')}
          </button>
        </div>
        <p className="footer-hak">{t('umum.hakCipta')}</p>
      </footer>
      <DialogKetentuan open={ketentuanTerbuka} onOpenChange={setKetentuanTerbuka} />

      <KartuPeringatanWA />

      <nav className="nav-bawah" aria-label={t('umum.nav.navigasiUtama')}>
        {tautan.map((item) => {
          const Ikon = item.ikon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={() => `nav-bawah-item ${lokasi.pathname.startsWith(item.cocok ?? item.to) ? 'aktif' : ''}`}
            >
              <Ikon size={20} aria-hidden="true" />
              <span>{t(item.labelPendek ?? item.label)}</span>
            </NavLink>
          )
        })}
        {pengguna && (
          <button type="button" className="nav-bawah-item" onClick={tanganiKeluar}>
            <LogOut size={20} aria-hidden="true" />
            <span>{t('umum.nav.keluar')}</span>
          </button>
        )}
      </nav>
    </div>
  )
}
