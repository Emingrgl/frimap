import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { TransferOptionCard } from '../../components/transport/TransferOptionCard';
import { TransportOptionCard } from '../../components/transport/TransportOptionCard';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLegRoute } from '../../hooks/useLegRoute';
import { useStops } from '../../hooks/useStops';
import { useTrip } from '../../hooks/useTrip';
import { saveTransportSelection } from '../../services/routeSyncService';
import type { CurrencyCode, TransportMode } from '../../types';
import type { TransferOption, TransportOption } from '../../types/transport';
import type { TripStackParamList } from '../../types/navigation';
import { RATES_NOTE } from '../../utils/currency';
import { formatDistance } from '../../utils/format';
import { getTicketLinks } from '../../utils/ticketLinks';
import {
  buildTransit,
  buildTransitFromTransfer,
  calculateTransportOptions,
  toEndpoint,
} from '../../utils/transitCalculator';

type Props = NativeStackScreenProps<TripStackParamList, 'Transport'>;

export function TransportScreen({ navigation, route }: Props) {
  const { tripId, fromStopId, toStopId } = route.params;
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const { user } = useAuth();
  const { trip } = useTrip(tripId);
  const { stops, loading, error, retry } = useStops(tripId);

  const from = useMemo(() => stops.find((s) => s.id === fromStopId), [stops, fromStopId]);
  const to = useMemo(() => stops.find((s) => s.id === toStopId), [stops, toStopId]);

  const { road, loading: roadLoading, refresh } = useLegRoute(from, to);
  const [showTry, setShowTry] = useState(false);
  const [savingMode, setSavingMode] = useState<TransportMode | null>(null);

  const currency: CurrencyCode = trip?.currency ?? 'TRY';

  const calculation = useMemo(() => {
    if (!from || !to || !road) return null;
    return calculateTransportOptions({ from: toEndpoint(from), to: toEndpoint(to), road, currency });
  }, [from, to, road, currency]);

  if (loading) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={retry} />;
  if (!from || !to) {
    return (
      <EmptyState
        title="Güzergâh bulunamadı"
        description="Duraklardan biri silinmiş ya da sıralama değişmiş olabilir."
      />
    );
  }
  if (!road || roadLoading || !calculation) return <LoadingView message="Rota hesaplanıyor..." />;

  const selectedMode = from.transitToNext?.toStopId === to.id ? from.transitToNext.mode : null;
  const isCurrentTransfer = Boolean(from.transitToNext?.isTransfer);
  const canSelect = Boolean(user) && road.status !== 'unavailable';

  const handleSelect = async (option: TransportOption) => {
    if (!user || road.status === 'unavailable') return;
    setSavingMode(option.mode);
    try {
      await saveTransportSelection(
        tripId,
        from.id,
        buildTransit({ toStopId: to.id, option, road, currency }),
        user,
      );
      // React Navigation 7'de navigate geri gitmez; mevcut TripDetail'e popTo ile dönülür.
      // Harita ekranı seçilen bacağı bir kez oynatır.
      navigation.popTo('TripDetail', { tripId, playFromStopId: from.id });
    } catch (e) {
      Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    } finally {
      setSavingMode(null);
    }
  };

  const handleSelectTransfer = async (transfer: TransferOption) => {
    if (!user || road.status === 'unavailable') return;
    setSavingMode(transfer.primaryMode);
    try {
      await saveTransportSelection(
        tripId,
        from.id,
        buildTransitFromTransfer({ toStopId: to.id, transfer, road, currency }),
        user,
      );
      navigation.popTo('TripDetail', { tripId, playFromStopId: from.id });
    } catch (e) {
      Alert.alert('Kaydedilemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    } finally {
      setSavingMode(null);
    }
  };

  const handleOpenLink = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      Alert.alert('Bağlantı açılamadı', 'Tarayıcı açılamadı. Daha sonra tekrar dene.');
    }
  };

  const bannerStyle = {
    borderRadius: radius.control,
    padding: spacing.md,
    marginBottom: spacing.md,
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl * 2 }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          marginBottom: spacing.md,
        }}
      >
        <Text style={[typography.heading, { color: colors.text }]}>
          {from.name} → {to.name}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xs }]}>
          Kuş uçuşu: {formatDistance(calculation.straightKm)}
          {road.status === 'ok' ? ` · Rota: ${road.source === 'ors' ? 'OpenRouteService' : 'OSRM'}` : ''}
        </Text>
      </View>

      <View style={[bannerStyle, { backgroundColor: colors.secondarySoft }]}>
        <Text style={[typography.caption, { color: colors.text }]}>
          Tüm süre ve fiyatlar TAHMİNİDİR. Canlı bilet veya sefer verisi kullanılmaz. Gerçek fiyatlar için bilet sağlayıcısına bak.
        </Text>
      </View>

      {road.status === 'none' ? (
        <View style={[bannerStyle, { backgroundColor: colors.primarySoft }]}>
          <Text style={[typography.caption, { color: colors.text }]}>
            Bu iki durak arasında karayolu bağlantısı bulunamadı. Karayolu seçenekleri kapatıldı; uçak veya vapur önerilir.
          </Text>
        </View>
      ) : null}

      {road.status === 'unavailable' ? (
        <View style={[bannerStyle, { backgroundColor: colors.secondarySoft, gap: spacing.sm }]}>
          <Text style={[typography.caption, { color: colors.danger }]}>{road.message}</Text>
          <Button label="Tekrar dene" onPress={refresh} variant="ghost" />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Rota hesaplanana kadar ulaşım seçimi yapılamaz.
          </Text>
        </View>
      ) : null}

      {currency !== 'TRY' ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.xs,
          }}
        >
          <Text style={[typography.body, { color: colors.text }]}>TL karşılığını göster</Text>
          <Switch value={showTry} onValueChange={setShowTry} trackColor={{ true: colors.primary }} />
        </View>
      ) : null}

      {currency !== 'TRY' && showTry ? (
        <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.md }]}>
          {RATES_NOTE}
        </Text>
      ) : null}

      {/* Doğrudan Seçenekler */}
      <Text style={[typography.subheading, { color: colors.text, marginTop: spacing.sm, marginBottom: spacing.sm }]}>
        Doğrudan Seçenekler
      </Text>

      {calculation.options.map((option) => (
        <TransportOptionCard
          key={option.mode}
          option={option}
          currency={currency}
          showTry={showTry}
          selected={!isCurrentTransfer && selectedMode === option.mode}
          saving={savingMode === option.mode}
          canSelect={canSelect}
          links={option.available ? getTicketLinks(from, to, option.mode) : []}
          onSelect={() => void handleSelect(option)}
          onOpenLink={(url) => void handleOpenLink(url)}
        />
      ))}

      {/* Aktarmalı ve Kombine Alternatifler (Gereksinim 7) */}
      {calculation.transferOptions && calculation.transferOptions.length > 0 ? (
        <View style={{ marginTop: spacing.lg }}>
          <View style={{ marginBottom: spacing.md }}>
            <Text style={[typography.subheading, { color: colors.text }]}>
              Aktarmalı ve Kombine Alternatifler
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              Farklı taşıt türlerini (feribot, hızlı tren, uçak) birleştirerek dolambaç ve trafikten kaçınan alternatifler
            </Text>
          </View>

          {calculation.transferOptions.map((transfer) => {
            const isThisTransferSelected =
              isCurrentTransfer && from.transitToNext?.transferSummary === transfer.title;

            return (
              <TransferOptionCard
                key={transfer.id}
                transfer={transfer}
                currency={currency}
                showTry={showTry}
                selected={isThisTransferSelected}
                saving={savingMode === transfer.primaryMode}
                canSelect={canSelect}
                onSelect={() => void handleSelectTransfer(transfer)}
                onOpenLink={(url) => void handleOpenLink(url)}
              />
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}
