import { getWeatherMeta } from '../constants/weatherCodes';
import type { Stop } from '../types';
import type { DayForecast, StopWeather } from '../types/weather';
import { todayIso as getLocalTodayIso } from '../utils/trips';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 dakika
const TIMEOUT_MS = 10_000;

interface CacheEntry {
  timestamp: number;
  data: StopWeather;
}

const memoryCache = new Map<string, CacheEntry>();

function getCacheKey(lat: number, lng: number, arrivalDate: string): string {
  return `${lat.toFixed(2)},${lng.toFixed(2)}_${arrivalDate}`;
}

interface OpenMeteoResponse {
  current_weather?: {
    temperature: number;
    windspeed: number;
    weathercode: number;
    time: string;
  };
  daily?: {
    time: string[];
    weathercode: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: (number | null)[];
    windspeed_10m_max?: (number | null)[];
    precipitation_sum?: (number | null)[];
  };
}

/**
 * Open-Meteo API'sinden (API anahtarı gerektirmez) durağın konumu için 16 günlük
 * hava durumu tahminini çeker. Varış tarihi (arrivalDate) ile eşleşen günü tespit eder.
 */
export async function fetchStopWeather(
  stop: Stop,
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<StopWeather> {
  const cacheKey = getCacheKey(stop.location.lat, stop.location.lng, stop.arrivalDate);
  if (!forceRefresh) {
    const cached = memoryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return {
        ...cached.data,
        stopId: stop.id,
        stopName: stop.name,
        countryCode: stop.countryCode,
      };
    }
  }

  const dailyFields =
    'weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max,precipitation_sum';
  const url =
    `${OPEN_METEO_URL}?latitude=${encodeURIComponent(String(stop.location.lat))}` +
    `&longitude=${encodeURIComponent(String(stop.location.lng))}` +
    `&daily=${dailyFields}&current_weather=true&timezone=auto&forecast_days=16`;

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new Error('Hava durumu servisi zamanında yanıt vermedi.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }

  if (!response.ok) {
    throw new Error(`Hava durumu servisi hata verdi (${response.status})`);
  }

  const json = (await response.json()) as OpenMeteoResponse;

  if (!json.daily || !Array.isArray(json.daily.time)) {
    throw new Error('Hava durumu verisi alınamadı');
  }

  const daily: DayForecast[] = json.daily.time.map((time, idx) => {
    const code = json.daily?.weathercode?.[idx] ?? 0;
    const meta = getWeatherMeta(code);
    return {
      date: time,
      weatherCode: code,
      condition: meta.condition,
      label: meta.label,
      tempMax: Math.round(json.daily?.temperature_2m_max?.[idx] ?? 0),
      tempMin: Math.round(json.daily?.temperature_2m_min?.[idx] ?? 0),
      precipitationProbMax: Math.round(json.daily?.precipitation_probability_max?.[idx] ?? 0),
      windSpeedMax: Math.round(json.daily?.windspeed_10m_max?.[idx] ?? 0),
      precipitationSum: Math.round((json.daily?.precipitation_sum?.[idx] ?? 0) * 10) / 10,
    };
  });

  const matchedDay = daily.find((d) => d.date === stop.arrivalDate) ?? null;
  const todayIso = getLocalTodayIso();

  let note: string | null = null;
  let isHistoricalOrFallback = false;

  if (matchedDay) {
    note = `Varış gününüz (${stop.arrivalDate}) için resmi tahmin verisidir.`;
  } else if (stop.arrivalDate < todayIso) {
    note = `Varış tarihi geçmişte kaldığı için güncel ve yaklaşan hava durumu gösterilmektedir.`;
    isHistoricalOrFallback = true;
  } else {
    note = `Varış tarihi 16 günlük tahmin ufkunun ötesinde. Güncel ve dönemsel tahminler baz alınmaktadır.`;
    isHistoricalOrFallback = true;
  }

  const result: StopWeather = {
    stopId: stop.id,
    stopName: stop.name,
    countryCode: stop.countryCode,
    arrivalDate: stop.arrivalDate,
    currentTemp: json.current_weather ? Math.round(json.current_weather.temperature) : undefined,
    arrivalForecast: matchedDay ?? daily[0] ?? null,
    daily,
    isHistoricalOrFallback,
    note,
  };

  memoryCache.set(cacheKey, { timestamp: Date.now(), data: result });
  return result;
}
