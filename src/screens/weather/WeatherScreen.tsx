import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MapPin } from 'lucide-react-native';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { ActivitySuggestionsList } from '../../components/weather/ActivitySuggestionsList';
import { DailyForecastBar } from '../../components/weather/DailyForecastBar';
import { WeatherCard } from '../../components/weather/WeatherCard';
import { useTheme } from '../../context/ThemeContext';
import { useStops } from '../../hooks/useStops';
import { useTrip } from '../../hooks/useTrip';
import { useTripWeather } from '../../hooks/useTripWeather';
import type { TripStackParamList } from '../../types/navigation';
import { getSmartActivitySuggestions } from '../../utils/activityAdvisor';
import { isoToDisplay } from '../../utils/format';

type Props = NativeStackScreenProps<TripStackParamList, 'Weather'>;

export function WeatherScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const { trip, loading: tripLoading, error: tripError, retry: retryTrip } = useTrip(tripId);
  const { stops, loading: stopsLoading, error: stopsError, retry: retryStops } = useStops(tripId);

  const { weatherMap, loading: weatherLoading, error: weatherError, refresh } = useTripWeather(stops);

  const [activeStopId, setActiveStopId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // İlk durak varsayılan olarak seçilir (seçili durak silinmişse başa döner)
  const effectiveStopId =
    activeStopId && stops.some((s) => s.id === activeStopId) ? activeStopId : (stops[0]?.id ?? null);
  const activeStop = useMemo(
    () => stops.find((s) => s.id === effectiveStopId),
    [stops, effectiveStopId],
  );

  const activeWeather = activeStop ? weatherMap[activeStop.id] : null;

  // Seçili gün veya durağın varış günü
  const effectiveDate = selectedDate ?? activeWeather?.arrivalForecast?.date ?? activeWeather?.daily[0]?.date ?? '';

  const activeDayForecast = useMemo(() => {
    if (!activeWeather) return null;
    return activeWeather.daily.find((d) => d.date === effectiveDate) ?? activeWeather.arrivalForecast ?? activeWeather.daily[0] ?? null;
  }, [activeWeather, effectiveDate]);

  const activitySuggestions = useMemo(() => {
    if (!activeDayForecast) return [];
    return getSmartActivitySuggestions(activeDayForecast);
  }, [activeDayForecast]);

  if (tripLoading || stopsLoading) {
    return <LoadingView message="Hava durumu hazırlanıyor..." />;
  }

  if (tripError) {
    return <ErrorView message={tripError} onRetry={retryTrip} />;
  }

  if (stopsError) {
    return <ErrorView message={stopsError} onRetry={retryStops} />;
  }

  if (stops.length === 0) {
    return (
      <EmptyState
        title="Durak Bulunamadı"
        description="Hava durumu tahmini ve aktivite önerileri için seyahatinize en az bir durak ekleyin."
        actionLabel="Geri Dön"
        onAction={() => navigation.goBack()}
      />
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl * 2 }}
      refreshControl={
        <RefreshControl refreshing={weatherLoading} onRefresh={refresh} tintColor={colors.primary} />
      }
    >
      {/* Üst Bilgi Başlığı */}
      <View style={{ marginBottom: spacing.md }}>
        <Text style={[typography.heading, { color: colors.text }]}>
          {trip?.title ?? 'Seyahat'} · Hava Durumu
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
          Open-Meteo ile 16 günlük hava durumu ve dinamik aktivite tavsiyeleri
        </Text>
      </View>

      {/* Durak Seçim Şeridi (Yatay Kaydırmalı) */}
      <View style={{ marginBottom: spacing.lg }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
          {stops.map((stop, idx) => {
            const isSelected = stop.id === effectiveStopId;
            return (
              <Pressable
                key={stop.id}
                onPress={() => {
                  setActiveStopId(stop.id);
                  setSelectedDate(null); // Durağı değiştirince varış gününe dön
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.xs,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  borderRadius: radius.pill,
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderWidth: isSelected ? 0 : 1,
                  borderColor: colors.border,
                }}
              >
                <MapPin size={14} color={isSelected ? '#FFFFFF' : colors.textMuted} />
                <Text
                  style={[
                    typography.caption,
                    {
                      color: isSelected ? '#FFFFFF' : colors.text,
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {idx + 1}. {stop.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Hava Durumu İçeriği */}
      {weatherLoading && !activeWeather ? (
        <View style={{ padding: spacing.xxl, alignItems: 'center', gap: spacing.md }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[typography.body, { color: colors.textMuted }]}>
            {activeStop?.name} için tahminler çekiliyor...
          </Text>
        </View>
      ) : weatherError && !activeWeather ? (
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            padding: spacing.xl,
            alignItems: 'center',
            gap: spacing.md,
          }}
        >
          <Text style={[typography.body, { color: colors.danger, textAlign: 'center' }]}>
            {weatherError}
          </Text>
          <Button label="Tekrar Dene" onPress={refresh} variant="ghost" />
        </View>
      ) : activeWeather && activeDayForecast ? (
        <>
          {/* Ana Hava Durumu Kartı */}
          <WeatherCard
            weather={{
              ...activeWeather,
              arrivalForecast: activeDayForecast,
            }}
            selectedDate={effectiveDate}
          />

          {/* 16 Günlük Yatay Tahmin Şeridi */}
          <DailyForecastBar
            daily={activeWeather.daily}
            selectedDate={effectiveDate}
            onSelectDate={(date) => setSelectedDate(date)}
          />

          {/* Akıllı Aktivite Önerileri */}
          <ActivitySuggestionsList
            suggestions={activitySuggestions}
            forecastDateLabel={`${isoToDisplay(effectiveDate)} (${activeDayForecast.label})`}
          />
        </>
      ) : null}
    </ScrollView>
  );
}
