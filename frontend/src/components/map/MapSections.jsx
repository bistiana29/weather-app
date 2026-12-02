import { MousePointerClick, TriangleAlert } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'
import { PAKAI_MOCK } from '../../api/client'
import { useFormat } from '../../lib/format'
import { VARIAN_KARTU } from '../../lib/theme'
import { JENIS_KEJADIAN, PARAMETER, warnaKategori } from '../../lib/kategori'
import Badge from '../ui/Badge'
import Skeleton from '../ui/Skeleton'
import { IKON_PARAMETER } from './weatherIcons'
import '../../styles/components/map.css'

// Baris konteks di atas peta: periode prediksi tanggal terpilih dan jumlah kelurahan kejadian untuk parameter pewarna
export function StripKonteks({ tgl, labelTanggal, color, ringkasan }) {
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

// Ubin jumlah kelurahan per jenis kejadian untuk parameter tercentang; klik untuk menjadikannya pewarna peta
export function RingkasanKejadian({ ringkasan, memuat, totalKelurahan, params, parameterAktif, labelTanggal, onPilihParameter }) {
  const { t } = useTranslation()
  const judul = t('peta.ringkasan.judul', { tanggal: labelTanggal })
  return (
    <section className="ringkasan" aria-label={judul} aria-busy={memuat}>
      <h2 className="ringkasan-judul">{judul}</h2>
      {JENIS_KEJADIAN.filter((j) => params.includes(j.parameter)).map((j) => {
        const Ikon = IKON_PARAMETER[j.parameter]
        const aktif = j.parameter === parameterAktif
        const jumlah = ringkasan?.[j.kunci]
        return (
          <motion.button
            key={j.kunci}
            type="button"
            variants={VARIAN_KARTU}
            className={`ubin ubin-${j.kunci} ${aktif ? 'aktif' : ''}`}
            aria-current={aktif ? 'true' : undefined}
            aria-label={memuat ? t('peta.ringkasan.memuat', { label: t(`kejadian.${j.kunci}.label`) }) : t('peta.ringkasan.aria', { label: t(`kejadian.${j.kunci}.label`), jumlah })}
            onClick={() => onPilihParameter(j.parameter)}
          >
            <span className="ubin-kepala">
              <Ikon size={18} aria-hidden="true" />
              {t(`kejadian.${j.kunci}.pendek`)}
            </span>
            <span className="ubin-angka-baris">
              {memuat ? (
                <Skeleton width={56} height={40} radius={10} />
              ) : (
                <span className={`angka-utama ubin-angka ${jumlah === 0 ? 'nol' : ''}`}>{jumlah}</span>
              )}
              <span className="teks-sekunder ubin-satuan">{t('peta.kelSingkat')}</span>
            </span>
            <span className="ubin-proporsi" aria-hidden="true">
              <span className="ubin-bar">
                <span style={{ width: memuat || !totalKelurahan ? 0 : `${(jumlah / totalKelurahan) * 100}%` }} />
              </span>
              <span className="teks-sekunder">{t('peta.ringkasan.dari', { total: totalKelurahan || '–' })}</span>
            </span>
          </motion.button>
        )
      })}
    </section>
  )
}

const JUMLAH_SOROTAN = 5

// Kelurahan dengan nilai tertinggi (atau terendah untuk jarak pandang) dan ajakan memilih kelurahan
export function SorotanKelurahan({ risiko, indeksKelurahan, parameter, memuat, labelTanggal, onPilih }) {
  const { t } = useTranslation()
  const f = useFormat()
  const konfig = PARAMETER[parameter]
  const urut = Object.entries(risiko ?? {})
    .sort(([, a], [, b]) => (konfig.jenisNilai === 'min' ? a.nilai - b.nilai : b.nilai - a.nilai))
    .slice(0, JUMLAH_SOROTAN)

  return (
    <div className="sorotan">
      <div>
        <h2 className="sorotan-judul">{t('peta.sorotan.judul', { tanggal: labelTanggal })}</h2>
        <p className="teks-sekunder">
          {t(konfig.jenisNilai === 'min' ? 'peta.sorotan.terendah' : 'peta.sorotan.tertinggi', { parameter: f.parameterJudul(parameter) })}
        </p>
      </div>

      <ol className="sorotan-daftar" aria-busy={memuat}>
        {memuat &&
          Array.from({ length: JUMLAH_SOROTAN }, (_, i) => (
            <li key={i} className="sorotan-baris" aria-hidden="true">
              <Skeleton width="45%" height={18} />
              <Skeleton width={96} height={24} radius={999} />
            </li>
          ))}
        {!memuat &&
          urut.map(([kode, data]) => (
            <li key={kode}>
              <button type="button" className="sorotan-baris" onClick={() => onPilih(kode)}>
                <span className="sorotan-nama">
                  {indeksKelurahan[kode]?.kelurahan ?? kode}
                  <span className="teks-sekunder sorotan-nilai">{f.nilaiLengkap(parameter, data.nilai)}</span>
                </span>
                <Badge warna={warnaKategori(parameter, data.kategori)}>{f.kategori(parameter, data.kategori)}</Badge>
              </button>
            </li>
          ))}
      </ol>

      <p className="sorotan-ajakan">
        <MousePointerClick size={20} aria-hidden="true" />
        {t('peta.sorotan.ajakan')}
      </p>
    </div>
  )
}
