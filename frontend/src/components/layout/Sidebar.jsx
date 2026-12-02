import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { LEBAR_MAX, LEBAR_MIN } from '../../lib/sidebar'
import Tooltip from '../ui/Tooltip'
import NavbarAtas from './Navbar'
import '../../styles/components/layout.css'

const LEBAR_RAIL = 72
const LANGKAH_KEYBOARD = 16

// Satu tautan atau tombol di sidebar
function ItemSidebar({ item, ciut }) {
  const Ikon = item.ikon
  const isi = (
    <>
      <Ikon size={20} aria-hidden="true" />
      <span className={ciut ? 'sr-only' : 'sidebar-label'}>{item.label}</span>
    </>
  )
  const elemen = item.to ? (
    <NavLink to={item.to} end={item.end} className="sidebar-item">
      {isi}
    </NavLink>
  ) : (
    <button type="button" className="sidebar-item" onClick={item.onClick}>
      {isi}
    </button>
  )
  return (
    <li>
      <Tooltip label={item.label} side="right" aktif={ciut}>
        {elemen}
      </Tooltip>
    </li>
  )
}

// Sidebar yang bisa ditarik lebarnya, diciutkan jadi rail, dan jadi navigasi bawah di mobile; status dari layout
export default function Sidebar({ status, items, itemsBawah = [], kepala, judulMobile, nada = 'terang', drawerMobile = false }) {
  const { t } = useTranslation()
  const [menarik, setMenarik] = useState(false)
  const { mobile, ciut, ubahLebar } = status
  const lebar = ciut ? LEBAR_RAIL : status.lebar

  // Tarik pegangan untuk mengubah lebar; bersihkan state jika gestur dibatalkan atau jendela kehilangan fokus
  function mulaiTarik(e) {
    e.preventDefault()
    const idPointer = e.pointerId
    const awalX = e.clientX
    const awalLebar = status.lebar
    setMenarik(true)
    const gerak = (ev) => {
      if (ev.pointerId === idPointer) ubahLebar(awalLebar + ev.clientX - awalX)
    }
    const selesai = () => {
      setMenarik(false)
      window.removeEventListener('pointermove', gerak)
      window.removeEventListener('pointerup', selesai)
      window.removeEventListener('pointercancel', selesai)
      window.removeEventListener('blur', selesai)
    }
    window.addEventListener('pointermove', gerak)
    window.addEventListener('pointerup', selesai)
    window.addEventListener('pointercancel', selesai)
    window.addEventListener('blur', selesai)
  }

  function tarikKeyboard(e) {
    const arah = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!arah) return
    e.preventDefault()
    ubahLebar((l) => l + arah * LANGKAH_KEYBOARD)
  }

  // Mobile mode drawer (admin): sidebar penuh tampil sebagai panel geser dari kiri, dibuka dari navbar halaman
  if (mobile && drawerMobile) {
    return (
      <Dialog.Root open={status.drawerTerbuka} onOpenChange={status.setDrawerTerbuka}>
        <Dialog.Portal>
          <Dialog.Overlay className="drawer-latar" />
          <Dialog.Content className={`sidebar drawer-sidebar nada-${nada}`} aria-describedby={undefined}>
            <Dialog.Title className="sr-only">{t('umum.nav.navigasiUtama')}</Dialog.Title>
            <div className="sidebar-kepala">{kepala(false)}</div>
            <nav className="sidebar-nav" aria-label={t('umum.nav.navigasiUtama')} onClick={() => status.setDrawerTerbuka(false)}>
              <ul>
                {items.map((item) => (
                  <ItemSidebar key={item.to} item={item} ciut={false} />
                ))}
              </ul>
            </nav>
            <ul className="sidebar-bawah" onClick={() => status.setDrawerTerbuka(false)}>
              {itemsBawah.map((item) => (
                <ItemSidebar key={item.label} item={item} ciut={false} />
              ))}
            </ul>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    )
  }

  // Mobile: bilah atas yang sama dengan area publik (garis progres gulir) dan navigasi bawah
  if (mobile) {
    return (
      <>
        <NavbarAtas
          className={`navbar-aplikasi nada-${nada}`}
          kiri={judulMobile}
          kanan={
          <div className="sidebar-mobile-aksi">
            {itemsBawah.map((item) => {
              const Ikon = item.ikon
              return item.to ? (
                <NavLink key={item.label} to={item.to} className="tombol-ikon" aria-label={item.label}>
                  <Ikon size={20} aria-hidden="true" />
                </NavLink>
              ) : (
                <button key={item.label} type="button" className="tombol-ikon" aria-label={item.label} onClick={item.onClick}>
                  <Ikon size={20} aria-hidden="true" />
                </button>
              )
            })}
          </div>
          }
        />
        <nav className="nav-bawah" aria-label={t('umum.nav.navigasiUtama')}>
          {items.map((item) => {
            const Ikon = item.ikon
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className="nav-bawah-item">
                <Ikon size={20} aria-hidden="true" />
                <span>{item.labelPendek ?? item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </>
    )
  }

  return (
    <aside id="sidebar-utama" className={`sidebar nada-${nada} ${ciut ? 'ciut' : ''} ${menarik ? 'menarik' : ''}`} style={{ width: lebar }}>
      <div className="sidebar-kepala">{kepala(ciut)}</div>
      <nav className="sidebar-nav" aria-label={t('umum.nav.navigasiUtama')}>
        <ul>
          {items.map((item) => (
            <ItemSidebar key={item.to} item={item} ciut={ciut} />
          ))}
        </ul>
      </nav>
      <ul className="sidebar-bawah">
        {itemsBawah.map((item) => (
          <ItemSidebar key={item.label} item={item} ciut={ciut} />
        ))}
      </ul>
      {!ciut && (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={t('umum.sidebar.ubahLebar')}
          aria-valuemin={LEBAR_MIN}
          aria-valuemax={LEBAR_MAX}
          aria-valuenow={status.lebar}
          className="sidebar-pegangan"
          onPointerDown={mulaiTarik}
          onKeyDown={tarikKeyboard}
        />
      )}
    </aside>
  )
}
