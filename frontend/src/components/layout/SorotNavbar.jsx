import { motion, useReducedMotion } from 'motion/react'

// Pegas sorotan aktif: tidak terlalu kaku, redaman cukup agar tidak memantul
const PEGAS_SOROT = { type: 'spring', stiffness: 260, damping: 32, mass: 0.9 }

// Kapsul sorotan yang bergeser antar-tautan aktif dalam satu grup (layoutId sama per grup)
export default function SorotNavbar({ grup }) {
  const kurangiGerak = useReducedMotion()
  return <motion.span layoutId={grup} className="navbar-sorot" transition={kurangiGerak ? { duration: 0 } : PEGAS_SOROT} aria-hidden="true" />
}
