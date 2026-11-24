import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { DayForecast } from '../../types/weather';
import { WeatherIcon } from './WeatherIcon';

interface DailyForecastBarProps {
  daily: DayForecast[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

function formatDayLabel(isoDate: string): { dayName: string; dayNum: string } {
  const parts = isoDate.split('-');
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  const dayName = DAYS_SHORT[date.getUTCDay()] ?? '';
  const dayNum = parts[2] ?? '';
  return { dayName, dayNum };
}

export function DailyForecastBar({ daily, selectedDate, onSelectDate }: DailyForecastBarProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  return (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={[typography.subheading, { color: colors.text, marginBottom: spacing.sm }]}>
        Günlük Tahmin (16 Gün)
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm }}
      >
        {daily.map((item) => {
          const isSelected = item.date === selectedDate;
          const { dayName, dayNum } = formatDayLabel(item.date);

          return (
            <Pressable
              key={item.date}
              onPress={() => onSelectDate(item.date)}
              style={{
                alignItems: 'center',
                paddingVertical: spacing.md,
                paddingHorizontal: spacing.md,
                borderRadius: radius.control,
                backgroundColor: isSelected ? colors.primary : colors.surface,
                borderWidth: isSelected ? 0 : 1,
                borderColor: colors.border,
                minWidth: 64,
                gap: spacing.xs,
              }}
            >
              <Text
                style={[
                  typography.caption,
                  { color: isSelected ? '#FFFFFF' : colors.textMuted, fontWeight: '700' },
                ]}
              >
                {dayName}
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: isSelected ? '#FFFFFF' : colors.text, fontSize: 11 },
                ]}
              >
                {dayNum}
              </Text>

              <WeatherIcon
                condition={item.condition}
                size={22}
                color={isSelected ? '#FFFFFF' : undefined}
              />

              <Text
                style={[
                  typography.body,
                  { color: isSelected ? '#FFFFFF' : colors.text, fontWeight: '700', fontSize: 13 },
                ]}
              >
                {item.tempMax}°
              </Text>

              <Text
                style={[
                  typography.caption,
                  { color: isSelected ? 'rgba(255,255,255,0.8)' : colors.textMuted, fontSize: 11 },
                ]}
              >
                {item.tempMin}°
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
