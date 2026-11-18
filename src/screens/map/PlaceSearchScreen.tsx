import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MapPin, Search } from 'lucide-react-native';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useDebounce } from '../../hooks/useDebounce';
import { isAbortedError, searchPlaces } from '../../services/geocodingService';
import type { PlaceResult } from '../../services/geocodingService';
import { addStop } from '../../services/stopService';
import type { TripStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<TripStackParamList, 'PlaceSearch'>;

export function PlaceSearchScreen({ navigation, route }: Props) {
  const { tripId, defaultDate } = route.params;
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const { user } = useAuth();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [addingId, setAddingId] = useState<string | null>(null);

  const trimmed = query.trim();
  const debounced = useDebounce(trimmed, 400);
  const isTooShort = debounced.length < 2;
  const busy = !isTooShort && (loading || trimmed !== debounced);

  useEffect(() => {
    if (debounced.length < 2) {
      return undefined;
    }

    // Yeni arama başlayınca önceki istek iptal edilir; eski yanıt ekranı ezmez.
    const controller = new AbortController();

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError(null);
      }
    });

    searchPlaces(debounced, controller.signal)
      .then((found) => {
        setResults(found);
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (isAbortedError(e)) return;
        setError(e instanceof Error ? e.message : 'Arama başarısız oldu.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [debounced, attempt]);

  const handlePick = async (place: PlaceResult) => {
    if (!user || addingId) return;
    setAddingId(place.id);
    try {
      await addStop(tripId, place, user, defaultDate);
      navigation.goBack();
    } catch (e) {
      setAddingId(null);
      Alert.alert('Durak eklenemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    }
  };

  const emptyComponent =
    trimmed.length < 2 ? (
      <EmptyState
        icon={<Search size={40} color={colors.textMuted} />}
        title="Nereye gitmek istiyorsun?"
        description="Şehir, yer veya adres yaz. Türkiye ve Avrupa'daki yerler aranır."
      />
    ) : error ? (
      <ErrorView message={error} onRetry={() => setAttempt((a) => a + 1)} />
    ) : busy ? (
      <View style={{ padding: spacing.xl, alignItems: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    ) : (
      <EmptyState
        icon={<MapPin size={40} color={colors.textMuted} />}
        title="Sonuç bulunamadı"
        description="Yazımı kontrol et. Kapsam yalnızca Türkiye ve Avrupa ülkeleridir."
      />
    );

  const visibleResults = isTooShort ? [] : results;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: radius.control,
            borderWidth: 1.5,
            borderColor: colors.border,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          }}
        >
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Şehir veya yer ara (örn. Roma)"
            placeholderTextColor={colors.textMuted}
            style={[typography.body, { flex: 1, color: colors.text, paddingVertical: 12 }]}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
          />
          {busy && trimmed.length >= 2 ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        </View>
      </View>

      <FlatList
        data={visibleResults}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm, flexGrow: 1 }}
        ListEmptyComponent={emptyComponent}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => void handlePick(item)}
            disabled={addingId !== null}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              backgroundColor: colors.surface,
              borderRadius: radius.card,
              padding: spacing.md,
              marginBottom: spacing.sm,
              opacity: pressed || (addingId !== null && addingId !== item.id) ? 0.6 : 1,
            })}
          >
            <MapPin size={22} color={colors.secondary} />
            <View style={{ flex: 1 }}>
              <Text style={[typography.subheading, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={2}>
                {[item.countryCode, item.address].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {addingId === item.id ? <ActivityIndicator size="small" color={colors.primary} /> : null}
          </Pressable>
        )}
      />
    </View>
  );
}
