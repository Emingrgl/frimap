import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, type TextInputInstance } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { Input } from '../../components/common/Input';
import { LoadingView } from '../../components/common/LoadingView';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTrip } from '../../hooks/useTrip';
import { createTrip, updateTrip } from '../../services/tripService';
import type { CurrencyCode } from '../../types';
import type { TripStackParamList } from '../../types/navigation';
import { budgetToInput, displayToIso, isoToDisplay, maskDateInput, parseBudget } from '../../utils/format';
import {
  validateBudget,
  validateDateField,
  validateDateOrder,
  validateTripTitle,
} from '../../utils/validators';

type Props = NativeStackScreenProps<TripStackParamList, 'CreateTrip'>;

const CURRENCY_OPTIONS: { value: CurrencyCode; label: string }[] = [
  { value: 'TRY', label: '₺ TRY' },
  { value: 'EUR', label: '€ EUR' },
  { value: 'USD', label: '$ USD' },
];

interface FieldErrors {
  title?: string;
  start?: string;
  end?: string;
  budget?: string;
}

export function CreateTripScreen({ navigation, route }: Props) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const { user } = useAuth();

  const editingId = route.params?.tripId ?? null;
  const isEditing = editingId !== null;
  const { trip: existing, loading: loadingExisting, error: loadError, retry } = useTrip(editingId);

  const [title, setTitle] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [budget, setBudget] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('TRY');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const startRef = useRef<TextInputInstance>(null);
  const endRef = useRef<TextInputInstance>(null);
  const budgetRef = useRef<TextInputInstance>(null);
  const prefilled = useRef(false);

  useEffect(() => {
    navigation.setOptions({ title: isEditing ? 'Seyahati Düzenle' : 'Yeni Seyahat' });
  }, [navigation, isEditing]);

  // Düzenleme modunda formu bir kez mevcut verilerle doldur.
  useEffect(() => {
    if (!existing || prefilled.current) return;
    prefilled.current = true;
    setTitle(existing.title);
    setStart(isoToDisplay(existing.startDate));
    setEnd(isoToDisplay(existing.endDate));
    setBudget(budgetToInput(existing.targetBudget));
    setCurrency(existing.currency);
  }, [existing]);

  const clearError = (field: keyof FieldErrors) => setErrors((prev) => ({ ...prev, [field]: undefined }));

  const handleSubmit = async () => {
    const nextErrors: FieldErrors = {
      title: validateTripTitle(title),
      start: validateDateField(start),
      end: validateDateField(end) ?? validateDateOrder(start, end),
      budget: validateBudget(budget),
    };
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.values(nextErrors).some(Boolean)) return;

    const startDate = displayToIso(start);
    const endDate = displayToIso(end);
    const targetBudget = parseBudget(budget);
    if (!startDate || !endDate || targetBudget === null || !user) return;

    const input = { title, startDate, endDate, targetBudget, currency };

    setSubmitting(true);
    try {
      if (isEditing && editingId) {
        await updateTrip(editingId, input, user);
        navigation.goBack();
      } else {
        const tripId = await createTrip(user, input);
        navigation.replace('TripDetail', { tripId });
      }
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Seyahat kaydedilemedi.');
      setSubmitting(false);
    }
  };

  if (isEditing) {
    if (loadingExisting) return <LoadingView />;
    if (loadError) return <ErrorView message={loadError} onRetry={retry} />;
    if (!existing) return <EmptyState title="Seyahat bulunamadı" description="Silinmiş olabilir." />;
    if (existing.ownerId !== user?.uid) {
      return (
        <EmptyState
          title="Düzenleme yetkin yok"
          description="Seyahat bilgilerini yalnızca seyahati oluşturan kişi düzenleyebilir."
        />
      );
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.xl }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Input
        label="Seyahat başlığı"
        value={title}
        onChangeText={(v) => {
          setTitle(v);
          clearError('title');
        }}
        error={errors.title}
        placeholder="Örn. Avrupa turu 2027"
        autoCapitalize="sentences"
        maxLength={80}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => startRef.current?.focus()}
      />

      <Input
        ref={startRef}
        label="Başlangıç tarihi"
        value={start}
        onChangeText={(v) => {
          setStart(maskDateInput(v));
          clearError('start');
        }}
        error={errors.start}
        placeholder="GG.AA.YYYY"
        keyboardType="number-pad"
        maxLength={10}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => endRef.current?.focus()}
      />

      <Input
        ref={endRef}
        label="Bitiş tarihi"
        value={end}
        onChangeText={(v) => {
          setEnd(maskDateInput(v));
          clearError('end');
        }}
        error={errors.end}
        placeholder="GG.AA.YYYY"
        keyboardType="number-pad"
        maxLength={10}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => budgetRef.current?.focus()}
      />

      <Input
        ref={budgetRef}
        label="Hedef bütçe"
        value={budget}
        onChangeText={(v) => {
          setBudget(v);
          clearError('budget');
        }}
        error={errors.budget}
        placeholder="Örn. 15000"
        keyboardType="decimal-pad"
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
      />

      <SegmentedControl label="Para birimi" options={CURRENCY_OPTIONS} value={currency} onChange={setCurrency} />

      {submitError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.body, { color: colors.danger, marginBottom: spacing.lg }]}
        >
          {submitError}
        </Text>
      ) : null}

      <Button label={isEditing ? 'Değişiklikleri kaydet' : 'Seyahat oluştur'} onPress={handleSubmit} loading={submitting} />
    </ScrollView>
  );
}
