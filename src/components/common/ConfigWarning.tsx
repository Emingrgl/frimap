import React from 'react';
import { Text, View } from 'react-native';
import { isFirebaseConfigured } from '../../config/env';
import { useTheme } from '../../context/ThemeContext';

/** Firebase değişkenleri eksikse uyarı gösterir; yapılandırılmışsa hiçbir şey çizmez. */
export function ConfigWarning() {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  if (isFirebaseConfigured) return null;

  return (
    <View
      style={{
        backgroundColor: colors.secondarySoft,
        borderRadius: radius.control,
        padding: spacing.md,
        marginBottom: spacing.lg,
      }}
    >
      <Text style={[typography.caption, { color: colors.text }]}>
        Firebase yapılandırılmamış. .env dosyasındaki EXPO_PUBLIC_FIREBASE_* değerlerini doldurup
        uygulamayı &quot;npx expo start -c&quot; ile yeniden başlat.
      </Text>
    </View>
  );
}
