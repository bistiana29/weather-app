import { BrainCircuit, Database, Globe, LayoutDashboard, LogOut, ScrollText, Send } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { I18nextProvider } from 'react-i18next'
import { Outlet, useLocation, useNavigate } from 'react-router'
import i18n, { i18nAdmin } from '../../i18n'
import { useAuth } from '../../lib/auth'
import { KonteksLayout, useStatusSidebar } from '../../lib/sidebar'
import Pesan from '../ui/Alert'
import Sidebar from './Sidebar'
import '../../styles/components/layout.css'

const ITEMS = [
  { to: '/admin', end: true, label: 'Ringkasan', ikon: LayoutDashboard },
  { to: '/admin/data', label: 'Data', ikon: Database },
  { to: '/admin/model', label: 'Model', ikon: BrainCircuit },
  { to: '/admin/distribution', label: 'Distribusi', ikon: Send },
  { to: '/admin/logs', label: 'Log', ikon: ScrollText },
]

// Judul panel admin di kepala sidebar
function JudulAdmin({ ciut }) {
  return (
    <div className="judul-admin">
      <img className="logo-tanda" src={`${import.meta.env.BASE_URL}LogoOg.svg`} alt="" width="40" height="40" />
      {!ciut && (
        <img
          className="judul-admin-wordmark"
          src={`${import.meta.env.BASE_URL}WordmarkOg-MonoWhite.svg`}
          alt=""
          width="107"
          height="32"
        />
      )}
      <span className="sr-only">Panel Admin</span>
    </div>
  )
}

// Layout admin dengan sidebar navy; seluruh panel admin berbahasa Indonesia
export default function AdminLayout() {
  const { keluar } = useAuth()
  const statusSidebar = useStatusSidebar('pce-sidebar-admin')
  const navigate = useNavigate()
  const lokasi = useLocation()

  // Atribut lang dikunci ke Indonesia selama berada di panel admin
  useEffect(() => {
    document.documentElement.lang = 'id'
    return () => {
      document.documentElement.lang = i18n.language
    }
  }, [])

  const itemsBawah = [
    { to: '/', label: 'Situs publik', ikon: Globe },
    {
      label: 'Keluar',
      ikon: LogOut,
      onClick: () => {
        keluar()
        navigate('/')
      },
    },
  ]

  return (
    <I18nextProvider i18n={i18nAdmin}>
    <KonteksLayout value={{ sidebar: statusSidebar, tampilBahasa: false }}>
    <div className="layout-sidebar layout-admin">
      <a href="#konten" className="lewati">Lewati ke konten</a>
      <Sidebar
        status={statusSidebar}
        items={ITEMS}
        itemsBawah={itemsBawah}
        nada="gelap"
        drawerMobile
        judulMobile={<JudulAdmin ciut={false} />}
        kepala={(ciut) => <JudulAdmin ciut={ciut} />}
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
            <Pesan nada="galat">{i18nAdmin.t(lokasi.state.pesan)}</Pesan>
          </div>
        )}
        <Outlet />
      </motion.main>
    </div>
    </KonteksLayout>
    </I18nextProvider>
  )
}
