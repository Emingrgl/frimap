import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { TripStatus } from '../../utils/trips';

const LABELS: Record<TripStatus, string> = {
  upcoming: 'Yaklaşan',
  ongoing: 'Devam ediyor',
  past: 'Tamamlandı',
};

export function TripStatusBadge({ status }: { status: TripStatus }) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const palette: Record<TripStatus, { bg: string; fg: string }> = {
    upcoming: { bg: colors.primarySoft, fg: colors.primary },
    ongoing: { bg: colors.success, fg: '#FFFFFF' },
    past: { bg: colors.border, fg: colors.textMuted },
  };

  return (
    <View
      style={{
        backgroundColor: palette[status].bg,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={[typography.caption, { color: palette[status].fg }]}>{LABELS[status]}</Text>
    </View>
  );
}
