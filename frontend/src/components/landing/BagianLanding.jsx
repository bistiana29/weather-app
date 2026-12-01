import { Accordion } from 'radix-ui'
import { ArrowRight, CloudSun, Mail, MapPinned, Minus, Plus, RadioTower, Satellite } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { IKON_PARAMETER } from '../peta/ikonCuaca'
import PetaMini from '../peta/PetaMini'
import PesanWA, { PesanWASkeleton } from '../PesanWA'
import Button from '../ui/Button'
import Card from '../ui/Card'
import SearchInput from '../ui/SearchInput'
import Skeleton from '../ui/Skeleton'
import { buatFormat, useFormat } from '../../lib/format'
import { PARAMETER, PARAMETER_PETA, urlPeta } from '../../lib/kategori'
import { EMAIL_KONTAK, LANGKAH, PERTANYAAN } from '../../lib/landing'
import '../../styles/pages/Landing.css'

// Bagian-bagian beranda (section di bawah hero); menerima data dari useDataLanding

// Potongan UI nyata di bawah tiap langkah cara kerja: sumber data, parameter, peta, dan pesan
function FragmenLangkah({ kunci, geojson, risikoHujan, besok }) {
  const { t, i18n } = useTranslation()
  const f = useFormat()
  if (kunci === 'kumpul') {
    return (
      <ul className="fragmen-daftar">
        {[
          ['NASA POWER', Satellite],
          ['Open-Meteo', CloudSun],
        ].map(([nama, Ikon]) => (
          <li key={nama}>
            <Ikon size={16} />
            <span>{nama}</span>
            <span className="fragmen-meta">{t('landing.cara.fragmen.perJam')}</span>
          </li>
        ))}
        <li>
          <MapPinned size={16} />
          <span>{t('landing.cara.fragmen.titik', { n: 153 })}</span>
        </li>
      </ul>
    )
  }
  if (kunci === 'prediksi') {
    return (
      <ul className="fragmen-daftar">
        {PARAMETER_PETA.map((p) => {
          const Ikon = IKON_PARAMETER[p]
          return (
            <li key={p}>
              <Ikon size={16} />
              <span>{f.parameterLabel(p)}</span>
              <span className="fragmen-meta">{t('landing.cara.fragmen.jam24')}</span>
            </li>
          )
        })}
      </ul>
    )
  }
  if (kunci === 'petakan') {
    return geojson && risikoHujan ? (
      <div className="fragmen-peta">
        <PetaMini geojson={geojson} risiko={risikoHujan} parameter="hujan" label="" />
      </div>
    ) : (
      <Skeleton height={120} radius={12} />
    )
  }
  // Pesan WhatsApp selalu berbahasa Indonesia
  const tId = i18n.getFixedT('id')
  return (
    <div className="fragmen-pesan" lang="id">
      <p className="fragmen-pesan-judul">{tId('pesanWa.judul')}</p>
      <p>{tId('pesanWa.sub', { tanggal: buatFormat(tId, 'id').tanggalRingkas(besok) })}</p>
      <span className="fragmen-pesan-jam">12.00</span>
    </div>
  )
}

// Kartu satu parameter: kepala (ikon, nama, satuan) dengan tautan peta di kanan, lalu kategori Tabel 2.1
export function KartuParameter({ parameter, besok }) {
  const { t } = useTranslation()
  const f = useFormat()
  const Ikon = IKON_PARAMETER[parameter]
  return (
    <Card as="article" className="kartu-parameter">
      <div className="kartu-parameter-kepala">
        <span className="kartu-parameter-ikon" aria-hidden="true">
          <Ikon size={22} />
        </span>
        <div>
          <h3>{f.parameterJudul(parameter)}</h3>
          <p className="teks-sekunder">{t('landing.parameter.satuan', { satuan: t(`satuan.${parameter}`) })}</p>
        </div>
      </div>
      <Link to={urlPeta({ color: parameter, date: besok })} className="kartu-parameter-tautan">
        {t('landing.parameter.lihatPeta')}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <ol className="skala-kategori" aria-label={t('landing.parameter.kategori')}>
        {PARAMETER[parameter].kategori.map((k) => (
          <li key={k.label}>
            <span className="skala-warna" style={{ background: k.warna }} aria-hidden="true" />
            <span className="skala-label">{f.kategori(parameter, k.label)}</span>
            <span className="skala-rentang">{f.rentang(k.rentang)}</span>
          </li>
        ))}
      </ol>
      {parameter === 'hujan' && <p className="kartu-parameter-catatan">{t('landing.parameter.catatanHujan')}</p>}
    </Card>
  )
}

// Kolom cari kelurahan dan tombol buka peta risiko
export function PencarianKelurahan({ data }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <>
      <SearchInput
        items={data.itemCari}
        onSelect={(item) => navigate(urlPeta({ kel: item.value, date: data.besok }))}
        placeholder={t('landing.hero.cariPlaceholder')}
        label={t('landing.hero.cariLabel')}
        labelTampil
      />
      <Button as={Link} to={urlPeta({ date: data.besok })} ikonKanan={ArrowRight} className="hero-tombol">
        {t('landing.hero.bukaPeta')}
      </Button>
    </>
  )
}

// Bento tentang sistem: cakupan wilayah (dengan peta batas), sumber data, pembaruan dan keterbatasan
export function TentangGrid({ data }) {
  const { t } = useTranslation()
  return (
    <div className="tentang-grid">
      <Card variant="sorotan" className="tentang-kartu tentang-cakupan">
        <h3>{t('landing.tentang.cakupanJudul')}</h3>
        <div className="tentang-cakupan-isi">
          <div className="tentang-angka">
            <p>
              {data.jumlahKelurahan ? <span className="angka-utama">{data.jumlahKelurahan}</span> : <Skeleton width={96} height={48} radius={10} />}
              <span>{t('landing.tentang.kelurahan')}</span>
            </p>
            <p>
              {data.jumlahKecamatan ? <span className="angka-utama">{data.jumlahKecamatan}</span> : <Skeleton width={64} height={48} radius={10} />}
              <span>{t('landing.tentang.kecamatan')}</span>
            </p>
          </div>
          <div className="tentang-peta">
            {data.geojson && <PetaMini geojson={data.geojson} risiko={null} parameter="hujan" label={t('landing.tentang.petaAlt')} />}
          </div>
        </div>
        <p className="tentang-cakupan-teks">{t('landing.tentang.cakupanTeks')}</p>
      </Card>
      <Card className="tentang-kartu tentang-sumber">
        <h3>{t('landing.tentang.sumberJudul')}</h3>
        <p>{t('landing.tentang.sumberTeks')}</p>
        <ul className="tentang-label">
          {[
            ['NASA POWER', Satellite],
            ['Open-Meteo', CloudSun],
            [t('landing.tentang.stasiunBmkg'), RadioTower],
          ].map(([nama, Ikon]) => (
            <li key={nama}>
              <Ikon size={18} aria-hidden="true" />
              {nama}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="tentang-kartu tentang-batas">
        <h3>{t('landing.tentang.batasJudul')}</h3>
        <p>{t('landing.tentang.batasTeks')}</p>
      </Card>
    </div>
  )
}

// Empat langkah cara kerja dengan potongan UI nyata di kaki tiap langkah
export function LangkahKerja({ data }) {
  const { t } = useTranslation()
  return (
    <ol className="cara-kerja-langkah">
      {LANGKAH.map(({ kunci, ikon: Ikon }, i) => (
        <li key={kunci} className="langkah">
          <span className="langkah-simpul" aria-hidden="true">
            <Ikon size={26} />
          </span>
          <span className="langkah-nomor">{t('landing.cara.langkahKe', { n: i + 1 })}</span>
          <h3>{t(`landing.cara.${kunci}.judul`)}</h3>
          <p>{t(`landing.cara.${kunci}.teks`)}</p>
          <div className="langkah-fragmen" aria-hidden="true">
            <FragmenLangkah kunci={kunci} geojson={data.geojson} risikoHujan={data.risikoHujan} besok={data.besok} />
          </div>
        </li>
      ))}
    </ol>
  )
}

// Grid empat parameter: hujan di kiri, tiga kartu ringkas di kanan
export function ParameterGrid({ data }) {
  return (
    <div className="parameter-grid">
      {PARAMETER_PETA.map((p) => (
        <div key={p} className={`parameter-sel parameter-sel-${p}`}>
          <KartuParameter parameter={p} besok={data.besok} />
        </div>
      ))}
    </div>
  )
}

// Langkah mendaftar peringatan WA, catatan bahasa, dan tombol ajakan sesuai status login
export function LangkahPeringatan({ data }) {
  const { t, i18n } = useTranslation()
  return (
    <>
      <ol className="peringatan-langkah">
        {['pilih', 'verifikasi', 'terima'].map((k) => (
          <li key={k}>{t(`landing.wa.langkah.${k}`)}</li>
        ))}
      </ol>
      {i18n.language !== 'id' && <p className="teks-sekunder peringatan-catatan">{t('landing.wa.catatanBahasa')}</p>}
      {data.ajakan && (
        <Button as={Link} to={data.ajakan.to} ikonKanan={ArrowRight}>
          {data.ajakan.label}
        </Button>
      )}
    </>
  )
}

// Panel obrolan berisi contoh pesan peringatan WA
export function PanelPesanWA({ data }) {
  const { t } = useTranslation()
  return (
    <div className="peringatan-pesan">
      <div className="peringatan-obrolan-kepala" aria-hidden="true">
        <span className="peringatan-obrolan-avatar">
          <img src={`${import.meta.env.BASE_URL}LogoOg.svg`} alt="" width="26" height="26" />
        </span>
        <span>
          <strong>{t('landing.wa.pengirim')}</strong>
          <span className="peringatan-obrolan-meta">{t('landing.wa.dikirim')}</span>
        </span>
      </div>
      <div className="peringatan-obrolan-isi">
        {data.contohPesan ? <PesanWA pesan={data.contohPesan} tgl={data.besok} label={t('landing.wa.contohAria')} /> : <PesanWASkeleton />}
      </div>
    </div>
  )
}

// Kartu kontak email dan daftar accordion FAQ (tinggi kartu mengikuti daftar)
export function IsiFaq() {
  const { t } = useTranslation()
  return (
    <>
      <aside className="faq-ajakan" aria-labelledby="faq-ajakan-judul">
        <Card variant="sorotan" className="faq-ajakan-kartu">
          <div className="faq-ajakan-isi">
            <span className="faq-ajakan-ikon" aria-hidden="true">
              <Mail size={28} />
            </span>
            <h3 id="faq-ajakan-judul">{t('landing.faq.ajakan.judul')}</h3>
            <p>
              <Trans i18nKey="landing.faq.ajakan.teks" values={{ email: EMAIL_KONTAK }} components={{ email: <span className="faq-ajakan-email" /> }} />
            </p>
          </div>
          <Button
            as="a"
            href={`mailto:${EMAIL_KONTAK}?subject=${encodeURIComponent(t('landing.faq.ajakan.subjek'))}`}
            variant="terang"
            ikon={Mail}
            className="faq-ajakan-tombol"
          >
            {t('landing.faq.ajakan.tombol')}
          </Button>
        </Card>
      </aside>
      <div className="faq-isi">
        <Accordion.Root type="single" collapsible defaultValue={PERTANYAAN[0]} className="faq-daftar">
          {PERTANYAAN.map((k) => (
            <Accordion.Item key={k} value={k} className="faq-item">
              <Accordion.Header asChild>
                <h3>
                  <Accordion.Trigger className="faq-pemicu">
                    <span className="faq-tanya">{t(`landing.faq.${k}.tanya`)}</span>
                    <span className="faq-tanda" aria-hidden="true">
                      <Plus size={18} className="faq-tanda-buka" />
                      <Minus size={18} className="faq-tanda-tutup" />
                    </span>
                  </Accordion.Trigger>
                </h3>
              </Accordion.Header>
              <Accordion.Content className="faq-jawab">
                <p>{t(`landing.faq.${k}.jawab`)}</p>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </>
  )
}
