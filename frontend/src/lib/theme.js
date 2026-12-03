import { WARNA_DATA } from './kategori'

// Salinan token warna (styles/tokens.css) untuk pustaka yang butuh nilai warna langsung: Leaflet dan Recharts
export const WARNA = {
  navy: '#1B365D',
  biru: '#005A9C',
  teksSekunder: '#4A5D78',
  garis: '#C9DBE8',
  garisKuat: '#8FA8BF',
  gridGrafik: '#D7E4EE',
  areaPrediksi: '#DCEFF7',
  kosong: '#E4EBF0',
  batasData: '#9AA3AE',
  ambang: WARNA_DATA.ekstrem,
}

// Gaya label sumbu grafik (12 px agar tetap terbaca)
export const SUMBU_GRAFIK = { fontSize: 13, fill: WARNA.teksSekunder }

// Varian motion untuk grid kartu yang muncul berurutan
export const VARIAN_GRID = {
  awal: {},
  tampil: { transition: { staggerChildren: 0.05 } },
}

export const VARIAN_KARTU = {
  awal: { opacity: 0, y: 12 },
  tampil: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
}

// Konfigurasi viewport dan varian animasi muncul saat bagian beranda digulir ke layar
export const VIEWPORT_GULIR = { once: true, amount: 'some', margin: '0px 0px -48px 0px' }

export const VARIAN_MUNCUL = {
  awal: { opacity: 0, y: 18 },
  tampil: { opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] } },
}

export const VARIAN_STAGGER = {
  awal: {},
  tampil: { transition: { staggerChildren: 0.06 } },
}

export const VARIAN_ITEM = {
  awal: { opacity: 0, y: 16 },
  tampil: { opacity: 1, y: 0, transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] } },
}
