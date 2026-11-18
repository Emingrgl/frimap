import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CalendarDays, Wallet } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { Trip } from '../../types';
import { formatCurrency, formatDateRange } from '../../utils/format';
import { getTripStatus, todayIso } from '../../utils/trips';
import { MemberAvatar } from './MemberAvatar';
import { TripStatusBadge } from './TripStatusBadge';

interface TripCardProps {
  trip: Trip;
  onPress: () => void;
}

const MAX_AVATARS = 4;

export function TripCard({ trip, onPress }: TripCardProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const members = Object.values(trip.collaborators);
  const extra = members.length - MAX_AVATARS;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        shadow.card,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          marginBottom: spacing.md,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Text style={[typography.heading, { color: colors.text, flex: 1, marginRight: spacing.md }]} numberOfLines={2}>
          {trip.title}
        </Text>
        <TripStatusBadge status={getTripStatus(trip, todayIso())} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, gap: spacing.sm }}>
        <CalendarDays size={16} color={colors.textMuted} />
        <Text style={[typography.body, { color: colors.textMuted }]}>
          {formatDateRange(trip.startDate, trip.endDate)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs, gap: spacing.sm }}>
        <Wallet size={16} color={colors.textMuted} />
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Hedef bütçe: {formatCurrency(trip.targetBudget, trip.currency)}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.md }}>
        {members.slice(0, MAX_AVATARS).map((m, index) => (
          <View
            key={`${m.name}-${index}`}
            style={{
              marginLeft: index === 0 ? 0 : -8,
              borderWidth: 2,
              borderColor: colors.surface,
              borderRadius: 999,
            }}
          >
            <MemberAvatar name={m.name} color={m.color} size={28} />
          </View>
        ))}
        {extra > 0 ? (
          <Text style={[typography.caption, { color: colors.textMuted, marginLeft: spacing.sm }]}>+{extra}</Text>
        ) : null}
      </View>
    </Pressable>
  );
}
