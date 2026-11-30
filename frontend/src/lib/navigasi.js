import { LayoutDashboard, LogIn, Map as IkonPeta, Settings, UserPlus } from 'lucide-react'

// Daftar tautan navigasi sesuai status login (label berupa kunci kamus); dipakai juga navigasi bawah mobile
export function tautanNavigasi(pengguna) {
  const peta = { to: '/risk-map', cocok: '/risk-map', label: 'umum.nav.petaRisiko', labelPendek: 'umum.nav.peta', ikon: IkonPeta }
  if (!pengguna) {
    return [peta, { to: '/login', label: 'umum.nav.masuk', ikon: LogIn }, { to: '/register', label: 'umum.nav.daftar', ikon: UserPlus }]
  }
  if (pengguna.role === 'admin') {
    return [peta, { to: '/admin', label: 'umum.nav.panelAdmin', labelPendek: 'umum.nav.admin', ikon: LayoutDashboard }]
  }
  return [peta, { to: '/settings', label: 'umum.nav.pengaturan', ikon: Settings }]
}
