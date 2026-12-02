import { CloudDrizzle, CloudFog, CloudRain, CloudRainWind, DropletOff, Eye, Thermometer, ThermometerSun, Wind } from 'lucide-react'
import { AMBANG, nilaiEkstrem } from '../../lib/kategori'

export const IKON_PARAMETER = {
  hujan: CloudRain,
  suhu: Thermometer,
  angin: Wind,
  'jarak-pandang': Eye,
}

// Ikon hujan dari intensitas saja (tanpa ikon cerah/berawan karena tidak ada data tutupan awan)
export function ikonHujan(nilai) {
  if (nilai < AMBANG.hujanRingan) return DropletOff
  if (nilai < AMBANG.hujanLebat) return CloudDrizzle
  if (nilai < AMBANG.hujanEkstrem) return CloudRain
  return CloudRainWind
}

// Ikon cuaca outline untuk satu nilai, mengikuti kategori dari kategori.js
export function ikonNilai(parameter, nilai, { normal } = {}) {
  if (parameter === 'hujan') return ikonHujan(nilai)
  const ekstrem = nilaiEkstrem(parameter, nilai, { normal })
  if (parameter === 'suhu') return ekstrem ? ThermometerSun : Thermometer
  if (parameter === 'angin') return Wind
  return ekstrem ? CloudFog : Eye
}
