import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import '../../styles/components/layout.css'

// Pegas garis progres: cukup redam agar mengikuti gulir dengan halus tanpa tertinggal jauh
const PEGAS_PROGRES = { stiffness: 220, damping: 34, restDelta: 0.001 }

// Header bersama: bilah penuh yang menempel di atas, dengan garis progres gulir di tepi bawahnya
export default function NavbarAtas({ kiri, tengah, kanan, className = '' }) {
  const kurangiGerak = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const progresHalus = useSpring(scrollYProgress, PEGAS_PROGRES)

  return (
    <header className={`navbar ${className}`}>
      <div className="navbar-isi">
        {kiri}
        {tengah}
        {kanan}
      </div>
      <motion.div className="navbar-progres" style={{ scaleX: kurangiGerak ? scrollYProgress : progresHalus }} aria-hidden="true" />
    </header>
  )
}
