import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode } from '../../types';
import type { TransportOption } from '../../types/transport';
import { convertCurrency } from '../../utils/currency';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/format';
import type { TicketLink } from '../../utils/ticketLinks';
import { Button } from '../common/Button';
import { MODE_LABELS, ModeIcon } from './ModeIcon';

interface TransportOptionCardProps {
  option: TransportOption;
  currency: CurrencyCode;
  showTry: boolean;
  selected: boolean;
  saving: boolean;
  canSelect: boolean;
  links: TicketLink[];
  onSelect: () => void;
  onOpenLink: (url: string) => void;
}

export function TransportOptionCard({
  option,
  currency,
  showTry,
  selected,
  saving,
  canSelect,
  links,
  onSelect,
  onOpenLink,
}: TransportOptionCardProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;
  const tint = option.available ? colors.primary : colors.textMuted;

  return (
    <View
      style={[
        shadow.card,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          marginBottom: spacing.md,
          opacity: option.available ? 1 : 0.6,
          borderWidth: selected ? 2 : 0,
          borderColor: colors.primary,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <ModeIcon mode={option.mode} color={tint} size={22} />
        <Text style={[typography.subheading, { color: colors.text, flex: 1 }]}>
          {MODE_LABELS[option.mode]}
        </Text>
        {option.available ? (
          <View
            style={{
              backgroundColor: colors.warning,
              borderRadius: radius.pill,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
            }}
          >
            <Text style={[typography.caption, { color: '#0F172A' }]}>≈ Tahmini</Text>
          </View>
        ) : null}
        {selected ? <CheckCircle2 size={20} color={colors.success} /> : null}
      </View>

      {option.available ? (
        <>
          {option.detail ? (
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
              Hat: {option.detail}
            </Text>
          ) : null}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.md }}>
            <View>
              <Text style={[typography.caption, { color: colors.textMuted }]}>Süre</Text>
              <Text style={[typography.subheading, { color: colors.text }]}>
                {formatDuration(option.durationMin)}
              </Text>
            </View>
            <View>
              <Text style={[typography.caption, { color: colors.textMuted }]}>Mesafe</Text>
              <Text style={[typography.subheading, { color: colors.text }]}>
                {formatDistance(option.distanceKm)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>Maliyet</Text>
              <Text style={[typography.subheading, { color: colors.text }]}>
                ≈ {formatCurrency(option.estimatedCost, currency)}
              </Text>
              {showTry && currency !== 'TRY' ? (
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  ≈ {formatCurrency(convertCurrency(option.estimatedCost, currency, 'TRY'), 'TRY')}
                </Text>
              ) : null}
            </View>
          </View>

          {option.notes.map((note) => (
            <Text key={note} style={[typography.caption, { color: colors.textMuted, marginTop: spacing.sm }]}>
              • {note}
            </Text>
          ))}

          <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
            {!selected ? (
              saving ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Button label="Bu ulaşımı seç" onPress={onSelect} disabled={!canSelect} />
              )
            ) : null}

            {links.map((link) => (
              <Pressable
                key={link.url}
                accessibilityRole="link"
                onPress={() => onOpenLink(link.url)}
                hitSlop={6}
              >
                <Text style={[typography.body, { color: colors.primary, fontWeight: '600' }]}>
                  {link.label} ↗
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.sm }]}>
          {option.unavailableReason}
        </Text>
      )}
    </View>
  );
}
