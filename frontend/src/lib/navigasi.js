import { useEffect, useState } from 'react'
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

// Lima menu utama header situs: id section beranda dan kunci kamus (tnc ada di footer setiap halaman)
export const MENU_SITUS = [
  { id: 'about', label: 'landingBaru.nav.about' },
  { id: 'how-it-works', label: 'landingBaru.nav.cara' },
  { id: 'parameter', label: 'landingBaru.nav.parameter' },
  { id: 'faq', label: 'landingBaru.nav.faq' },
  { id: 'tnc', label: 'landingBaru.nav.tnc' },
]

// Satu tautan akun di header: Masuk untuk tamu, Pengaturan untuk pengguna, Panel Admin untuk admin
export function tautanAkun(pengguna) {
  if (!pengguna) return { to: '/login', label: 'umum.nav.masuk' }
  if (pengguna.role === 'admin') return { to: '/admin', label: 'umum.nav.panelAdmin' }
  return { to: '/settings', label: 'umum.nav.pengaturan' }
}

// Section yang sedang berada di tengah layar dari daftar [{ id }], untuk menandai tautan navbar
export function useBagianAktif(daftar, aktif = true) {
  const [bagian, setBagian] = useState(null)
  const kunci = daftar.map((b) => b.id).join(',')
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
    kunci.split(',').forEach((id) => {
      const el = document.getElementById(id)
      if (el) pengamat.observe(el)
    })
    return () => pengamat.disconnect()
  }, [aktif, kunci])
  return aktif ? bagian : null
}
