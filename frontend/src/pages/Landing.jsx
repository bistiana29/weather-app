import { ArrowRight, ChevronDown } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import JudulHalaman from '../components/JudulHalaman'
import { IKON_PARAMETER } from '../components/peta/ikonCuaca'
import {
  IsiFaq,
  LangkahKerja,
  LangkahPeringatan,
  PanelPesanWA,
  ParameterGrid,
  PencarianKelurahan,
  TentangGrid,
} from '../components/landing/BagianLanding'
import { VARIAN_GRID, VARIAN_KARTU } from '../lib/animasi'
import { useFormat } from '../lib/format'
import { JENIS_KEJADIAN, urlPeta } from '../lib/kategori'
import { useDataLanding } from '../lib/landing'
import '../styles/pages/Landing.css'

const BASE = import.meta.env.BASE_URL

// Panel ringkasan esok hari: 4 segmen dalam satu strip bergaris tipis, jumlah kelurahan per jenis kejadian dari ringkasanDari
function RingkasanHero({ data }) {
  const { t } = useTranslation()
  const f = useFormat()
  const total = data.jumlahKelurahan
  return (
    <ul className="lb-ringkasan" aria-busy={!data.ringkasan}>
      {JENIS_KEJADIAN.map((j) => {
        const Ikon = IKON_PARAMETER[j.parameter]
        const jumlah = data.ringkasan?.[j.kunci]
        const siap = jumlah != null && total
        return (
          <li key={j.kunci} className={jumlah === 0 ? 'lb-ringkasan-nol' : undefined}>
            <Link to={urlPeta({ color: j.parameter, date: data.besok })} className="lb-ringkasan-kartu">
              <span className="lb-ringkasan-angka">
                {siap ? <strong>{f.angka(jumlah)}</strong> : <span className="lb-ringkasan-tunggu" />}
                <span>{t('landingBaru.hero.dariTotal', { total: total || '–' })}</span>
              </span>
              <span className="lb-ringkasan-kepala">
                <Ikon size={16} aria-hidden="true" />
                {t(`kejadian.${j.kunci}.label`)}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

// Hero ringkas: judul, kartu ringkasan esok hari, dan pencarian kelurahan di atas foto udara Pasar Turi;
// foto bergerak lebih lambat dari gulir (parallax), scrim navy terarah, dan dasar memudar ke section berikutnya
function HeroRingkas({ data }) {
  const { t } = useTranslation()
  const f = useFormat()
  const ref = useRef(null)
  const kurangiGerak = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const skala = useTransform(scrollYProgress, [0, 1], [1.04, 1.12])

  return (
    <section ref={ref} id="beranda" className="lb-hero" aria-labelledby="lb-hero-judul">
      <motion.picture className="lb-hero-foto" style={kurangiGerak ? undefined : { y, scale: skala }} aria-hidden="true">
        <source media="(max-width: 640px) and (orientation: portrait)" srcSet={`${BASE}pasar-turi-sby-potret.webp`} type="image/webp" />
        <source
          srcSet={`${BASE}pasar-turi-sby-1000.webp 1000w, ${BASE}pasar-turi-sby-1600.webp 1600w, ${BASE}pasar-turi-sby-2400.webp 2400w`}
          sizes="100vw"
          type="image/webp"
        />
        <img src={`${BASE}pasar-turi-sby-1600.jpg`} alt="" fetchPriority="high" decoding="async" />
      </motion.picture>
      <div className="lb-hero-scrim" aria-hidden="true" />
      <div className="lb-hero-pudar" aria-hidden="true" />

      <div className="wrap lb-hero-wrap">
        <motion.div className="lb-hero-teks" variants={VARIAN_GRID} initial="awal" animate="tampil">
          <motion.h1 id="lb-hero-judul" variants={VARIAN_KARTU}>
            {t('landingBaru.hero.judul')}
          </motion.h1>
          <motion.div variants={VARIAN_KARTU} className="lb-hero-ringkasan">
            <p className="lb-hero-periode">
              <span>
                <Trans
                  i18nKey="landingBaru.hero.periode"
                  values={{ tanggal: f.tanggalHari(data.besok) }}
                  components={{ tebal: <strong /> }}
                />
              </span>
            </p>
            <RingkasanHero data={data} />
          </motion.div>
          <motion.div variants={VARIAN_KARTU} className="lb-hero-pencarian">
            <div className="hero-cari lb-hero-cari">
              <PencarianKelurahan data={data} />
            </div>
            <a href="#how-it-works" className="lb-hero-tautan">
              {t('landingBaru.hero.ctaCara')}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
          </motion.div>
        </motion.div>
        <a href="#about" className="lb-hero-gulir">
          <ChevronDown size={20} aria-hidden="true" />
          {t('landingBaru.hero.gulir')}
        </a>
      </div>
    </section>
  )
}

// Halaman beranda publik: hero ringkas, tentang, cara kerja dan peringatan WA, parameter, FAQ (header dan footer dari PublicLayout)
export default function Landing() {
  const data = useDataLanding()
  const { hash } = useLocation()
  const { t } = useTranslation()

  // Tautan menu dari halaman lain (/#about) menggulir ke section tujuan setelah beranda tampil
  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(decodeURIComponent(hash.slice(1)))
    target?.scrollIntoView()
  }, [hash, data.geojson])

  return (
    <div className="landing-baru">
      <JudulHalaman />
      <HeroRingkas data={data} />

      <section id="about" className="bagian-landing tentang" aria-labelledby="lb-about-judul">
        <div className="wrap">
          <div className="bagian-kepala-landing">
            <h2 id="lb-about-judul">{t('landing.tentang.judul')}</h2>
            <p>{t('landing.tentang.teks')}</p>
          </div>
          <TentangGrid data={data} />
        </div>
      </section>

      <div id="how-it-works">
        <section className="bagian-landing cara-kerja" aria-labelledby="lb-cara-judul">
          <div className="wrap">
            <div className="bagian-kepala-landing">
              <h2 id="lb-cara-judul">{t('landing.cara.judul')}</h2>
              <p>{t('landing.cara.teks')}</p>
            </div>
            <LangkahKerja data={data} />
          </div>
        </section>

        <section className="bagian-landing peringatan" aria-labelledby="lb-wa-judul">
          <div className="wrap peringatan-wrap">
            <div className="peringatan-teks">
              <h2 id="lb-wa-judul">{t('landing.wa.judul')}</h2>
              <p>{t('landing.wa.teks')}</p>
              <LangkahPeringatan data={data} />
            </div>
            <PanelPesanWA data={data} />
          </div>
        </section>
      </div>

      <section id="parameter" className="bagian-landing parameter" aria-labelledby="lb-parameter-judul">
        <div className="wrap">
          <div className="bagian-kepala-landing">
            <h2 id="lb-parameter-judul">{t('landing.parameter.judul')}</h2>
            <p>{t('landing.parameter.teks')}</p>
          </div>
          <ParameterGrid data={data} />
        </div>
      </section>

      <section id="faq" className="bagian-landing faq-bagian" aria-labelledby="faq-judul">
        <div className="wrap faq">
          <div className="faq-kepala">
            <h2 id="faq-judul">{t('landing.faq.judul')}</h2>
            <p>{t('landing.faq.teks')}</p>
          </div>
          <IsiFaq />
        </div>
      </section>
    </div>
  )
}
