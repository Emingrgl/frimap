import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Share,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import BottomSheet, { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CalendarDays, CloudSun, MessageCircle, Play, Square, Wallet } from 'lucide-react-native';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { TripMap } from '../../components/map/TripMap';
import type { TripMapHandle } from '../../components/map/TripMap';
import { StopRow } from '../../components/trip/StopRow';
import { TripSheetFooter } from '../../components/trip/TripSheetFooter';
import { TripStatusBadge } from '../../components/trip/TripStatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStops } from '../../hooks/useStops';
import { useTrip } from '../../hooks/useTrip';
import { reverseGeocode } from '../../services/geocodingService';
import type { PlaceResult } from '../../services/geocodingService';
import { addStop, deleteStop, MAX_STOPS } from '../../services/stopService';
import { deleteTrip, leaveTrip } from '../../services/tripService';
import type { LatLng, Stop } from '../../types';
import type { TripStackParamList } from '../../types/navigation';
import { formatCurrency, formatDateRange } from '../../utils/format';
import { buildPlaybackLegs } from '../../utils/routeGeometry';
import type { PlaybackLeg } from '../../utils/routeGeometry';
import { getTripStatus, todayIso } from '../../utils/trips';

type Props = NativeStackScreenProps<TripStackParamList, 'TripDetail'>;

export function TripDetailScreen({ navigation, route }: Props) {
  const { tripId, playFromStopId } = route.params;
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;
  const { user } = useAuth();
  const { trip, loading, error, retry } = useTrip(tripId);
  const { stops, loading: stopsLoading, error: stopsError, retry: retryStops } = useStops(tripId);
  const { height } = useWindowDimensions();

  const sheetRef = useRef<BottomSheet>(null);
  const mapRef = useRef<TripMapHandle>(null);
  const snapPoints = useMemo(() => ['16%', '48%', '90%'], []);
  const [busy, setBusy] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);

  // ---------- Rota animasyonu ----------
  const [queue, setQueue] = useState<PlaybackLeg[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const currentLeg: PlaybackLeg | null = queue[queueIndex] ?? null;
  const isPlaying = currentLeg !== null;

  const startPlayback = useCallback(
    (onlyFromStopId?: string): boolean => {
      const legs = buildPlaybackLegs(stops).filter((l) => !onlyFromStopId || l.fromStopId === onlyFromStopId);
      if (legs.length === 0) return false;
      sheetRef.current?.snapToIndex(0); // Sheet'i küçült, harita görünsün.
      setQueue(legs);
      setQueueIndex(0);
      return true;
    },
    [stops],
  );

  const stopPlayback = useCallback(() => {
    setQueue([]);
    setQueueIndex(0);
  }, []);

  // Bir bacak bitince sıradakine geçilir; sıra bitince currentLeg null olur.
  const handlePlaybackFinished = useCallback(() => {
    setQueueIndex((i) => i + 1);
  }, []);

  // Ulaşım ekranından seçimle dönüldüyse o bacağı bir kez oynat.
  useEffect(() => {
    if (!playFromStopId || stops.length === 0) return;
    queueMicrotask(() => {
      startPlayback(playFromStopId);
    });
    navigation.setParams({ playFromStopId: undefined });
  }, [playFromStopId, stops.length, startPlayback, navigation]);

  useEffect(() => {
    navigation.setOptions({
      title: trip?.title ?? 'Seyahat',
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Pressable
            onPress={() => navigation.navigate('Weather', { tripId })}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Hava durumu"
          >
            <CloudSun size={22} color={colors.primary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('TripChat', { tripId })}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Seyahat sohbeti"
          >
            <MessageCircle size={22} color={colors.primary} />
          </Pressable>
        </View>
      ),
    });
  }, [navigation, trip?.title, tripId, colors.primary, spacing.md]);

  if (loading || busy) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={retry} />;
  if (!trip) {
    return (
      <EmptyState
        title="Seyahat bulunamadı"
        description="Silinmiş olabilir ya da artık bu seyahatin üyesi değilsin."
        actionLabel="Geri dön"
        onAction={() => navigation.popToTop()}
      />
    );
  }

  const isOwner = trip.ownerId === user?.uid;

  const handlePlayPress = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    if (!startPlayback()) {
      Alert.alert(
        'Oynatılacak rota yok',
        'Önce en az iki durak ekle ve ulaşım hesaplanmasını bekle ya da bir ulaşım seç.',
      );
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `FRIMAP'ta "${trip.title}" seyahatime katıl! Davet kodu: ${trip.inviteCode}`,
      });
    } catch {
      // Kullanıcı paylaşım menüsünü kapattıysa yapılacak bir şey yok.
    }
  };

  const confirmAddPlace = async (place: PlaceResult) => {
    if (!user) return;
    try {
      await addStop(tripId, place, user, trip.startDate);
    } catch (e) {
      Alert.alert('Durak eklenemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    }
  };

  // Haritada uzun basma: en yakın yeri bulup onay ister.
  const handleMapLongPress = async (coordinate: LatLng) => {
    if (stops.length >= MAX_STOPS) {
      Alert.alert('Durak sınırı', `Bir seyahate en fazla ${MAX_STOPS} durak eklenebilir.`);
      return;
    }
    setReverseLoading(true);
    try {
      const place = await reverseGeocode(coordinate.lat, coordinate.lng);
      if (!place) {
        Alert.alert(
          'Yer bulunamadı',
          'Bu noktada Türkiye veya Avrupa sınırları içinde bir yer bulunamadı. Şehir eklemek için arama ekranını da deneyebilirsin.',
        );
        return;
      }
      Alert.alert('Durak ekle', `"${place.name}" durak olarak eklensin mi?`, [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Ekle', onPress: () => void confirmAddPlace(place) },
      ]);
    } catch (e) {
      Alert.alert('Konum bulunamadı', e instanceof Error ? e.message : 'Bir hata oluştu.');
    } finally {
      setReverseLoading(false);
    }
  };

  const handleStopPress = (stop: Stop) => {
    mapRef.current?.focusStop(stop);
    sheetRef.current?.snapToIndex(0); // Sheet'i küçült, harita görünsün.
  };

  const confirmDeleteStop = (stop: Stop) => {
    if (!user) return;
    Alert.alert('Durağı sil', `"${stop.name}" durağı tüm katılımcılar için silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteStop(tripId, stop.id, user, stop.name);
          } catch (e) {
            Alert.alert('Silinemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
          }
        },
      },
    ]);
  };

  const confirmDeleteTrip = () => {
    Alert.alert('Seyahati sil', `"${trip.title}" tüm katılımcılar için silinecek. Bu işlem geri alınamaz.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteTrip(trip);
            navigation.popToTop();
          } catch (e) {
            setBusy(false);
            Alert.alert('Silinemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
          }
        },
      },
    ]);
  };

  const confirmLeave = () => {
    if (!user) return;
    Alert.alert('Seyahatten ayrıl', `"${trip.title}" seyahatinden ayrılmak istiyor musun?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Ayrıl',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await leaveTrip(trip.id, user.uid, user);
            navigation.popToTop();
          } catch (e) {
            setBusy(false);
            Alert.alert('Ayrılınamadı', e instanceof Error ? e.message : 'Bir hata oluştu.');
          }
        },
      },
    ]);
  };

  const header = (
    <View style={{ paddingBottom: spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <TripStatusBadge status={getTripStatus(trip, todayIso())} />
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {stops.length}/{MAX_STOPS} durak
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md }}>
        <CalendarDays size={16} color={colors.textMuted} />
        <Text style={[typography.body, { color: colors.textMuted }]}>
          {formatDateRange(trip.startDate, trip.endDate)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs }}>
        <Wallet size={16} color={colors.textMuted} />
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Hedef bütçe: {formatCurrency(trip.targetBudget, trip.currency)}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
        <View style={{ flex: 1 }}>
          <Button
            label="Durak ekle"
            onPress={() => navigation.navigate('PlaceSearch', { tripId, defaultDate: trip.startDate })}
            disabled={stops.length >= MAX_STOPS}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label="Sırala"
            onPress={() => navigation.navigate('ReorderStops', { tripId })}
            variant="ghost"
            disabled={stops.length < 2}
          />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        <Pressable
          onPress={() => navigation.navigate('TripChat', { tripId })}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingVertical: spacing.sm,
            borderRadius: radius.control,
            backgroundColor: colors.primarySoft,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <MessageCircle size={15} color={colors.primary} />
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>Sohbet</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Weather', { tripId })}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingVertical: spacing.sm,
            borderRadius: radius.control,
            backgroundColor: colors.secondarySoft,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <CloudSun size={15} color={colors.secondary} />
          <Text style={[typography.caption, { color: colors.secondary, fontWeight: '700' }]}>
            Hava Durumu
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Expenses', { tripId })}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingVertical: spacing.sm,
            borderRadius: radius.control,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Wallet size={15} color={colors.text} />
          <Text style={[typography.caption, { color: colors.text, fontWeight: '700' }]}>Bütçe</Text>
        </Pressable>
      </View>
    </View>
  );

  const emptyComponent = stopsLoading ? (
    <View style={{ padding: spacing.xl, alignItems: 'center' }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  ) : stopsError ? (
    <View style={{ padding: spacing.lg, alignItems: 'center', gap: spacing.md }}>
      <Text style={[typography.body, { color: colors.danger, textAlign: 'center' }]}>{stopsError}</Text>
      <Button label="Tekrar dene" onPress={retryStops} variant="ghost" />
    </View>
  ) : (
    <EmptyState
      title="Henüz durak yok"
      description="Arama ile ekle ya da haritada bir noktaya uzun bas."
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <TripMap
        ref={mapRef}
        stops={stops}
        bottomInset={height * 0.45}
        onLongPress={(c) => void handleMapLongPress(c)}
        playback={currentLeg}
        onPlaybackFinished={handlePlaybackFinished}
        onPlaybackCancel={stopPlayback}
      />

      {reverseLoading ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: spacing.lg,
            alignSelf: 'center',
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            backgroundColor: colors.surface,
            borderRadius: radius.pill,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
          }}
        >
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[typography.caption, { color: colors.text }]}>Konum aranıyor...</Text>
        </View>
      ) : null}

      {stops.length >= 2 ? (
        <Pressable
          onPress={handlePlayPress}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Rota animasyonunu durdur' : 'Rotayı haritada oynat'}
          style={[
            shadow.card,
            {
              position: 'absolute',
              top: spacing.lg,
              right: spacing.lg,
              width: 46,
              height: 46,
              borderRadius: 23,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          {isPlaying ? <Square size={18} color={colors.danger} /> : <Play size={20} color={colors.primary} />}
        </Pressable>
      ) : null}

      <BottomSheet
        ref={sheetRef}
        index={1}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backgroundStyle={{ backgroundColor: colors.surface, borderRadius: radius.sheet }}
        handleIndicatorStyle={{ backgroundColor: colors.border, width: 44 }}
      >
        <BottomSheetFlatList
          data={stops}
          keyExtractor={(item: Stop) => item.id}
          renderItem={({ item, index }: { item: Stop; index: number }) => {
            const next = stops[index + 1];
            return (
              <StopRow
                stop={item}
                index={index}
                next={next}
                currency={trip.currency}
                onPress={() => handleStopPress(item)}
                onDelete={() => confirmDeleteStop(item)}
                onTransportPress={() => {
                  if (next) {
                    navigation.navigate('Transport', { tripId, fromStopId: item.id, toStopId: next.id });
                  }
                }}
              />
            );
          }}
          ListHeaderComponent={header}
          ListEmptyComponent={emptyComponent}
          ListFooterComponent={
            <TripSheetFooter
              trip={trip}
              currentUid={user?.uid ?? null}
              isOwner={isOwner}
              onShare={() => void handleShare()}
              onChat={() => navigation.navigate('TripChat', { tripId })}
              onWeather={() => navigation.navigate('Weather', { tripId })}
              onExpenses={() => navigation.navigate('Expenses', { tripId })}
              onEdit={() => navigation.navigate('CreateTrip', { tripId })}
              onDelete={confirmDeleteTrip}
              onLeave={confirmLeave}
            />
          }
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl * 2 }}
        />
      </BottomSheet>
    </View>
  );
}
