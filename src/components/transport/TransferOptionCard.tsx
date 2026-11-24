import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { ArrowRight, CheckCircle2, Clock, GitMerge, MapPin } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode } from '../../types';
import type { TransferOption } from '../../types/transport';
import { convertCurrency } from '../../utils/currency';
import { formatCurrency, formatDistance, formatDuration } from '../../utils/format';
import { Button } from '../common/Button';
import { MODE_LABELS, ModeIcon } from './ModeIcon';

interface TransferOptionCardProps {
  transfer: TransferOption;
  currency: CurrencyCode;
  showTry: boolean;
  selected: boolean;
  saving: boolean;
  canSelect: boolean;
  onSelect: () => void;
  onOpenLink: (url: string) => void;
}

export function TransferOptionCard({
  transfer,
  currency,
  showTry,
  selected,
  saving,
  canSelect,
  onSelect,
  onOpenLink,
}: TransferOptionCardProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const rome2rioUrl = `https://www.rome2rio.com/s/${encodeURIComponent(transfer.legs[0]?.fromName ?? '')}/${encodeURIComponent(transfer.legs[transfer.legs.length - 1]?.toName ?? '')}`;

  return (
    <View
      style={[
        shadow.card,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          marginBottom: spacing.md,
          borderWidth: selected ? 2 : 1,
          borderColor: selected ? colors.secondary : colors.border,
        },
      ]}
    >
      {/* Başlık ve Rozet */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 }}>
          <GitMerge size={20} color={colors.secondary} />
          <Text style={[typography.subheading, { color: colors.text, fontWeight: '700', flex: 1 }]} numberOfLines={1}>
            {transfer.title}
          </Text>
        </View>

        <View
          style={{
            backgroundColor: colors.secondarySoft,
            borderRadius: radius.pill,
            paddingHorizontal: spacing.sm,
            paddingVertical: 3,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.secondary }}>
            {transfer.badge}
          </Text>
        </View>

        {selected ? <CheckCircle2 size={20} color={colors.success} /> : null}
      </View>

      {/* Aktarma Özeti Metrikleri */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          backgroundColor: colors.background,
          borderRadius: radius.control,
          padding: spacing.md,
          marginTop: spacing.md,
          marginBottom: spacing.md,
        }}
      >
        <View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Toplam Süre</Text>
          <Text style={[typography.subheading, { color: colors.text, fontWeight: '700' }]}>
            {formatDuration(transfer.totalDurationMin)}
          </Text>
        </View>
        <View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Toplam Mesafe</Text>
          <Text style={[typography.subheading, { color: colors.text, fontWeight: '700' }]}>
            {formatDistance(transfer.totalDistanceKm)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Tahmini Maliyet</Text>
          <Text style={[typography.subheading, { color: colors.secondary, fontWeight: '800' }]}>
            ≈ {formatCurrency(transfer.estimatedCost, currency)}
          </Text>
          {showTry && currency !== 'TRY' ? (
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              ≈ {formatCurrency(convertCurrency(transfer.estimatedCost, currency, 'TRY'), 'TRY')}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Adım Adım Güzergâh (Timeline) */}
      <View style={{ gap: spacing.sm, marginVertical: spacing.xs }}>
        {transfer.legs.map((leg, idx) => (
          <View key={`${leg.fromName}-${leg.toName}-${idx}`}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: colors.surface,
                paddingVertical: spacing.xs,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ModeIcon mode={leg.mode} color={colors.primary} size={15} />
              </View>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 13 }]} numberOfLines={1}>
                    {leg.fromName}
                  </Text>
                  <ArrowRight size={12} color={colors.textMuted} />
                  <Text style={[typography.body, { color: colors.text, fontWeight: '600', fontSize: 13 }]} numberOfLines={1}>
                    {leg.toName}
                  </Text>
                </View>
                <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
                  {MODE_LABELS[leg.mode]} · {formatDistance(leg.distanceKm)} · {formatDuration(leg.durationMin)} · ≈ {formatCurrency(leg.estimatedCost, currency)}
                </Text>
              </View>
            </View>

            {/* Aktarma Noktası Belirteci */}
            {idx < transfer.legs.length - 1 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.xs,
                  marginLeft: 14,
                  paddingVertical: 2,
                  borderLeftWidth: 1.5,
                  borderLeftColor: colors.secondary,
                  paddingLeft: spacing.md,
                }}
              >
                <Clock size={12} color={colors.secondary} />
                <Text style={[typography.caption, { color: colors.secondary, fontSize: 11, fontWeight: '600' }]}>
                  {transfer.transferWaitMin} dk aktarma payı
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      {/* Notlar */}
      {transfer.notes.map((note) => (
        <Text key={note} style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
          • {note}
        </Text>
      ))}

      {/* Aksiyon Butonları */}
      <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
        {!selected ? (
          saving ? (
            <ActivityIndicator color={colors.secondary} />
          ) : (
            <Button
              label="Bu aktarmalı seçeneği seç"
              onPress={onSelect}
              disabled={!canSelect}
              variant="primary"
            />
          )
        ) : null}

        <Pressable
          accessibilityRole="link"
          onPress={() => onOpenLink(rome2rioUrl)}
          hitSlop={6}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
        >
          <MapPin size={14} color={colors.primary} />
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
            Rome2Rio’da aktarma detaylarını gör ↗
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
