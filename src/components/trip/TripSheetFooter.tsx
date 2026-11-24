import React from 'react';
import { Text, View } from 'react-native';
import { Share2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { Trip } from '../../types';
import { Button } from '../common/Button';
import { MemberAvatar } from './MemberAvatar';

interface TripSheetFooterProps {
  trip: Trip;
  currentUid: string | null;
  isOwner: boolean;
  onShare: () => void;
  onChat: () => void;
  onWeather: () => void;
  onExpenses: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onLeave: () => void;
}

/** Sheet'in altındaki davet kodu, katılımcılar ve seyahat işlemleri. */
export function TripSheetFooter({
  trip,
  currentUid,
  isOwner,
  onShare,
  onChat,
  onWeather,
  onExpenses,
  onEdit,
  onDelete,
  onLeave,
}: TripSheetFooterProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const members = Object.entries(trip.collaborators).sort(([a], [b]) =>
    a === trip.ownerId ? -1 : b === trip.ownerId ? 1 : 0,
  );

  const cardStyle = {
    backgroundColor: colors.background,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginTop: spacing.md,
  };

  return (
    <View>
      <View style={cardStyle}>
        <Text style={[typography.subheading, { color: colors.text }]}>Davet kodu</Text>
        <Text
          selectable
          style={{
            fontSize: 30,
            fontWeight: '800',
            letterSpacing: 6,
            color: colors.primary,
            textAlign: 'center',
            marginVertical: spacing.md,
          }}
        >
          {trip.inviteCode}
        </Text>
        <Button label="Kodu paylaş" onPress={onShare} variant="secondary" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm }}>
          <Share2 size={14} color={colors.textMuted} />
          <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]}>
            Arkadaşların bu kodla &quot;Seyahate Katıl&quot; ekranından katılabilir.
          </Text>
        </View>
      </View>

      <View style={cardStyle}>
        <Text style={[typography.subheading, { color: colors.text, marginBottom: spacing.md }]}>
          Katılımcılar ({members.length})
        </Text>
        {members.map(([uid, member]) => (
          <View
            key={uid}
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm }}
          >
            <MemberAvatar name={member.name} color={member.color} size={34} />
            <Text style={[typography.body, { color: colors.text, flex: 1 }]}>
              {member.name}
              {uid === currentUid ? ' (sen)' : ''}
            </Text>
            {uid === trip.ownerId ? (
              <Text style={[typography.caption, { color: colors.textMuted }]}>Sahip</Text>
            ) : null}
          </View>
        ))}
      </View>

      <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
        <Button label="Seyahat sohbeti" onPress={onChat} variant="secondary" />
        <Button label="Bütçe ve Harcamalar" onPress={onExpenses} variant="secondary" />
        <Button label="Hava durumu" onPress={onWeather} variant="ghost" />
        {isOwner ? (
          <>
            <Button label="Seyahati düzenle" onPress={onEdit} />
            <Button label="Seyahati sil" onPress={onDelete} variant="ghost" />
          </>
        ) : (
          <Button label="Seyahatten ayrıl" onPress={onLeave} variant="ghost" />
        )}
      </View>
    </View>
  );
}
