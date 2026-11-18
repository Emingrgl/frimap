import React, { useRef, useState } from 'react';
import { Pressable, Text, type TextInputInstance, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/common/Button';
import { ConfigWarning } from '../../components/common/ConfigWarning';
import { Input } from '../../components/common/Input';
import { isFirebaseConfigured } from '../../config/env';
import { useTheme } from '../../context/ThemeContext';
import { signInUser } from '../../services/authService';
import type { AuthStackParamList } from '../../types/navigation';
import { validateEmail } from '../../utils/validators';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<TextInputInstance>(null);

  const handleSubmit = async () => {
    const nextEmailError = validateEmail(email);
    const nextPasswordError = password ? undefined : 'Şifre gerekli.';
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setSubmitError(null);
    if (nextEmailError || nextPasswordError) return;

    setSubmitting(true);
    try {
      await signInUser(email, password);
      // Başarılı girişte RootNavigator oturumu algılayıp ana yapıya geçer.
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Giriş yapılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="FRIMAP" subtitle="Türkiye ve Avrupa'da arkadaşlarınla birlikte seyahat planla.">
      <ConfigWarning />

      <Input
        label="E-posta"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          setEmailError(undefined);
        }}
        error={emailError}
        placeholder="ornek@mail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <Input
        ref={passwordRef}
        label="Şifre"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setPasswordError(undefined);
        }}
        error={passwordError}
        placeholder="Şifren"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password"
        textContentType="password"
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

      <Button
        label="Giriş yap"
        onPress={handleSubmit}
        loading={submitting}
        disabled={!isFirebaseConfigured}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl }}>
        <Text style={[typography.body, { color: colors.textMuted }]}>Hesabın yok mu? </Text>
        <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8}>
          <Text style={[typography.body, { color: colors.primary, fontWeight: '700' }]}>Kayıt ol</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}
