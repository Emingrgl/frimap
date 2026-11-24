import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Trash2, Users } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { CurrencyCode, Expense } from '../../types';
import { convertCurrency } from '../../utils/currency';
import { formatCurrency, isoToDisplay } from '../../utils/format';
import { MemberAvatar } from '../trip/MemberAvatar';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseRowProps {
  expense: Expense;
  tripCurrency: CurrencyCode;
  collaboratorColor?: string;
  onPress?: () => void;
  onDelete?: () => void;
}

export function ExpenseRow({
  expense,
  tripCurrency,
  collaboratorColor = '#2563EB',
  onPress,
  onDelete,
}: ExpenseRowProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const isDifferentCurrency = expense.currency !== tripCurrency;
  const convertedAmount = isDifferentCurrency
    ? convertCurrency(expense.amount, expense.currency, tripCurrency)
    : expense.amount;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          borderColor: colors.border,
          padding: spacing.md,
          marginBottom: spacing.sm,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.control,
            backgroundColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <CategoryIcon category={expense.category} size={22} />
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>
            {expense.title}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: 3 }}>
            <MemberAvatar name={expense.paidByName} color={collaboratorColor} size={18} />
            <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
              {expense.paidByName} • {isoToDisplay(expense.date)}
            </Text>
          </View>

          {expense.splitWith && expense.splitWith.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <Users size={12} color={colors.textMuted} />
              <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
                {expense.splitWith.length} kişi arasında
              </Text>
            </View>
          ) : null}
        </View>

        <View style={{ alignItems: 'flex-end', marginLeft: spacing.xs }}>
          <Text style={[typography.body, { color: colors.text, fontWeight: '700' }]}>
            {formatCurrency(expense.amount, expense.currency)}
          </Text>
          {isDifferentCurrency ? (
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              ≈ {formatCurrency(convertedAmount, tripCurrency)}
            </Text>
          ) : null}
        </View>

        {onDelete ? (
          <Pressable
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            style={({ pressed }) => ({
              padding: spacing.xs,
              opacity: pressed ? 0.6 : 1,
              marginLeft: spacing.xs,
            })}
          >
            <Trash2 size={18} color={colors.danger} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
  },
});
