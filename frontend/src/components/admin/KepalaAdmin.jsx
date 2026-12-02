import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { FlaskConical, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, RotateCw } from 'lucide-react'
import { useMotionValueEvent, useScroll } from 'motion/react'
import { DropdownMenu } from 'radix-ui'
import { useState } from 'react'
import { PAKAI_MOCK } from '../../api/client'
import { useKonteksLayout } from '../../lib/sidebar'
import { MEDIA, useMediaQuery } from '../../lib/useMediaQuery'
import JudulHalaman from '../JudulHalaman'
import NavbarAtas from '../layout/NavbarAtas'
import Button from '../ui/Button'
import Tooltip from '../ui/Tooltip'
import '../../styles/pages/Admin.css'

// Ambang gulir dengan histeresis agar subjudul tidak berkedip di sekitar batas
const GULIR_SUSUT = 24
const GULIR_BUKA = 4

// Navbar admin yang menempel di atas konten: tombol sidebar, judul dan status, subjudul saat di atas, aksi halaman, garis progres gulir
export default function KepalaAdmin({ judul, deskripsi, status, aksi = [] }) {
  const queryClient = useQueryClient()
  const memuat = useIsFetching({ queryKey: ['admin'] }) > 0
  const { sidebar } = useKonteksLayout()
  const tablet = useMediaQuery(MEDIA.tablet)
  const [diAtas, setDiAtas] = useState(() => window.scrollY < GULIR_SUSUT)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (y) => setDiAtas((lama) => (lama ? y < GULIR_SUSUT : y < GULIR_BUKA)))

  const muatUlang = {
    label: 'Muat ulang',
    ikon: RotateCw,
    variant: 'sekunder',
    disabled: memuat,
    className: memuat ? 'berputar' : '',
    onClick: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  }
  const semuaAksi = [...aksi, muatUlang]
  // Desktop: semua aksi di navbar; tablet: aksi halaman tetap tampil, Muat ulang ke menu ⋯; mobile: semua ke menu ⋯
  const aksiTampil = sidebar.mobile ? [] : tablet ? aksi : semuaAksi
  const aksiMenu = semuaAksi.filter((a) => !aksiTampil.includes(a))

  const labelToggle = sidebar.mobile ? 'Buka menu navigasi' : sidebar.ciut ? 'Lebarkan sidebar' : 'Ciutkan sidebar'
  const IkonToggle = sidebar.mobile ? Menu : sidebar.ciut ? PanelLeftOpen : PanelLeftClose

  return (
    <>
      <JudulHalaman judul={`${judul} · Panel Admin`} tanpaIndeks />
      <NavbarAtas
        className={`navbar-admin ${diAtas ? '' : 'menyusut'}`}
        kiri={
          <div className="navbar-admin-kiri">
            <button
              type="button"
              className="tombol-ikon navbar-admin-toggle"
              aria-label={labelToggle}
              title={labelToggle}
              aria-expanded={sidebar.mobile ? sidebar.drawerTerbuka : !sidebar.ciut}
              aria-controls={sidebar.mobile ? undefined : 'sidebar-utama'}
              onClick={sidebar.mobile ? () => sidebar.setDrawerTerbuka(true) : sidebar.toggle}
            >
              <IkonToggle size={20} aria-hidden="true" />
            </button>
            <div className="navbar-admin-teks">
              <div className="navbar-admin-judul">
                <h1 title={judul}>{judul}</h1>
                {status}
              </div>
              {deskripsi && (
                <div className="navbar-admin-sub" aria-hidden={!diAtas}>
                  <p>{deskripsi}</p>
                </div>
              )}
            </div>
          </div>
        }
        kanan={
          <div className="navbar-kanan navbar-admin-aksi">
            {PAKAI_MOCK && (
              <Tooltip label="Semua angka di panel ini adalah data contoh, belum dari ETL dan model.">
                <span className="badge-contoh" tabIndex={0}>
                  <FlaskConical size={14} aria-hidden="true" />
                  <span className="badge-contoh-panjang">Data contoh</span>
                  <span className="badge-contoh-pendek" aria-hidden="true">Contoh</span>
                </span>
              </Tooltip>
            )}
            {aksiTampil.map((a) => (
              <Button key={a.label} ukuran="kecil" variant={a.variant} ikon={a.ikon} className={a.className} disabled={a.disabled} onClick={a.onClick}>
                {a.label}
              </Button>
            ))}
            {aksiMenu.length > 0 && (
              <DropdownMenu.Root>
                <DropdownMenu.Trigger className="tombol-ikon" aria-label="Aksi lainnya">
                  <MoreHorizontal size={20} aria-hidden="true" />
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="popover-panel navbar-admin-menu" sideOffset={8} align="end" collisionPadding={16}>
                    {aksiMenu.map((a) => {
                      const Ikon = a.ikon
                      return (
                        <DropdownMenu.Item key={a.label} className="navbar-admin-menu-item" disabled={a.disabled} onSelect={a.onClick}>
                          {Ikon && <Ikon size={18} aria-hidden="true" className={a.className} />}
                          {a.label}
                        </DropdownMenu.Item>
                      )
                    })}
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            )}
          </div>
        }
      />
    </>
  )
}
