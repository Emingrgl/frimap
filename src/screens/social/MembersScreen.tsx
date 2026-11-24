import React from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MessageCircle, Share2 } from 'lucide-react-native';
import { Button } from '../../components/common/Button';
import { ErrorView } from '../../components/common/ErrorView';
import { LoadingView } from '../../components/common/LoadingView';
import { MemberAvatar } from '../../components/trip/MemberAvatar';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTrip } from '../../hooks/useTrip';
import type { TripStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<TripStackParamList, 'Members'>;

export function MembersScreen({ navigation, route }: Props) {
  const { tripId } = route.params;
  const { user } = useAuth();
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const { trip, loading, error, retry } = useTrip(tripId);

  if (loading) return <LoadingView message="Katılımcılar yükleniyor..." />;
  if (error) return <ErrorView message={error} onRetry={retry} />;
  if (!trip) return <ErrorView message="Seyahat bulunamadı." onRetry={retry} />;

  const members = Object.entries(trip.collaborators).sort(([a], [b]) =>
    a === trip.ownerId ? -1 : b === trip.ownerId ? 1 : 0,
  );

  const handleShare = async () => {
    try {
      await Share.share({
        message: `FRIMAP'ta "${trip.title}" seyahatime katıl! Davet kodu: ${trip.inviteCode}`,
      });
    } catch {
      // Kullanıcı paylaşımı iptal ettiyse işlem gerekmez.
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text style={[typography.subheading, { color: colors.text, marginBottom: spacing.md }]}>
          Katılımcılar ({members.length}/10)
        </Text>

        {members.map(([uid, member]) => (
          <View
            key={uid}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              paddingVertical: spacing.sm,
            }}
          >
            <MemberAvatar name={member.name} color={member.color} size={38} />
            <Text style={[typography.body, { color: colors.text, flex: 1 }]}>
              {member.name}
              {uid === user?.uid ? ' (sen)' : ''}
            </Text>
            {uid === trip.ownerId ? (
              <View
                style={{
                  backgroundColor: colors.primarySoft,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 3,
                  borderRadius: radius.pill,
                }}
              >
                <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                  Sahip
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </View>

      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.lg,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Text style={[typography.subheading, { color: colors.text }]}>Davet Kodu</Text>
        <Text
          selectable
          style={{
            fontSize: 28,
            fontWeight: '800',
            letterSpacing: 6,
            color: colors.primary,
            textAlign: 'center',
            marginVertical: spacing.md,
          }}
        >
          {trip.inviteCode}
        </Text>
        <Button label="Kodu Paylaş" onPress={() => void handleShare()} variant="secondary" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm }}>
          <Share2 size={14} color={colors.textMuted} />
          <Text style={[typography.caption, { color: colors.textMuted, flex: 1 }]}>
            Aynı koda sahip kişiler seyahate katılıp sohbete dahil olabilir.
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => navigation.navigate('TripChat', { tripId })}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          backgroundColor: colors.primary,
          borderRadius: radius.control,
          paddingVertical: spacing.md,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <MessageCircle size={18} color={colors.onPrimary} />
        <Text style={[typography.subheading, { color: colors.onPrimary }]}>Seyahat Sohbetine Git</Text>
      </Pressable>
    </ScrollView>
  );
}
