import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Compass } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

/** Giriş ve kayıt ekranları için ortak, klavyeye duyarlı iskelet. */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.xl }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ alignItems: 'center', marginBottom: spacing.xxl }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: radius.card,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.md,
              }}
            >
              <Compass size={34} color={colors.onPrimary} />
            </View>
            <Text style={[typography.title, { color: colors.text }]}>{title}</Text>
            <Text
              style={[
                typography.body,
                { color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
              ]}
            >
              {subtitle}
            </Text>
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
