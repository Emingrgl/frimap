import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import DraggableFlatList, { ScaleDecorator } from 'react-native-draggable-flatlist';
import type { RenderItemParams } from 'react-native-draggable-flatlist';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GripVertical } from 'lucide-react-native';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useStops } from '../../hooks/useStops';
import { reorderStop } from '../../services/stopService';
import type { Stop } from '../../types';
import type { TripStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<TripStackParamList, 'ReorderStops'>;

export function ReorderStopsScreen({ route }: Props) {
  const { tripId } = route.params;
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;
  const { user } = useAuth();
  const { stops, loading, error, retry } = useStops(tripId);

  // Sürükleme sırasında akıcılık için yerel kopya; Firestore'dan gelen sıra ile senkron tutulur.
  const [data, setData] = useState<Stop[]>(stops);
  const [prevStops, setPrevStops] = useState<Stop[]>(stops);

  if (stops !== prevStops) {
    setPrevStops(stops);
    setData(stops);
  }

  if (loading) return <LoadingView />;
  if (error) return <ErrorView message={error} onRetry={retry} />;
  if (stops.length === 0) {
    return <EmptyState title="Sıralanacak durak yok" description="Önce seyahate durak ekle." />;
  }

  const handleDragEnd = async ({ data: next, from, to }: { data: Stop[]; from: number; to: number }) => {
    if (from === to || !user) return;
    setData(next);
    try {
      await reorderStop(tripId, next, to, user);
    } catch (e) {
      setData(stops); // Kayıt başarısızsa son geçerli sıraya dön.
      Alert.alert('Sıra kaydedilemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    }
  };

  const renderItem = ({ item, drag, isActive, getIndex }: RenderItemParams<Stop>) => (
    <ScaleDecorator>
      <Pressable
        onLongPress={drag}
        delayLongPress={120}
        disabled={isActive}
        style={[
          isActive ? shadow.card : null,
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            padding: spacing.md,
            marginBottom: spacing.sm,
          },
        ]}
      >
        <GripVertical size={22} color={colors.textMuted} />
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: colors.secondary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{(getIndex() ?? 0) + 1}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.subheading, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {[item.countryCode, item.address].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </Pressable>
    </ScaleDecorator>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Text style={[typography.body, { color: colors.textMuted, padding: spacing.lg, paddingBottom: spacing.sm }]}>
        Bir durağı basılı tutup sürükleyerek sırayı değiştir. Değişiklik tüm katılımcılara anında yansır.
      </Text>
      <DraggableFlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        onDragEnd={(params) => void handleDragEnd(params)}
        containerStyle={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.sm }}
      />
    </View>
  );
}
