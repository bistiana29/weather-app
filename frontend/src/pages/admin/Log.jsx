import { ScrollText } from 'lucide-react'
import KepalaAdmin from '../../components/admin/KepalaAdmin'
import Card from '../../components/ui/Card'
import '../../styles/pages/Admin.css'

// Halaman log kejadian per run (isi lengkap menyusul di bagian 2)
export default function Log() {
  return (
    <div className="admin">
      <KepalaAdmin judul="Log" deskripsi="Kejadian tiap tahap, dikelompokkan per run." />
      <Card className="admin-kartu">
        <h2 className="admin-judul-kartu">
          <ScrollText size={20} aria-hidden="true" />
          Log kejadian
        </h2>
        <p className="teks-sekunder">Filter dan daftar kejadian per run sedang disiapkan.</p>
      </Card>
    </div>
  )
}
