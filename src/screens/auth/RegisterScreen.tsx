import React, { useRef, useState } from 'react';
import { Pressable, Text, type TextInputInstance, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button } from '../../components/common/Button';
import { ConfigWarning } from '../../components/common/ConfigWarning';
import { Input } from '../../components/common/Input';
import { isFirebaseConfigured } from '../../config/env';
import { useTheme } from '../../context/ThemeContext';
import { registerUser } from '../../services/authService';
import type { AuthStackParamList } from '../../types/navigation';
import {
  validateDisplayName,
  validateEmail,
  validatePassword,
  validatePasswordConfirm,
} from '../../utils/validators';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export function RegisterScreen({ navigation }: Props) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const clearError = (field: keyof FieldErrors) => setErrors((prev) => ({ ...prev, [field]: undefined }));

  const handleSubmit = async () => {
    const nextErrors: FieldErrors = {
      name: validateDisplayName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validatePasswordConfirm(password, confirm),
    };
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      await registerUser(name, email, password);
      // Başarılı kayıtta RootNavigator oturumu algılayıp ana yapıya geçer.
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Kayıt tamamlanamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Kayıt Ol" subtitle="Hesabını oluştur, seyahatini planlamaya başla.">
      <ConfigWarning />

      <Input
        label="Ad soyad"
        value={name}
        onChangeText={(v) => {
          setName(v);
          clearError('name');
        }}
        error={errors.name}
        placeholder="Adın"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => emailRef.current?.focus()}
      />

      <Input
        ref={emailRef}
        label="E-posta"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          clearError('email');
        }}
        error={errors.email}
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
          clearError('password');
        }}
        error={errors.password}
        placeholder="En az 8 karakter, harf ve rakam"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => confirmRef.current?.focus()}
      />

      <Input
        ref={confirmRef}
        label="Şifre tekrar"
        value={confirm}
        onChangeText={(v) => {
          setConfirm(v);
          clearError('confirm');
        }}
        error={errors.confirm}
        placeholder="Şifreni tekrar gir"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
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
        label="Hesap oluştur"
        onPress={handleSubmit}
        loading={submitting}
        disabled={!isFirebaseConfigured}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl }}>
        <Text style={[typography.body, { color: colors.textMuted }]}>Zaten hesabın var mı? </Text>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <Text style={[typography.body, { color: colors.primary, fontWeight: '700' }]}>Giriş yap</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}
