import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Plus } from 'lucide-react-native';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { BudgetProgressBar } from '../../components/expense/BudgetProgressBar';
import { CategoryBreakdownChart } from '../../components/expense/CategoryBreakdownChart';
import { DebtSettlementCard } from '../../components/expense/DebtSettlementCard';
import { ExpenseRow } from '../../components/expense/ExpenseRow';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useExpenses } from '../../hooks/useExpenses';
import { useTrip } from '../../hooks/useTrip';
import { deleteExpense } from '../../services/expenseService';
import type { TripStackParamList } from '../../types/navigation';
import {
  calculateBudgetSummary,
  calculateDebtsAndBalances,
} from '../../utils/budgetCalculator';

type Tab = 'expenses' | 'categories' | 'debts';

type Props = NativeStackScreenProps<TripStackParamList, 'Expenses'>;

export function ExpensesScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const { trip, loading: tripLoading, error: tripError } = useTrip(tripId);
  const { expenses, loading: expLoading, error: expError, retry } = useExpenses(tripId);
  const [tab, setTab] = useState<Tab>('expenses');

  const loading = tripLoading || expLoading;
  const error = tripError ?? expError;

  const summary = useMemo(
    () => (trip ? calculateBudgetSummary(trip, expenses) : null),
    [trip, expenses],
  );

  const { balances, settlements } = useMemo(
    () =>
      trip
        ? calculateDebtsAndBalances(trip, expenses)
        : { balances: [], settlements: [] },
    [trip, expenses],
  );

  const collaboratorColors: Record<string, string> = useMemo(() => {
    if (!trip) return {};
    const result: Record<string, string> = {};
    Object.entries(trip.collaborators).forEach(([uid, m]) => {
      result[uid] = m.color;
    });
    return result;
  }, [trip]);

  const confirmDelete = useCallback(
    (expenseId: string, title: string) => {
      Alert.alert('Harcamayı sil', `"${title}" silinsin mi?`, [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            deleteExpense(tripId, expenseId, user ?? undefined, title).catch((e: unknown) =>
              Alert.alert('Silinemedi', e instanceof Error ? e.message : 'Bir hata oluştu.'),
            );
          },
        },
      ]);
    },
    [tripId, user],
  );

  if (loading) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={retry} />;
  if (!trip || !summary) return <ErrorView message="Seyahat bulunamadı." onRetry={retry} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl * 2 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Bütçe Özeti */}
        <BudgetProgressBar summary={summary} />

        {/* Sekme Seçici */}
        <SegmentedControl<Tab>
          options={[
            { value: 'expenses', label: 'Harcamalar' },
            { value: 'categories', label: 'Kategoriler' },
            { value: 'debts', label: 'Borç & Takas' },
          ]}
          value={tab}
          onChange={setTab}
        />

        {/* Harcamalar Sekmesi */}
        {tab === 'expenses' ? (
          expenses.length === 0 ? (
            <EmptyState
              title="Henüz harcama yok"
              description="İlk harcamayı eklemek için + düğmesine dokun."
            />
          ) : (
            expenses.map((exp) => (
              <ExpenseRow
                key={exp.id}
                expense={exp}
                tripCurrency={trip.currency}
                collaboratorColor={collaboratorColors[exp.paidBy]}
                onPress={() => navigation.navigate('AddExpense', { tripId, expenseId: exp.id })}
                onDelete={() => confirmDelete(exp.id, exp.title)}
              />
            ))
          )
        ) : null}

        {/* Kategoriler Sekmesi */}
        {tab === 'categories' ? (
          <CategoryBreakdownChart
            categories={summary.categories}
            currency={trip.currency}
          />
        ) : null}

        {/* Borç & Takas Sekmesi */}
        {tab === 'debts' ? (
          <DebtSettlementCard
            balances={balances}
            settlements={settlements}
            currency={trip.currency}
            collaboratorColors={collaboratorColors}
          />
        ) : null}
      </ScrollView>

      {/* Harcama Ekle FAB */}
      <Pressable
        onPress={() => navigation.navigate('AddExpense', { tripId })}
        style={({ pressed }) => ({
          position: 'absolute',
          bottom: spacing.xxl,
          right: spacing.lg,
          width: 58,
          height: 58,
          borderRadius: 29,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.8 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        })}
      >
        <Plus size={28} color={colors.onPrimary} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}
