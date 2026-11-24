export type WeatherCondition =
  | 'clear'
  | 'partly_cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm';

export interface WeatherMeta {
  label: string;
  condition: WeatherCondition;
  iconName: string;
}

export interface DayForecast {
  date: string; // ISO YYYY-MM-DD
  weatherCode: number;
  condition: WeatherCondition;
  label: string;
  tempMax: number;
  tempMin: number;
  precipitationProbMax: number; // %
  windSpeedMax: number; // km/h
  precipitationSum: number; // mm
}

export interface StopWeather {
  stopId: string;
  stopName: string;
  countryCode: string;
  arrivalDate: string;
  currentTemp?: number;
  arrivalForecast: DayForecast | null;
  daily: DayForecast[];
  isHistoricalOrFallback: boolean;
  note: string | null;
}

export type ActivityCategory = 'outdoor' | 'indoor' | 'food' | 'culture' | 'warning';

export type ActivitySuitability = 'highly_recommended' | 'recommended' | 'caution';

export interface ActivitySuggestion {
  id: string;
  title: string;
  description: string;
  category: ActivityCategory;
  badge: string;
  suitability: ActivitySuitability;
}
