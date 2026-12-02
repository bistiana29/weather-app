import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PAKAI_MOCK } from '../../api/client'
import { useFormat } from '../../lib/format'
import { JENIS_KEJADIAN } from '../../lib/kategori'
import Skeleton from '../ui/Skeleton'
import '../../styles/components/peta.css'

// Baris konteks di atas peta: periode prediksi tanggal terpilih dan jumlah kelurahan kejadian untuk parameter pewarna
export default function StripKonteks({ tgl, labelTanggal, color, ringkasan }) {
  const { t } = useTranslation()
  const f = useFormat()
  const kunci = JENIS_KEJADIAN.find((j) => j.parameter === color)?.kunci
  const jumlah = ringkasan?.[kunci]

  return (
    <div className="strip-konteks">
      <p className="strip-konteks-periode">
        <strong>{t('peta.strip.prediksi', { tanggal: labelTanggal })}</strong>
        <span>{t('peta.strip.periode', { tanggal: f.tanggalHari(tgl) })}</span>
        {PAKAI_MOCK && <span className="strip-konteks-contoh">{t('peta.strip.dataContoh')}</span>}
      </p>
      <p className={`strip-konteks-jumlah ${jumlah === 0 ? 'nol' : ''}`} aria-live="polite">
        <TriangleAlert size={18} aria-hidden="true" />
        {ringkasan ? t('peta.strip.jumlah', { count: jumlah, label: t(`kejadian.${kunci}.label`) }) : <Skeleton width={180} height={16} />}
      </p>
    </div>
  )
}
