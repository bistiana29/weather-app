import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import Badge from '../ui/Badge'
import Skeleton from '../ui/Skeleton'
import Tooltip from '../ui/Tooltip'
import { infoStatus, ISTILAH } from './label'

// Badge status dengan ikon agar tidak bergantung pada warna saja
export function BadgeStatus({ status, label }) {
  const [teks, nada, Ikon] = infoStatus(status)
  return (
    <Badge nada={nada}>
      <Ikon size={14} aria-hidden="true" />
      {label ?? teks}
    </Badge>
  )
}

// Ikon dan teks status tanpa latar, untuk baris padat; label lain tetap menyebut status untuk pembaca layar
export function TeksStatus({ status, label, className = '' }) {
  const [teks, nada, Ikon] = infoStatus(status)
  return (
    <span className={`teks-status status-${nada} ${className}`}>
      <Ikon size={16} aria-hidden="true" />
      {label ?? teks}
      {label && <span className="sr-only"> ({teks})</span>}
    </span>
  )
}

// Istilah teknis bergaris bawah titik dengan penjelasan singkat saat disorot atau difokus
export function Istilah({ kata, children }) {
  const penjelasan = ISTILAH[kata]
  if (!penjelasan) return children ?? kata
  return (
    <Tooltip label={penjelasan}>
      <button type="button" className="istilah">
        {children ?? kata}
      </button>
    </Tooltip>
  )
}

// Baris tabel kerangka dengan jumlah kolom sama seperti tabel aslinya
export function BarisSkeleton({ kolom, baris = 4 }) {
  return Array.from({ length: baris }, (_, i) => (
    <tr key={i} aria-hidden="true">
      {Array.from({ length: kolom }, (_, j) => (
        <td key={j}>
          <Skeleton height={16} width={j === 0 ? '70%' : '55%'} />
        </td>
      ))}
    </tr>
  ))
}

// Laci samping (bawah di mobile) untuk detail satu baris tabel admin
export function LaciDetail({ open, onOpenChange, judul, deskripsi, children }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="laci-konten">
          <div className="dialog-kepala">
            <Dialog.Title className="dialog-judul">{judul}</Dialog.Title>
            <Dialog.Close className="tombol-ikon" aria-label="Tutup detail">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className={deskripsi ? 'teks-sekunder' : 'sr-only'}>{deskripsi ?? judul}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
