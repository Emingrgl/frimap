import React from 'react';
import { Text, View } from 'react-native';
import { Calendar, Droplets, Info, Thermometer, Wind } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { StopWeather } from '../../types/weather';
import { isoToDisplay } from '../../utils/format';
import { WeatherIcon } from './WeatherIcon';

interface WeatherCardProps {
  weather: StopWeather;
  selectedDate?: string;
}

export function WeatherCard({ weather, selectedDate }: WeatherCardProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const forecast = weather.arrivalForecast;
  if (!forecast) return null;

  const displayedDate = selectedDate || forecast.date || weather.arrivalDate;
  const isToday = displayedDate === weather.daily[0]?.date;
  const showCurrentTemp = isToday && weather.currentTemp !== undefined;
  const isArrivalDay = displayedDate === weather.arrivalDate;

  return (
    <View
      style={[
        shadow.card,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          marginBottom: spacing.md,
        },
      ]}
    >
      {/* Üst Başlık: Şehir ve Varış Tarihi */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.heading, { color: colors.text }]} numberOfLines={1}>
            {weather.stopName}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs }}>
            <Calendar size={14} color={colors.textMuted} />
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {isArrivalDay
                ? `Varış: ${isoToDisplay(displayedDate)}`
                : `Seçili gün: ${isoToDisplay(displayedDate)} (Varış: ${isoToDisplay(weather.arrivalDate)})`}
            </Text>
          </View>
        </View>

        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <WeatherIcon condition={forecast.condition} size={44} />
        </View>
      </View>

      {/* Sıcaklık ve Durum */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginVertical: spacing.md,
        }}
      >
        <View>
          <Text style={{ fontSize: 38, fontWeight: '800', color: colors.text }}>
            {showCurrentTemp ? `${weather.currentTemp}°` : `${forecast.tempMax}°`}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {showCurrentTemp ? 'Şu anki sıcaklık' : 'Beklenen en yüksek'}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.subheading, { color: colors.text, fontWeight: '700' }]}>
            {forecast.label}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Gündüz {forecast.tempMax}° / Gece {forecast.tempMin}°
          </Text>
        </View>
      </View>

      {/* İkincil Metrikler (Yağış, Rüzgar, Aralık) */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-around',
          backgroundColor: colors.background,
          borderRadius: radius.control,
          paddingVertical: spacing.md,
          marginTop: spacing.sm,
        }}
      >
        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <Droplets size={18} color={colors.primary} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>Yağış İhtimali</Text>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
            %{forecast.precipitationProbMax}
          </Text>
        </View>

        <View style={{ width: 1, backgroundColor: colors.border }} />

        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <Wind size={18} color={colors.secondary} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>Rüzgar Hızı</Text>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
            {forecast.windSpeedMax} km/s
          </Text>
        </View>

        <View style={{ width: 1, backgroundColor: colors.border }} />

        <View style={{ alignItems: 'center', gap: spacing.xs }}>
          <Thermometer size={18} color={colors.warning} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>Sıcaklık Farkı</Text>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
            {forecast.tempMax - forecast.tempMin}°C
          </Text>
        </View>
      </View>

      {/* Bilgilendirme Notu */}
      {weather.note ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            backgroundColor: colors.primarySoft,
            borderRadius: radius.control,
            padding: spacing.md,
            marginTop: spacing.md,
          }}
        >
          <Info size={16} color={colors.primary} />
          <Text style={[typography.caption, { color: colors.text, flex: 1 }]}>
            {weather.note}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
