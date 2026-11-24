import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, X } from 'lucide-react-native';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';

interface NotificationBannerProps {
  onPressTrip?: (tripId: string, type: string) => void;
}

/** Uygulama açıkken gelen seyahat değişikliklerini üstte şık bir bildirim çubuğu olarak gösterir. */
export function NotificationBanner({ onPressTrip }: NotificationBannerProps) {
  const { activeBanner, dismissBanner } = useNotifications();
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;
  const insets = useSafeAreaInsets();

  if (!activeBanner) return null;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + spacing.xs,
        left: spacing.md,
        right: spacing.md,
        zIndex: 999,
      }}
    >
      <Pressable
        onPress={() => {
          const { tripId, type } = activeBanner;
          dismissBanner();
          if (tripId && onPressTrip) {
            onPressTrip(tripId, type);
          }
        }}
        style={({ pressed }) => [
          shadow.card,
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            borderWidth: 1.5,
            borderColor: colors.primary,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 2,
            opacity: pressed ? 0.92 : 1,
          },
        ]}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Bell size={18} color={colors.primary} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]} numberOfLines={1}>
            {activeBanner.title}
          </Text>
          <Text style={[typography.caption, { color: colors.text, marginTop: 1 }]} numberOfLines={2}>
            {activeBanner.body}
          </Text>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            dismissBanner();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Bildirimi kapat"
        >
          <X size={16} color={colors.textMuted} />
        </Pressable>
      </Pressable>
    </View>
  );
}
