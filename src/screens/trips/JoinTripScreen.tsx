import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { joinTripByCode } from '../../services/tripService';
import type { TripStackParamList } from '../../types/navigation';
import { normalizeInviteCode } from '../../utils/inviteCode';
import { validateInviteCodeInput } from '../../utils/validators';

type Props = NativeStackScreenProps<TripStackParamList, 'JoinTrip'>;

export function JoinTripScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;
  const { user } = useAuth();

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const error = validateInviteCodeInput(code);
    setCodeError(error);
    setSubmitError(null);
    if (error || !user) return;

    setSubmitting(true);
    try {
      const { tripId } = await joinTripByCode(user, code);
      navigation.replace('TripDetail', { tripId });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Seyahate katılınamadı.');
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.xl }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <Text style={[typography.body, { color: colors.textMuted, marginBottom: spacing.xl }]}>
        Arkadaşının paylaştığı 6 karakterli davet kodunu gir. Katıldıktan sonra seyahati hesabında görürsün.
      </Text>

      <Input
        label="Davet kodu"
        value={code}
        onChangeText={(v) => {
          setCode(normalizeInviteCode(v));
          setCodeError(undefined);
        }}
        error={codeError}
        placeholder="Örn. K7M2QX"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={6}
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
      />

      {submitError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[typography.body, { color: colors.danger, marginBottom: spacing.lg }]}
        >
          {submitError}
        </Text>
      ) : null}

      <Button label="Seyahate katıl" onPress={handleSubmit} loading={submitting} />

      <Text style={[typography.caption, { color: colors.textMuted, marginTop: spacing.xl, textAlign: 'center' }]}>
        E-posta ile davet etme özelliği Aşama 7&apos;de eklenecek.
      </Text>
    </ScrollView>
  );
}
