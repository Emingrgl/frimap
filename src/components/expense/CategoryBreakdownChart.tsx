import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode } from '../../types';
import type { CategorySummary } from '../../utils/budgetCalculator';
import { formatCurrency } from '../../utils/format';
import { CATEGORY_COLORS, CATEGORY_LABELS, CategoryIcon } from './CategoryIcon';

interface CategoryBreakdownChartProps {
  categories: CategorySummary[];
  currency: CurrencyCode;
}

export function CategoryBreakdownChart({ categories, currency }: CategoryBreakdownChartProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  if (categories.length === 0) {
    return null;
  }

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
      <Text style={[typography.subheading, { color: colors.text, marginBottom: spacing.md }]}>
        Kategori Bazında Dağılım
      </Text>

      <View style={{ gap: spacing.md }}>
        {categories.map((item) => {
          const color = CATEGORY_COLORS[item.category];

          return (
            <View key={item.category}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: spacing.xs,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                  <CategoryIcon category={item.category} size={16} />
                  <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                    {CATEGORY_LABELS[item.category]}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
                    ({item.count} harcama)
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
                  <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
                    {formatCurrency(item.totalAmount, currency)}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
                    %{item.percentage}
                  </Text>
                </View>
              </View>

              {/* İlerleme Çubuğu */}
              <View
                style={{
                  height: 6,
                  backgroundColor: colors.background,
                  borderRadius: 3,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${Math.max(3, item.percentage)}%`,
                    backgroundColor: color,
                    borderRadius: 3,
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
