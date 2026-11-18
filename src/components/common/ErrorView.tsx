import React from 'react';
import { Text, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { Button } from './Button';

interface ErrorViewProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorView({ message, onRetry }: ErrorViewProps) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
      <AlertTriangle size={40} color={colors.danger} />
      <Text
        style={[
          typography.body,
          { color: colors.text, textAlign: 'center', marginTop: spacing.md, marginBottom: spacing.lg },
        ]}
      >
        {message}
      </Text>
      {onRetry ? <Button label="Tekrar dene" onPress={onRetry} variant="ghost" /> : null}
    </View>
  );
}
