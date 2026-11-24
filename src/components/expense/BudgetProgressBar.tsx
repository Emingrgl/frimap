import React from 'react';
import { Text, View } from 'react-native';
import { AlertCircle, CheckCircle, TrendingUp, Wallet } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { BudgetSummary } from '../../utils/budgetCalculator';
import { formatCurrency } from '../../utils/format';

interface BudgetProgressBarProps {
  summary: BudgetSummary;
}

export function BudgetProgressBar({ summary }: BudgetProgressBarProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const { targetBudget, currency, totalSpent, remainingBudget, spentPercentage, isExceeded } = summary;

  const barColor = isExceeded
    ? colors.danger
    : spentPercentage > 75
      ? colors.warning
      : colors.success;

  const barWidth = Math.min(100, Math.max(0, spentPercentage));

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
      {/* Üst Bilgi: Hedef ve Harcanan */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Wallet size={18} color={colors.primary} />
          <Text style={[typography.subheading, { color: colors.text }]}>Toplam Bütçe</Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: isExceeded ? '#FEE2E2' : spentPercentage > 75 ? '#FEF3C7' : '#DCFCE7',
            borderRadius: radius.pill,
            paddingHorizontal: spacing.sm,
            paddingVertical: 3,
          }}
        >
          {isExceeded ? (
            <AlertCircle size={13} color={colors.danger} />
          ) : (
            <CheckCircle size={13} color={barColor} />
          )}
          <Text style={{ fontSize: 11, fontWeight: '700', color: barColor }}>
            %{spentPercentage} Harcandı
          </Text>
        </View>
      </View>

      {/* Büyük Rakamlar */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          marginVertical: spacing.md,
        }}
      >
        <View>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Harcanan Tutar</Text>
          <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text }}>
            {formatCurrency(totalSpent, currency)}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {isExceeded ? 'Bütçe Aşımı' : 'Kalan Bütçe'}
          </Text>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '700',
              color: isExceeded ? colors.danger : colors.success,
            }}
          >
            {formatCurrency(Math.abs(remainingBudget), currency)}
          </Text>
        </View>
      </View>

      {/* İlerleme Çubuğu */}
      <View
        style={{
          height: 10,
          backgroundColor: colors.background,
          borderRadius: 5,
          overflow: 'hidden',
          marginBottom: spacing.xs,
        }}
      >
        <View
          style={{
            height: '100%',
            width: `${barWidth}%`,
            backgroundColor: barColor,
            borderRadius: 5,
          }}
        />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
        <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
          Hedef: {formatCurrency(targetBudget, currency)}
        </Text>
        {isExceeded ? (
          <Text style={[typography.caption, { color: colors.danger, fontSize: 11, fontWeight: '600' }]}>
            Hedef bütçenin üzerine çıkıldı!
          </Text>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <TrendingUp size={11} color={colors.textMuted} />
            <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
              {spentPercentage <= 50 ? 'Bütçe dengeli ilerliyor' : 'Dikkatli harcama önerilir'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
