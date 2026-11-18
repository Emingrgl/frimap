import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode, Stop } from '../../types';
import { isoToDisplay } from '../../utils/format';
import { TransitSummaryRow } from '../transport/TransitSummaryRow';

interface StopRowProps {
  stop: Stop;
  index: number;
  next: Stop | undefined;
  currency: CurrencyCode;
  onPress: () => void;
  onDelete: () => void;
  onTransportPress: () => void;
}

export function StopRow({
  stop,
  index,
  next,
  currency,
  onPress,
  onDelete,
  onTransportPress,
}: StopRowProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  // Önbellek yalnızca hâlâ "sonraki" durağı gösteriyorsa geçerlidir.
  const transit = next && stop.transitToNext?.toStopId === next.id ? stop.transitToNext : null;

  return (
    <View style={{ marginBottom: spacing.sm }}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          backgroundColor: colors.background,
          borderRadius: radius.control,
          padding: spacing.md,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: colors.secondary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{index + 1}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[typography.subheading, { color: colors.text }]} numberOfLines={1}>
            {stop.name}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {[stop.countryCode, stop.address].filter(Boolean).join(' · ')}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Varış: {isoToDisplay(stop.arrivalDate)}
          </Text>
        </View>

        <Pressable
          onPress={onDelete}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`${stop.name} durağını sil`}
        >
          <Trash2 size={20} color={colors.danger} />
        </Pressable>
      </Pressable>

      {next ? (
        <TransitSummaryRow transit={transit} currency={currency} onPress={onTransportPress} />
      ) : null}
    </View>
  );
}
