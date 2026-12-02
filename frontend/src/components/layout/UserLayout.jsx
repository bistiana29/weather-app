import { LogOut, Map as IkonPeta, Settings } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../lib/auth'
import { KonteksLayout, useStatusSidebar } from '../../lib/sidebar'
import Pesan from '../ui/Alert'
import Sidebar from './Sidebar'
import '../../styles/components/layout.css'

const ITEMS = [
  { to: '/risk-map', label: 'umum.nav.petaRisiko', labelPendek: 'umum.nav.peta', ikon: IkonPeta },
  { to: '/settings', label: 'umum.nav.pengaturan', ikon: Settings },
]

function inisial(nama = '') {
  return nama.split(' ').slice(0, 2).map((k) => k[0]).join('').toUpperCase()
}

// Logo aplikasi (LogoOg.svg) beserta nama; teks bisa disembunyikan untuk rail
function Logo({ to = '/', tampilTeks = true, terang = false }) {
  const { t } = useTranslation()
  return (
    <Link to={to} className={`logo ${terang ? 'logo-terang' : ''}`} aria-label={t('umum.logo.label')}>
      <img className="logo-tanda" src={`${import.meta.env.BASE_URL}LogoOg.svg`} alt="" width="40" height="40" />
      {tampilTeks && (
        <span className="logo-teks">
          {t('umum.logo.nama')}
          <span className="logo-sub">{t('umum.logo.sub')}</span>
        </span>
      )}
    </Link>
  )
}

// Layout pengguna dengan sidebar
export default function UserLayout() {
  const { t } = useTranslation()
  const statusSidebar = useStatusSidebar('pce-sidebar-pengguna')
  const { pengguna, keluar } = useAuth()
  const navigate = useNavigate()
  const lokasi = useLocation()

  const itemsBawah = [
    {
      label: t('umum.nav.keluar'),
      ikon: LogOut,
      onClick: () => {
        keluar()
        navigate('/')
      },
    },
  ]

  return (
    <KonteksLayout value={{ sidebar: statusSidebar, tampilBahasa: true }}>
    <div className="layout-sidebar">
      <a href="#konten" className="lewati">{t('umum.lewatiKonten')}</a>
      <Sidebar
        status={statusSidebar}
        items={ITEMS.map((item) => ({ ...item, label: t(item.label), labelPendek: t(item.labelPendek ?? item.label) }))}
        itemsBawah={itemsBawah}
        judulMobile={<Logo tampilTeks={false} />}
        kepala={(ciut) => (
          <>
            <Logo tampilTeks={!ciut} />
            <div className={`sidebar-profil ${ciut ? 'ciut' : ''}`}>
              <span className="avatar" aria-hidden="true">{inisial(pengguna?.nama)}</span>
              <span className={ciut ? 'sr-only' : 'sidebar-profil-nama'}>{pengguna?.nama}</span>
            </div>
          </>
        )}
      />
      <motion.main
        key={lokasi.pathname}
        id="konten"
        tabIndex={-1}
        className="layout-sidebar-main"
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
    </KonteksLayout>
  )
}
