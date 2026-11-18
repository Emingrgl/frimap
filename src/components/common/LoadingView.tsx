import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

export function LoadingView({ message }: { message?: string }) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? (
        <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.md }]}>{message}</Text>
      ) : null}
    </View>
  );
}
