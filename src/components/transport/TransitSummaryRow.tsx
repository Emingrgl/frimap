import React from 'react';
import { Pressable, Text } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode, TransitToNext } from '../../types';
import { convertCurrency } from '../../utils/currency';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/format';
import { MODE_LABELS, ModeIcon } from './ModeIcon';

interface TransitSummaryRowProps {
  transit: TransitToNext | null;
  currency: CurrencyCode;
  onPress: () => void;
}

/** Durak satırının altındaki "sonraki durağa ulaşım" özeti. */
export function TransitSummaryRow({ transit, currency, onPress }: TransitSummaryRowProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const containerStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
    marginLeft: spacing.xl,
  };

  if (!transit) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={containerStyle}>
        <Text style={[typography.caption, { color: colors.primary, flex: 1 }]}>
          Sonraki durağa ulaşım seç
        </Text>
        <ChevronRight size={16} color={colors.primary} />
      </Pressable>
    );
  }

  const cost = convertCurrency(transit.estimatedCost, transit.currency, currency);

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={containerStyle}>
      <ModeIcon mode={transit.mode} color={colors.primary} size={16} />
      <Text style={[typography.caption, { color: colors.text, flex: 1 }]} numberOfLines={1}>
        {MODE_LABELS[transit.mode]} · {formatDuration(transit.durationMin)} · {formatDistance(transit.distanceKm)} · ≈ {formatCurrency(cost, currency)}
      </Text>
      <ChevronRight size={16} color={colors.primary} />
    </Pressable>
  );
}
