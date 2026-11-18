import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Button, ButtonVariant } from './Button';

export interface PlaceholderAction {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
}

interface PlaceholderScreenProps {
  title: string;
  description: string;
  actions?: PlaceholderAction[];
}

/** Aşama 1 için geçici ekran gövdesi. İlgili aşamalarda gerçek içerikle değiştirilecek. */
export function PlaceholderScreen({ title, description, actions = [] }: PlaceholderScreenProps) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, padding: spacing.xl }]}>
      <Text style={[typography.title, { color: colors.text }]}>{title}</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.sm }]}>
        {description}
      </Text>
      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        {actions.map((a) => (
          <Button key={a.label} label={a.label} onPress={a.onPress} variant={a.variant} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
});
