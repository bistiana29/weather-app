import { LogOut } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import KartuPeringatanWA from '../KartuPeringatanWA'
import { tautanNavigasi } from '../../lib/navigasi'
import FooterSitus from './FooterSitus'
import HeaderPeta from './HeaderPeta'
import HeaderSitus from './HeaderSitus'
import '../../styles/components/layout.css'

// Layout area publik: header situs, footer ketentuan dan disclaimer, navigasi bawah di mobile
export default function PublicLayout() {
  const { t } = useTranslation()
  const { pengguna, keluar } = useAuth()
  const lokasi = useLocation()
  const navigate = useNavigate()
  const tautan = tautanNavigasi(pengguna)
  const segmen = lokasi.pathname.split('/')[1]

  function tanganiKeluar() {
    keluar()
    navigate('/')
  }

  return (
    <div className="layout-publik" data-beranda={lokasi.pathname === '/' ? '' : undefined}>
      <a href="#konten" className="lewati">{t('umum.lewatiKonten')}</a>
      {segmen === 'risk-map' ? <HeaderPeta /> : <HeaderSitus />}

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

      <FooterSitus />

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
