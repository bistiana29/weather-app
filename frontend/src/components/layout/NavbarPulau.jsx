import { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import '../../styles/components/layout.css'

const BATAS_GULIR_PULAU = 40

function langgananGulir(ubah) {
  window.addEventListener('scroll', ubah, { passive: true })
  return () => window.removeEventListener('scroll', ubah)
}

// Lebar pulau mengikuti isinya; bahasa dan isi slot bisa mengubah lebar tautan
function useLebarPulau(ref, pulau, kunci) {
  useLayoutEffect(() => {
    const isi = ref.current
    if (!isi) return
    function ukur() {
      if (!pulau) return isi.style.removeProperty('--lebar-pulau')
      const gaya = getComputedStyle(isi)
      const anak = [...isi.children].filter((el) => el.offsetWidth > 0)
      // Ukur lebar akhir: teks logo sedang menyempit sehingga yang dihitung hanya tandanya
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
  }, [ref, pulau, kunci])
}

// Header bersama: bilah penuh di puncak halaman, menyusut menjadi pulau navy mengambang setelah digulir
export default function NavbarPulau({ kiri, tengah, kanan, kunciUkur = '', className = '' }) {
  const { i18n } = useTranslation()
  const isiRef = useRef(null)
  const pulau = useSyncExternalStore(langgananGulir, () => window.scrollY > BATAS_GULIR_PULAU)
  useLebarPulau(isiRef, pulau, `${i18n.language}|${kunciUkur}`)

  return (
    <header className={`navbar ${pulau ? 'pulau' : ''} ${className}`}>
      <div className="navbar-isi" ref={isiRef}>
        {kiri}
        {tengah}
        {kanan}
      </div>
    </header>
  )
}
