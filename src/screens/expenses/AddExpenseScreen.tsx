import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { LoadingView } from '../../components/common/LoadingView';
import { MemberAvatar } from '../../components/trip/MemberAvatar';
import { CategoryIcon, CATEGORY_COLORS, CATEGORY_LABELS } from '../../components/expense/CategoryIcon';
import { useTrip } from '../../hooks/useTrip';
import { useExpenses } from '../../hooks/useExpenses';
import { addExpense, updateExpense } from '../../services/expenseService';
import type { CurrencyCode, ExpenseCategory, ExpenseInput } from '../../types';
import type { TripStackParamList } from '../../types/navigation';
import { ALL_EXPENSE_CATEGORIES } from '../../utils/budgetCalculator';
import { displayToIso, isoToDisplay, maskDateInput } from '../../utils/format';

type Props = NativeStackScreenProps<TripStackParamList, 'AddExpense'>;

const CURRENCIES: CurrencyCode[] = ['TRY', 'EUR', 'USD'];

export function AddExpenseScreen({ navigation, route }: Props) {
  const { tripId, expenseId } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const { trip, loading: tripLoading } = useTrip(tripId);
  const { expenses, loading: expLoading } = useExpenses(tripId);

  const existing = useMemo(
    () => (expenseId ? expenses.find((e) => e.id === expenseId) : null),
    [expenseId, expenses],
  );

  const isEdit = !!expenseId;

  // Form State
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(trip?.currency ?? 'TRY');
  const [category, setCategory] = useState<ExpenseCategory>('other');
  const [dateDisplay, setDateDisplay] = useState('');
  const [paidBy, setPaidBy] = useState<string>(user?.uid ?? '');
  const [paidByName, setPaidByName] = useState<string>(user?.displayName ?? '');
  const [splitWith, setSplitWith] = useState<string[]>([]);
  const [splitAll, setSplitAll] = useState(true);
  const [busy, setBusy] = useState(false);

  // Pre-fill on edit / init
  useEffect(() => {
    if (existing) {
      queueMicrotask(() => {
        setTitle(existing.title);
        setAmountText(String(existing.amount));
        setCurrency(existing.currency);
        setCategory(existing.category);
        setDateDisplay(isoToDisplay(existing.date));
        setPaidBy(existing.paidBy);
        setPaidByName(existing.paidByName);
        if (existing.splitWith && existing.splitWith.length > 0) {
          setSplitWith(existing.splitWith);
          setSplitAll(false);
        } else {
          setSplitAll(true);
        }
      });
    } else {
      queueMicrotask(() => {
        // defaults
        const today = new Date();
        const dd = String(today.getDate()).padStart(2, '0');
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const yyyy = today.getFullYear();
        setDateDisplay(`${dd}.${mm}.${yyyy}`);
        if (user) {
          setPaidBy(user.uid);
          setPaidByName(user.displayName);
        }
      });
    }
  }, [existing, user]);

  // Set default currency from trip
  useEffect(() => {
    if (trip && !existing) {
      queueMicrotask(() => {
        setCurrency(trip.currency);
      });
    }
  }, [trip, existing]);

  // Set default splitWith from all members
  useEffect(() => {
    if (trip && splitAll) {
      queueMicrotask(() => {
        setSplitWith(Object.keys(trip.collaborators));
      });
    }
  }, [trip, splitAll]);

  const members = useMemo(() => Object.entries(trip?.collaborators ?? {}), [trip]);

  const toggleMemberSplit = useCallback(
    (uid: string) => {
      setSplitAll(false);
      setSplitWith((prev) =>
        prev.includes(uid) ? prev.filter((u) => u !== uid) : [...prev, uid],
      );
    },
    [],
  );

  const selectAll = useCallback(() => {
    setSplitAll(true);
    setSplitWith(Object.keys(trip?.collaborators ?? {}));
  }, [trip]);

  const handleSave = useCallback(async () => {
    if (!user || !trip) return;

    const trimmed = title.trim();
    if (!trimmed) return Alert.alert('Hata', 'Başlık zorunlu.');

    const amount = parseFloat(amountText.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) return Alert.alert('Hata', 'Geçerli bir tutar girin.');
    if (amount > 1_000_000_000) return Alert.alert('Hata', 'Tutar çok büyük.');

    const dateIso = displayToIso(dateDisplay);
    if (!dateIso) return Alert.alert('Hata', 'Tarih GG.AA.YYYY biçiminde olmalı.');

    if (!paidBy) return Alert.alert('Hata', 'Kimin ödediğini seçin.');

    const finalSplitWith = splitAll ? Object.keys(trip.collaborators) : splitWith;

    const input: ExpenseInput = {
      title: trimmed,
      amount,
      currency,
      category,
      paidBy,
      paidByName,
      date: dateIso,
      splitWith: finalSplitWith,
    };

    setBusy(true);
    try {
      if (isEdit && expenseId) {
        await updateExpense(tripId, expenseId, input, user);
      } else {
        await addExpense(tripId, input, user);
      }
      navigation.goBack();
    } catch (e) {
      setBusy(false);
      Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    }
  }, [
    user,
    trip,
    title,
    amountText,
    currency,
    category,
    dateDisplay,
    paidBy,
    paidByName,
    splitAll,
    splitWith,
    isEdit,
    expenseId,
    tripId,
    navigation,
  ]);

  if (tripLoading || (isEdit && expLoading)) return <LoadingView />;
  if (!trip) return <LoadingView />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl * 2 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Başlık */}
      <Input
        label="Başlık"
        value={title}
        onChangeText={setTitle}
        placeholder="örn. Otel fiyatı, akşam yemeği..."
        returnKeyType="next"
      />

      {/* Tutar + Para Birimi */}
      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.xs }]}>
        Tutar
      </Text>
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.lg,
        }}
      >
        <View style={{ flex: 1 }}>
          <Input
            label=""
            value={amountText}
            onChangeText={(v) => setAmountText(v.replace(/[^0-9.,]/g, ''))}
            placeholder="0"
            keyboardType="decimal-pad"
            returnKeyType="done"
          />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.xs, alignSelf: 'flex-end', paddingBottom: spacing.lg }}>
          {CURRENCIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCurrency(c)}
              style={({ pressed }) => ({
                paddingHorizontal: spacing.sm,
                paddingVertical: 10,
                borderRadius: radius.control,
                backgroundColor: currency === c ? colors.primary : colors.surface,
                borderWidth: 1.5,
                borderColor: currency === c ? colors.primary : colors.border,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: currency === c ? colors.onPrimary : colors.text,
                }}
              >
                {c}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Kategori */}
      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.sm }]}>
        Kategori
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }}>
        {ALL_EXPENSE_CATEGORIES.map((cat) => {
          const selected = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRadius: radius.pill,
                borderWidth: 1.5,
                borderColor: selected ? CATEGORY_COLORS[cat] : colors.border,
                backgroundColor: selected ? `${CATEGORY_COLORS[cat]}18` : colors.surface,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <CategoryIcon category={cat} size={16} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: selected ? '700' : '500',
                  color: selected ? CATEGORY_COLORS[cat] : colors.text,
                }}
              >
                {CATEGORY_LABELS[cat]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tarih */}
      <Input
        label="Tarih (GG.AA.YYYY)"
        value={dateDisplay}
        onChangeText={(v) => setDateDisplay(maskDateInput(v))}
        placeholder="GG.AA.YYYY"
        keyboardType="number-pad"
        returnKeyType="done"
        maxLength={10}
      />

      {/* Kimin Ödediği */}
      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.sm }]}>
        Kim Ödedi?
      </Text>
      <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
        {members.map(([uid, member]) => {
          const selected = paidBy === uid;
          return (
            <Pressable
              key={uid}
              onPress={() => {
                setPaidBy(uid);
                setPaidByName(member.name);
              }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                borderRadius: radius.card,
                borderWidth: 1.5,
                borderColor: selected ? colors.primary : colors.border,
                backgroundColor: selected ? `${colors.primary}10` : colors.surface,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <MemberAvatar name={member.name} color={member.color} size={34} />
              <Text style={[typography.body, { color: colors.text, flex: 1, fontWeight: selected ? '700' : '400' }]}>
                {member.name}
                {uid === user?.uid ? ' (sen)' : ''}
              </Text>
              {selected ? (
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: colors.onPrimary, fontSize: 12, fontWeight: '900' }}>✓</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Kimlerle Paylaşılıyor */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: spacing.sm,
        }}
      >
        <Text style={[typography.caption, { color: colors.textMuted }]}>Kimlerle Bölünüyor?</Text>
        <Pressable onPress={selectAll}>
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
            {splitAll ? '✓ Tümü' : 'Tümünü Seç'}
          </Text>
        </Pressable>
      </View>

      <View style={{ gap: spacing.sm, marginBottom: spacing.xl }}>
        {members.map(([uid, member]) => {
          const checked = splitWith.includes(uid);
          return (
            <Pressable
              key={uid}
              onPress={() => toggleMemberSplit(uid)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                borderRadius: radius.card,
                borderWidth: 1.5,
                borderColor: checked ? colors.primary : colors.border,
                backgroundColor: checked ? `${colors.primary}10` : colors.surface,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <MemberAvatar name={member.name} color={member.color} size={30} />
              <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{member.name}</Text>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  borderWidth: 2,
                  borderColor: checked ? colors.primary : colors.border,
                  backgroundColor: checked ? colors.primary : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {checked ? (
                  <Text style={{ color: colors.onPrimary, fontSize: 13, fontWeight: '900' }}>✓</Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Button
        label={isEdit ? 'Değişiklikleri Kaydet' : 'Harcama Ekle'}
        onPress={handleSave}
        loading={busy}
      />
    </ScrollView>
  );
}
