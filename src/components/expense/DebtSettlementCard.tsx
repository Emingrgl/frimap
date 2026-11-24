import React from 'react';
import { Text, View } from 'react-native';
import { ArrowRight, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode } from '../../types';
import { formatCurrency } from '../../utils/format';
import type { CollaboratorBalance, DebtSettlement } from '../../utils/budgetCalculator';
import { MemberAvatar } from '../trip/MemberAvatar';

interface DebtSettlementCardProps {
  balances: CollaboratorBalance[];
  settlements: DebtSettlement[];
  currency: CurrencyCode;
  collaboratorColors: Record<string, string>;
}

export function DebtSettlementCard({
  balances,
  settlements,
  currency,
  collaboratorColors,
}: DebtSettlementCardProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const cardBg = {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  };

  return (
    <View>
      {/* Bakiyeler */}
      <View style={cardBg}>
        <Text style={[typography.subheading, { color: colors.text, marginBottom: spacing.md }]}>
          Bireysel Bakiye
        </Text>
        {balances.map((b) => {
          const color = collaboratorColors[b.uid] ?? '#2563EB';
          const isCreditor = b.netBalance > 0.5;
          const isDebtor = b.netBalance < -0.5;
          return (
            <View
              key={b.uid}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                marginBottom: spacing.sm,
              }}
            >
              <MemberAvatar name={b.name} color={color} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                  {b.name}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Ödedi: {formatCurrency(b.totalPaid, currency)} · Pay:{' '}
                  {formatCurrency(b.fairShare, currency)}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {isCreditor ? (
                  <TrendingUp size={14} color={colors.success ?? '#10B981'} />
                ) : isDebtor ? (
                  <TrendingDown size={14} color={colors.danger} />
                ) : (
                  <CheckCircle2 size={14} color={colors.textMuted} />
                )}
                <Text
                  style={[
                    typography.caption,
                    {
                      fontWeight: '700',
                      color: isCreditor
                        ? (colors.success ?? '#10B981')
                        : isDebtor
                          ? colors.danger
                          : colors.textMuted,
                    },
                  ]}
                >
                  {isCreditor ? '+' : ''}
                  {formatCurrency(b.netBalance, currency)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Önerilen Ödemeler */}
      <View style={cardBg}>
        <Text style={[typography.subheading, { color: colors.text, marginBottom: spacing.md }]}>
          Önerilen Ödemeler
        </Text>
        {settlements.length === 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <CheckCircle2 size={18} color={colors.success ?? '#10B981'} />
            <Text style={[typography.body, { color: colors.textMuted }]}>
              Hesaplar dengelenmiş, borç yok! 🎉
            </Text>
          </View>
        ) : (
          settlements.map((s, i) => {
            const fromColor = collaboratorColors[s.fromUid] ?? '#2563EB';
            const toColor = collaboratorColors[s.toUid] ?? '#6366F1';
            return (
              <View
                key={i}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  paddingVertical: spacing.sm,
                  borderTopWidth: i > 0 ? 1 : 0,
                  borderTopColor: colors.border,
                }}
              >
                <MemberAvatar name={s.fromName} color={fromColor} size={30} />
                <View style={{ flex: 1 }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    <Text style={{ color: colors.text, fontWeight: '700' }}>{s.fromName}</Text>
                    {' → '}
                    <Text style={{ color: colors.text, fontWeight: '700' }}>{s.toName}</Text>
                  </Text>
                </View>
                <ArrowRight size={14} color={colors.textMuted} />
                <MemberAvatar name={s.toName} color={toColor} size={30} />
                <Text
                  style={[
                    typography.body,
                    { color: colors.text, fontWeight: '800', minWidth: 70, textAlign: 'right' },
                  ]}
                >
                  {formatCurrency(s.amount, currency)}
                </Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}
