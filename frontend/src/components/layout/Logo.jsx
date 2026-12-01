import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import '../../styles/components/layout.css'

// Logo aplikasi (LogoOg.svg) beserta nama; teks bisa disembunyikan untuk rail
export default function Logo({ to = '/', tampilTeks = true, terang = false }) {
  const { t } = useTranslation()
  return (
    <Link to={to} className={`logo ${terang ? 'logo-terang' : ''}`} aria-label={t('umum.logo.label')}>
      <img className="logo-tanda" src={`${import.meta.env.BASE_URL}LogoOg.svg`} alt="" width="40" height="40" />
      {tampilTeks && (
        <span className="logo-teks">
          {t('umum.logo.nama')}
          <span className="logo-sub">{t('umum.logo.sub')}</span>
        </span>
      )}
    </Link>
  )
}
