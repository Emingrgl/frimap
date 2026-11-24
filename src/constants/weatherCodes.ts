import type { WeatherMeta } from '../types/weather';

export const WMO_WEATHER_CODES: Record<number, WeatherMeta> = {
  0: { label: 'Açık ve Güneşli', condition: 'clear', iconName: 'Sun' },
  1: { label: 'Çoğunlukla Açık', condition: 'clear', iconName: 'Sun' },
  2: { label: 'Parçalı Bulutlu', condition: 'partly_cloudy', iconName: 'CloudSun' },
  3: { label: 'Çok Bulutlu / Kapalı', condition: 'cloudy', iconName: 'Cloud' },
  45: { label: 'Sisli', condition: 'fog', iconName: 'CloudFog' },
  48: { label: 'Yoğun Sisli ve Kırağılı', condition: 'fog', iconName: 'CloudFog' },
  51: { label: 'Hafif Çisenti', condition: 'drizzle', iconName: 'CloudDrizzle' },
  53: { label: 'Çisenti', condition: 'drizzle', iconName: 'CloudDrizzle' },
  55: { label: 'Yoğun Çisenti', condition: 'drizzle', iconName: 'CloudDrizzle' },
  56: { label: 'Dondurucu Çisenti', condition: 'drizzle', iconName: 'CloudDrizzle' },
  57: { label: 'Yoğun Dondurucu Çisenti', condition: 'drizzle', iconName: 'CloudDrizzle' },
  61: { label: 'Hafif Yağmurlu', condition: 'rain', iconName: 'CloudRain' },
  63: { label: 'Orta Şiddetli Yağmur', condition: 'rain', iconName: 'CloudRain' },
  65: { label: 'Kuvvetli Yağmur', condition: 'rain', iconName: 'CloudRain' },
  66: { label: 'Dondurucu Yağmur', condition: 'rain', iconName: 'CloudRain' },
  67: { label: 'Kuvvetli Dondurucu Yağmur', condition: 'rain', iconName: 'CloudRain' },
  71: { label: 'Hafif Kar Yağışlı', condition: 'snow', iconName: 'CloudSnow' },
  73: { label: 'Kar Yağışlı', condition: 'snow', iconName: 'CloudSnow' },
  75: { label: 'Yoğun Kar Yağışlı', condition: 'snow', iconName: 'CloudSnow' },
  77: { label: 'Kar Tanecikli', condition: 'snow', iconName: 'CloudSnow' },
  80: { label: 'Hafif Sağanak Yağış', condition: 'rain', iconName: 'CloudRain' },
  81: { label: 'Sağanak Yağışlı', condition: 'rain', iconName: 'CloudRain' },
  82: { label: 'Şiddetli Sağanak Yağış', condition: 'rain', iconName: 'CloudRain' },
  85: { label: 'Hafif Kar Sağanağı', condition: 'snow', iconName: 'CloudSnow' },
  86: { label: 'Kuvvetli Kar Sağanağı', condition: 'snow', iconName: 'CloudSnow' },
  95: { label: 'Gök Gürültülü Fırtına', condition: 'thunderstorm', iconName: 'CloudLightning' },
  96: { label: 'Dolu ve Gök Gürültülü Fırtına', condition: 'thunderstorm', iconName: 'CloudLightning' },
  99: { label: 'Şiddetli Dolulu Fırtına', condition: 'thunderstorm', iconName: 'CloudLightning' },
};

export const DEFAULT_WEATHER_META: WeatherMeta = {
  label: 'Bilinmeyen Hava Koşulu',
  condition: 'partly_cloudy',
  iconName: 'CloudSun',
};

export function getWeatherMeta(code: number): WeatherMeta {
  return WMO_WEATHER_CODES[code] ?? DEFAULT_WEATHER_META;
}
