import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { signOutUser } from '../../services/authService';

export function ProfileScreen() {
  const { user } = useAuth();
  const { theme, preference, setPreference } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPreference = preference === 'dark' ? 'light' : 'dark';
  const initial = (user?.displayName ?? '?').charAt(0).toUpperCase();

  const handleSignOut = async () => {
    setError(null);
    setSigningOut(true);
    try {
      await signOutUser();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Çıkış yapılamadı.');
      setSigningOut(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.xl }}>
      <View
        style={[
          shadow.card,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            padding: spacing.xl,
            alignItems: 'center',
          },
        ]}
      >
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: radius.pill,
            backgroundColor: user?.color ?? colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.md,
          }}
        >
          <Text style={[typography.title, { color: '#FFFFFF' }]}>{initial}</Text>
        </View>
        <Text style={[typography.heading, { color: colors.text }]}>{user?.displayName}</Text>
        <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.xs }]}>
          {user?.email}
        </Text>
      </View>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <Button
          label={nextPreference === 'dark' ? 'Koyu temaya geç' : 'Açık temaya geç'}
          onPress={() => setPreference(nextPreference)}
          variant="secondary"
        />
        <Button label="Çıkış yap" onPress={handleSignOut} variant="ghost" loading={signingOut} />
        {error ? <Text style={[typography.body, { color: colors.danger }]}>{error}</Text> : null}
      </View>
    </View>
  );
}
