import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getPengaturan } from '../api/pengguna'
import { getPrakiraan, getRisiko } from '../api/publik'
import JudulHalaman from '../components/JudulHalaman'
import DeretPerJam from '../components/peta/DeretPerJam'
import KartuFokus from '../components/peta/KartuFokus'
import PetaKelurahan from '../components/peta/PetaKelurahan'
import PilihParameter from '../components/peta/PilihParameter'
import RingkasanKejadian from '../components/peta/RingkasanKejadian'
import SorotanKelurahan from '../components/peta/SorotanKelurahan'
import StripKonteks from '../components/peta/StripKonteks'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import DatePicker from '../components/ui/DatePicker'
import Skeleton from '../components/ui/Skeleton'
import { VARIAN_GRID, VARIAN_KARTU } from '../lib/animasi'
import { useAuth } from '../lib/auth'
import { useFormat } from '../lib/format'
import { PARAMETER, ringkasanDari, risikoParameter } from '../lib/kategori'
import { useKelurahan, useStatusPeta } from '../lib/statusPeta'
import { tambahHari } from '../lib/tanggal'
import { MEDIA, useMediaQuery } from '../lib/useMediaQuery'
import '../styles/pages/PetaRisiko.css'

// Label tanggal relatif ("esok hari", "hari ini") atau tanggal ringkas
function labelTanggal(tgl, hariIni, t, f) {
  if (tgl === tambahHari(hariIni, 1)) return t('peta.esokHari')
  if (tgl === hariIni) return t('peta.hariIni')
  return f.tanggalRingkas(tgl)
}

// Kelurahan dengan nilai tertinggi (terendah untuk jarak pandang) menurut satu parameter
function kelurahanTeratas(risiko, parameter) {
  const urut = Object.entries(risiko ?? {}).sort(([, a], [, b]) =>
    PARAMETER[parameter].jenisNilai === 'min' ? a.nilai - b.nilai : b.nilai - a.nilai,
  )
  return urut[0]?.[0] ?? null
}

// Halaman Peta Risiko: kontrol di navbar (HeaderPeta), peta dengan strip konteks, kartu fokus, grafik per jam, ringkasan, dan sorotan
export default function PetaRisiko() {
  const { t } = useTranslation()
  const f = useFormat()
  const { pengguna } = useAuth()
  const mobile = useMediaQuery(MEDIA.mobile)
  const { hariIni, tglMin, tglMaks, tglUrl, tgl, params, color, kelUrl, ubahQuery, gantiParams, pilihKelurahan, tutupFokus, gantiTanggal, gantiWarna } =
    useStatusPeta()
  const { geojsonQuery, indeksKelurahan, itemCari } = useKelurahan()

  const risikoQuery = useQuery({ queryKey: ['risiko', tgl], queryFn: () => getRisiko(tgl) })
  const pengaturanQuery = useQuery({ queryKey: ['pengaturan'], queryFn: getPengaturan, enabled: pengguna?.role === 'user' })

  const risikoWarna = useMemo(() => risikoParameter(risikoQuery.data, color), [risikoQuery.data, color])
  const ringkasan = useMemo(() => ringkasanDari(risikoQuery.data), [risikoQuery.data])

  // Kelurahan fokus: pilihan di URL, lalu kelurahan pantauan pertama (login), lalu nilai tertinggi pewarna
  const kelDipilih = indeksKelurahan[kelUrl] ? kelUrl : null
  const pantauanPertama = pengaturanQuery.data?.kelurahan?.find((k) => indeksKelurahan[k])
  const kelFokus = kelDipilih ?? pantauanPertama ?? kelurahanTeratas(risikoWarna, color)
  const alasanFokus = pantauanPertama && !kelDipilih ? 'pantauan' : 'tertinggi'
  const namaFokus = indeksKelurahan[kelFokus]?.kelurahan

  const prakiraanQuery = useQuery({
    queryKey: ['prakiraan', kelFokus, color, tgl],
    queryFn: () => getPrakiraan(kelFokus, color, tgl),
    enabled: Boolean(kelFokus),
  })

  // Tulis tanggal default ke URL agar tautan selalu lengkap
  useEffect(() => {
    if (tglUrl !== tgl) ubahQuery((q) => q.set('date', tgl))
  }, [tglUrl, tgl, ubahQuery])

  // Memilih kelurahan dari peta; di mobile langsung gulir ke kartu fokus di bawah peta
  function pilihDariPeta(kode) {
    pilihKelurahan(kode)
    if (mobile) requestAnimationFrame(() => document.querySelector('.bento-fokus')?.scrollIntoView({ block: 'start' }))
  }

  const label = labelTanggal(tgl, hariIni, t, f)
  const memuatData = risikoQuery.isPending || geojsonQuery.isPending
  return (
    <div className="peta-halaman">
      <JudulHalaman judul={t('peta.judul')} />
      <h1 className="sr-only">{t('peta.judul')}</h1>

      {mobile && (
        <div className="peta-kontrol-mobile">
          <PilihParameter dipilih={params} onUbah={gantiParams} />
          <DatePicker value={tgl} onChange={gantiTanggal} min={tglMin} max={tglMaks} label={t('peta.tanggalPrediksi')} denganHari />
        </div>
      )}

      <motion.div className="bento" variants={VARIAN_GRID} initial="awal" animate="tampil">
        <motion.div variants={VARIAN_KARTU} className="bento-peta">
          <Card className="kartu-peta">
            <StripKonteks tgl={tgl} labelTanggal={label} color={color} ringkasan={ringkasan} />
            <div className="kartu-peta-isi">
              {geojsonQuery.data ? (
                <PetaKelurahan
                  geojson={geojsonQuery.data}
                  risiko={risikoQuery.data}
                  color={color}
                  params={params}
                  tgl={tgl}
                  terpilih={kelFokus}
                  onPilih={pilihDariPeta}
                  onWarnai={gantiWarna}
                  memuatRisiko={risikoQuery.isPending}
                />
              ) : geojsonQuery.isError ? (
                <div className="peta-galat" role="alert">
                  <p>{t('peta.gagalBatas')}</p>
                  <Button variant="sekunder" ukuran="kecil" onClick={() => geojsonQuery.refetch()}>
                    {t('umum.cobaLagi')}
                  </Button>
                </div>
              ) : (
                <Skeleton className="peta-skeleton" height="100%" radius={16} />
              )}
            </div>
          </Card>
        </motion.div>

        <motion.div variants={VARIAN_KARTU} className="bento-fokus">
          <Card className="kartu-fokus">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${kelFokus}-${color}`}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <KartuFokus
                  properti={indeksKelurahan[kelFokus]}
                  data={risikoQuery.data?.[kelFokus]}
                  prakiraan={prakiraanQuery.data}
                  color={color}
                  params={params}
                  alasan={alasanFokus}
                  labelTanggal={label}
                  dipilih={Boolean(kelDipilih)}
                  memuat={memuatData}
                  onTutup={tutupFokus}
                />
              </motion.div>
            </AnimatePresence>
          </Card>
        </motion.div>

        <motion.div variants={VARIAN_KARTU} className="bento-jam">
          <Card className="kartu-jam">
            <DeretPerJam
              kodeKel={kelFokus}
              namaKelurahan={namaFokus}
              color={color}
              params={params}
              tgl={tgl}
            />
          </Card>
        </motion.div>

        <motion.div variants={VARIAN_KARTU} className="bento-ringkasan">
          <RingkasanKejadian
            ringkasan={ringkasan}
            memuat={risikoQuery.isPending}
            totalKelurahan={itemCari.length}
            params={params}
            parameterAktif={color}
            labelTanggal={label}
            onPilihParameter={gantiWarna}
          />
        </motion.div>

        <motion.div variants={VARIAN_KARTU} className="bento-sorotan">
          <Card className="kartu-sorotan-daftar">
            <SorotanKelurahan
              risiko={risikoWarna}
              indeksKelurahan={indeksKelurahan}
              parameter={color}
              memuat={memuatData}
              labelTanggal={label}
              onPilih={pilihKelurahan}
            />
          </Card>
        </motion.div>
      </motion.div>
    </div>
  )
}
