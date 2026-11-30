import { LogOut } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import DialogKetentuan from '../DialogKetentuan'
import KartuPeringatanWA from '../KartuPeringatanWA'
import { tautanNavigasi } from '../../lib/navigasi'
import NavbarPublik from './NavbarPublik'
import '../../styles/components/layout.css'

// Layout area publik: navbar atas, footer disclaimer, navigasi bawah di mobile
export default function PublicLayout() {
  const { t } = useTranslation()
  const { pengguna, keluar } = useAuth()
  const lokasi = useLocation()
  const navigate = useNavigate()
  const tautan = tautanNavigasi(pengguna)
  const segmen = lokasi.pathname.split('/')[1]
  const [ketentuanTerbuka, setKetentuanTerbuka] = useState(false)

  function tanganiKeluar() {
    keluar()
    navigate('/')
  }

  return (
    <div className="layout-publik" data-beranda={lokasi.pathname === '/' ? '' : undefined}>
      <a href="#konten" className="lewati">{t('umum.lewatiKonten')}</a>
      <NavbarPublik />

      <motion.main
        key={segmen}
        id="konten"
        tabIndex={-1}
        className={`layout-publik-main ${lokasi.pathname === '/' ? 'landing' : ''}`}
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
