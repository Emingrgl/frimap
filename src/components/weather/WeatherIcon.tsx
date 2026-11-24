import React from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react-native';
import type { WeatherCondition } from '../../types/weather';

interface WeatherIconProps {
  condition: WeatherCondition;
  size?: number;
  color?: string;
}

export function WeatherIcon({ condition, size = 24, color }: WeatherIconProps) {
  switch (condition) {
    case 'clear':
      return <Sun size={size} color={color ?? '#F59E0B'} />;
    case 'partly_cloudy':
      return <CloudSun size={size} color={color ?? '#38BDF8'} />;
    case 'cloudy':
      return <Cloud size={size} color={color ?? '#94A3B8'} />;
    case 'fog':
      return <CloudFog size={size} color={color ?? '#64748B'} />;
    case 'drizzle':
      return <CloudDrizzle size={size} color={color ?? '#0284C7'} />;
    case 'rain':
      return <CloudRain size={size} color={color ?? '#0284C7'} />;
    case 'snow':
      return <CloudSnow size={size} color={color ?? '#67E8F9'} />;
    case 'thunderstorm':
      return <CloudLightning size={size} color={color ?? '#8B5CF6'} />;
  }
}
