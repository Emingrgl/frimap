import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import type { Collaborator, TripMessage } from '../../types';
import { MemberAvatar } from '../trip/MemberAvatar';

interface MessageBubbleProps {
  message: TripMessage;
  isOwn: boolean;
  collaborator?: Collaborator;
  showSenderHeader: boolean;
  onLongPress?: () => void;
}

function formatMessageTime(message: TripMessage): string {
  if (!message.createdAt || typeof message.createdAt.toDate !== 'function') {
    return '';
  }
  const date = message.createdAt.toDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) return time;
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)} ${time}`;
}

export function MessageBubble({
  message,
  isOwn,
  collaborator,
  showSenderHeader,
  onLongPress,
}: MessageBubbleProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  const senderName = collaborator?.name ?? message.senderName;
  const senderColor = collaborator?.color ?? message.senderColor;
  const timeLabel = formatMessageTime(message);

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: isOwn ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        marginBottom: showSenderHeader ? spacing.sm : 4,
        gap: spacing.xs,
      }}
    >
      {!isOwn ? (
        <View style={{ width: 28, alignItems: 'center' }}>
          {showSenderHeader ? <MemberAvatar name={senderName} color={senderColor} size={28} /> : null}
        </View>
      ) : null}

      <Pressable
        onLongPress={isOwn ? onLongPress : undefined}
        delayLongPress={350}
        style={({ pressed }) => ({
          maxWidth: '78%',
          backgroundColor: isOwn ? colors.primary : colors.surface,
          borderRadius: radius.card,
          borderBottomRightRadius: isOwn ? 4 : radius.card,
          borderBottomLeftRadius: isOwn ? radius.card : 4,
          borderWidth: isOwn ? 0 : 1,
          borderColor: colors.border,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 1,
          opacity: pressed && isOwn ? 0.85 : 1,
        })}
      >
        {!isOwn && showSenderHeader ? (
          <Text
            style={[
              typography.caption,
              {
                color: senderColor,
                fontWeight: '700',
                marginBottom: 2,
              },
            ]}
            numberOfLines={1}
          >
            {senderName}
          </Text>
        ) : null}

        <Text
          style={[
            typography.body,
            {
              color: isOwn ? colors.onPrimary : colors.text,
              lineHeight: 20,
            },
          ]}
        >
          {message.text}
        </Text>

        {timeLabel ? (
          <Text
            style={{
              fontSize: 10,
              marginTop: 4,
              alignSelf: 'flex-end',
              color: isOwn ? 'rgba(255,255,255,0.75)' : colors.textMuted,
            }}
          >
            {timeLabel}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}
