import React, { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MessageCircle, Send, Users } from 'lucide-react-native';
import { MessageBubble } from '../../components/chat/MessageBubble';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { MemberAvatar } from '../../components/trip/MemberAvatar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTrip } from '../../hooks/useTrip';
import { useTripChat } from '../../hooks/useTripChat';
import {
  deleteTripMessage,
  MAX_MESSAGE_LENGTH,
  sendTripMessage,
} from '../../services/chatService';
import type { TripMessage } from '../../types';
import type { TripStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<TripStackParamList, 'TripChat'>;

export function TripChatScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const insets = useSafeAreaInsets();

  const { trip, loading: tripLoading, error: tripError, retry: retryTrip } = useTrip(tripId);
  const { messages, loading: chatLoading, error: chatError, retry: retryChat } = useTripChat(tripId);

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const memberCount = useMemo(
    () => (trip ? Object.keys(trip.collaborators).length : 0),
    [trip],
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: trip ? `${trip.title} · Sohbet` : 'Seyahat Sohbeti',
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate('Members', { tripId })}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Katılımcıları gör"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <Users size={18} color={colors.primary} />
          {memberCount > 0 ? (
            <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
              {memberCount}
            </Text>
          ) : null}
        </Pressable>
      ),
    });
  }, [navigation, trip, tripId, memberCount, colors.primary, typography.caption]);

  const handleSend = useCallback(async () => {
    if (!user || sending) return;
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    setDraft('');
    try {
      await sendTripMessage(tripId, text, user);
    } catch (e) {
      setDraft(text); // Hata olursa taslağı geri yükle
      Alert.alert('Gönderilemedi', e instanceof Error ? e.message : 'Mesaj gönderilemedi.');
    } finally {
      setSending(false);
    }
  }, [user, sending, draft, tripId]);

  const confirmDelete = useCallback(
    (msg: TripMessage) => {
      Alert.alert('Mesajı sil', 'Bu mesaj herkes için silinsin mi?', [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            deleteTripMessage(tripId, msg.id).catch((e: unknown) =>
              Alert.alert('Silinemedi', e instanceof Error ? e.message : 'Bir hata oluştu.'),
            );
          },
        },
      ]);
    },
    [tripId],
  );

  if (tripLoading || chatLoading) return <LoadingView message="Sohbet yükleniyor..." />;
  if (tripError) return <ErrorView message={tripError} onRetry={retryTrip} />;
  if (chatError) return <ErrorView message={chatError} onRetry={retryChat} />;
  if (!trip) return <ErrorView message="Seyahat bulunamadı." onRetry={retryTrip} />;

  const members = Object.entries(trip.collaborators);
  const canSend = draft.trim().length > 0 && !sending;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
    >
      {/* Katılımcı Şeridi */}
      <Pressable
        onPress={() => navigation.navigate('Members', { tripId })}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          gap: spacing.sm,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {members.slice(0, 5).map(([uid, member], idx) => (
            <View key={uid} style={{ marginLeft: idx === 0 ? 0 : -8 }}>
              <MemberAvatar name={member.name} color={member.color} size={26} />
            </View>
          ))}
        </View>
        <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]} numberOfLines={1}>
          {members.map(([, m]) => m.name).join(', ')}
        </Text>
      </Pressable>

      {/* Mesaj Listesi */}
      {messages.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing.lg }}>
          <EmptyState
            icon={<MessageCircle size={40} color={colors.primary} />}
            title="Henüz mesaj yok"
            description="Bu seyahatteki arkadaşlarınla rota, saat ve buluşma detaylarını buradan konuşabilirsin."
          />
        </View>
      ) : (
        <FlatList
          data={messages}
          inverted
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
          }}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          renderItem={({ item, index }) => {
            const isOwn = item.senderId === user?.uid;
            // Inverted listede index+1 görsel olarak üstteki (daha eski) mesajdır.
            const olderMsg = messages[index + 1];
            const showSenderHeader = !olderMsg || olderMsg.senderId !== item.senderId;

            return (
              <MessageBubble
                message={item}
                isOwn={isOwn}
                collaborator={trip.collaborators[item.senderId]}
                showSenderHeader={showSenderHeader}
                onLongPress={() => confirmDelete(item)}
              />
            );
          }}
        />
      )}

      {/* Mesaj Yazma Alanı */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          paddingTop: spacing.sm,
          paddingBottom: Math.max(spacing.sm, insets.bottom),
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        }}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Mesaj yaz..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={MAX_MESSAGE_LENGTH}
          style={[
            typography.body,
            {
              flex: 1,
              color: colors.text,
              backgroundColor: colors.background,
              borderRadius: radius.card,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: spacing.md,
              paddingVertical: Platform.OS === 'ios' ? 10 : 8,
              maxHeight: 110,
            },
          ]}
        />

        <Pressable
          onPress={() => void handleSend()}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Mesaj gönder"
          style={({ pressed }) => ({
            width: 42,
            height: 42,
            borderRadius: 21,
            backgroundColor: canSend ? colors.primary : colors.border,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          {sending ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Send size={18} color={canSend ? colors.onPrimary : colors.textMuted} />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
