import React, { useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyRound, Plane, Plus, Search } from 'lucide-react-native';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { TripCard } from '../../components/trip/TripCard';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTrips } from '../../hooks/useTrips';
import type { TripStackParamList } from '../../types/navigation';
import { filterTrips, sortTrips, todayIso } from '../../utils/trips';
import type { TripFilter } from '../../utils/trips';

type Props = NativeStackScreenProps<TripStackParamList, 'TripsList'>;

const FILTERS: { value: TripFilter; label: string }[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'upcoming', label: 'Yaklaşan' },
  { value: 'past', label: 'Geçmiş' },
  { value: 'owned', label: 'Benim' },
];

export function TripsListScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const { trips, loading, error, retry } = useTrips(uid);
  const [searchText, setSearchText] = useState('');
  const [filter, setFilter] = useState<TripFilter>('all');

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate('JoinTrip')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Kodla seyahate katıl"
        >
          <KeyRound size={22} color={colors.primary} />
        </Pressable>
      ),
    });
  }, [navigation, colors.primary]);

  const visibleTrips = useMemo(() => {
    const today = todayIso();
    return filterTrips(sortTrips(trips, today), { query: searchText, filter, uid, today });
  }, [trips, searchText, filter, uid]);

  if (loading) return <LoadingView message="Seyahatler yükleniyor..." />;
  if (error) return <ErrorView message={error} onRetry={retry} />;

  const hasNoTrips = trips.length === 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {!hasNoTrips && (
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
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Seyahat ara"
              placeholderTextColor={colors.textMuted}
              style={[typography.body, { flex: 1, color: colors.text, paddingVertical: 12 }]}
              returnKeyType="search"
              autoCorrect={false}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            {FILTERS.map((f) => {
              const selected = f.value === filter;
              return (
                <Pressable
                  key={f.value}
                  onPress={() => setFilter(f.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={{
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected ? colors.primary : colors.border,
                    borderWidth: 1,
                    borderRadius: radius.pill,
                    paddingHorizontal: spacing.lg,
                    paddingVertical: spacing.sm,
                  }}
                >
                  <Text style={[typography.caption, { color: selected ? colors.onPrimary : colors.textMuted }]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <FlatList
        data={visibleTrips}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TripCard trip={item} onPress={() => navigation.navigate('TripDetail', { tripId: item.id })} />
        )}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingTop: hasNoTrips ? spacing.lg : spacing.sm,
          paddingBottom: 96, // FAB için boşluk
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          hasNoTrips ? (
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <EmptyState
                icon={<Plane size={44} color={colors.primary} />}
                title="Henüz seyahatin yok"
                description="İlk seyahatini oluştur ya da arkadaşının davet koduyla katıl."
                actionLabel="Seyahat oluştur"
                onAction={() => navigation.navigate('CreateTrip')}
              />
            </View>
          ) : (
            <EmptyState
              icon={<Search size={40} color={colors.textMuted} />}
              title="Sonuç bulunamadı"
              description="Arama metnini veya filtreyi değiştirmeyi dene."
            />
          )
        }
      />

      <Pressable
        onPress={() => navigation.navigate('CreateTrip')}
        accessibilityRole="button"
        accessibilityLabel="Yeni seyahat oluştur"
        style={[
          shadow.card,
          {
            position: 'absolute',
            right: spacing.xl,
            bottom: spacing.xl,
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: colors.secondary,
            alignItems: 'center',
            justifyContent: 'center',
          },
        ]}
      >
        <Plus size={28} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
