import React, { useLayoutEffect } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Bell,
  Car,
  CheckCheck,
  MapPin,
  MessageCircle,
  Users,
  Wallet,
} from 'lucide-react-native';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import type { TripNotification, TripNotificationType } from '../../types';
import type { ProfileStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Notifications'>;

function NotificationTypeIcon({ type, color }: { type: TripNotificationType; color: string }) {
  switch (type) {
    case 'chat_message':
      return <MessageCircle size={18} color={color} />;
    case 'expense_added':
    case 'expense_updated':
    case 'expense_removed':
      return <Wallet size={18} color={color} />;
    case 'member_joined':
    case 'member_left':
      return <Users size={18} color={color} />;
    case 'transport_updated':
      return <Car size={18} color={color} />;
    case 'stop_added':
    case 'stop_removed':
    case 'stop_reordered':
    case 'trip_updated':
      return <MapPin size={18} color={color} />;
  }
}

function formatNotifTime(item: TripNotification): string {
  if (!item.createdAt || typeof item.createdAt.toDate !== 'function') return '';
  const date = item.createdAt.toDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  return sameDay ? `Bugün ${time}` : `${pad(date.getDate())}.${pad(date.getMonth() + 1)} ${time}`;
}

export function NotificationsScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { notifications, unreadCount, readIds, markAsRead, markAllAsRead } = useNotifications();
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight:
        unreadCount > 0
          ? () => (
              <Pressable
                onPress={markAllAsRead}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Tümünü okundu işaretle"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
              >
                <CheckCheck size={18} color={colors.primary} />
                <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                  Okundu
                </Text>
              </Pressable>
            )
          : undefined,
    });
  }, [navigation, unreadCount, markAllAsRead, colors.primary, typography.caption]);

  const handlePressItem = (item: TripNotification) => {
    markAsRead(item.id);
    if (!item.tripId) return;

    const parent = navigation.getParent();
    if (item.type === 'chat_message') {
      parent?.navigate('TripsTab', { screen: 'TripChat', params: { tripId: item.tripId } });
    } else {
      parent?.navigate('TripsTab', { screen: 'TripDetail', params: { tripId: item.tripId } });
    }
  };

  if (notifications.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: spacing.lg }}>
        <EmptyState
          icon={<Bell size={42} color={colors.primary} />}
          title="Henüz bildirim yok"
          description="Seyahatlerinde durak, harcama, üye veya sohbet hareketi olduğunda tüm değişiklikler burada listelenir."
        />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl }}
      data={notifications}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => {
        const isUnread = item.actorId !== user?.uid && !readIds.has(item.id);
        const iconColor = isUnread ? colors.primary : colors.textMuted;

        return (
          <Pressable
            onPress={() => handlePressItem(item)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: spacing.md,
              backgroundColor: colors.surface,
              borderRadius: radius.card,
              borderWidth: isUnread ? 1.5 : 1,
              borderColor: isUnread ? colors.primary : colors.border,
              padding: spacing.md,
              opacity: pressed ? 0.9 : 1,
            })}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: isUnread ? colors.primarySoft : colors.background,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <NotificationTypeIcon type={item.type} color={iconColor} />
            </View>

            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs }}>
                <Text
                  style={[typography.caption, { color: colors.primary, fontWeight: '700', flex: 1 }]}
                  numberOfLines={1}
                >
                  {item.tripTitle}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted, fontSize: 11 }]}>
                  {formatNotifTime(item)}
                </Text>
              </View>

              <Text style={[typography.body, { color: colors.text, fontWeight: '700', marginTop: 2 }]}>
                {item.title}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2, lineHeight: 18 }]}>
                {item.body}
              </Text>
            </View>

            {isUnread ? (
              <View
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: colors.primary,
                  marginTop: 6,
                }}
              />
            ) : null}
          </Pressable>
        );
      }}
    />
  );
}
