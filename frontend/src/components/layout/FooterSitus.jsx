import { ShieldAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import '../../styles/components/situs.css'

const BASE = import.meta.env.BASE_URL
const POIN_KETENTUAN = ['prediksi', 'data', 'jadwal', 'kendali']

// Kaki footer: wordmark putih dan hak cipta
function KakiFooter() {
  const { t } = useTranslation()
  return (
    <div className="lb-tnc-kaki">
      <img src={`${BASE}WordmarkOg-MonoWhite.svg`} alt={t('landingBaru.merekLabel')} width="120" height="36" />
      <p>{t('umum.hakCipta')}</p>
    </div>
  )
}

// Footer situs: lengkap dengan Syarat & Ketentuan (#tnc) hanya di beranda; halaman lain cukup disclaimer, sumber data, dan hak cipta
export default function FooterSitus() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  if (pathname !== '/') {
    return (
      <footer className="lb-tnc lb-tnc-ringkas">
        <div className="lb-tnc-wrap">
          <div className="lb-tnc-ringkas-info">
            <ShieldAlert size={20} aria-hidden="true" />
            <p>
              <strong>{t('umum.disclaimer')}</strong> {t('umum.footer.sumber')}
            </p>
          </div>
          <KakiFooter />
        </div>
      </footer>
    )
  }

  return (
    <footer id="tnc" className="lb-tnc" aria-labelledby="lb-tnc-judul">
      <div className="lb-tnc-wrap">
        <div className="lb-tnc-ketentuan">
          <h2 id="lb-tnc-judul">{t('landingBaru.tnc.judul')}</h2>
          <p>{t('landingBaru.tnc.teks')}</p>
          <ol className="lb-tnc-daftar">
            {POIN_KETENTUAN.map((kunci) => (
              <li key={kunci}>{t(`auth.daftar.ketentuan.${kunci}`)}</li>
            ))}
          </ol>
        </div>
        <aside className="lb-tnc-disclaimer" aria-labelledby="lb-disclaimer-judul">
          <ShieldAlert size={24} aria-hidden="true" />
          <h3 id="lb-disclaimer-judul">{t('landingBaru.tnc.disclaimerJudul')}</h3>
          <p>{t('umum.disclaimer')}</p>
          <p>{t('umum.footer.sumber')}</p>
        </aside>
        <KakiFooter />
      </div>
    </footer>
  )
}
