import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Bell,
  Camera,
  ChevronRight,
  FileText,
  LogOut,
  Settings,
  Utensils,
} from 'lucide-react-native';
import { MemberAvatar } from '../../components/trip/MemberAvatar';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { signOutUser } from '../../services/authService';
import { updateUserPhoto } from '../../services/userService';
import type { ProfileStackParamList } from '../../types/navigation';
import { pickAndCompressProfilePhoto } from '../../utils/profilePhoto';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>;

interface MenuRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  badgeCount?: number;
  onPress: () => void;
}

function MenuRow({ icon, title, subtitle, badgeCount, onPress }: MenuRowProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        opacity: pressed ? 0.88 : 1,
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </View>

      <View style={{ flex: 1 }}>
        <Text style={[typography.subheading, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {badgeCount && badgeCount > 0 ? (
        <View
          style={{
            minWidth: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 6,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      ) : null}

      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export function ProfileScreen({ navigation }: Props) {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const [photoBusy, setPhotoBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePickPhoto = async (source: 'library' | 'camera') => {
    if (!user || photoBusy) return;
    setPhotoBusy(true);
    try {
      const dataUri = await pickAndCompressProfilePhoto(source);
      if (dataUri) {
        await updateUserPhoto(user.uid, dataUri);
      }
    } catch (e) {
      Alert.alert('Fotoğraf güncellenemedi', e instanceof Error ? e.message : 'Bir hata oluştu.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!user || photoBusy) return;
    setPhotoBusy(true);
    try {
      await updateUserPhoto(user.uid, null);
    } catch (e) {
      Alert.alert('Fotoğraf kaldırılamadı', e instanceof Error ? e.message : 'Bir hata oluştu.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const openPhotoOptions = () => {
    const buttons: { text: string; style?: 'cancel' | 'destructive'; onPress?: () => void }[] = [
      { text: 'Galeriden Seç', onPress: () => void handlePickPhoto('library') },
      { text: 'Fotoğraf Çek', onPress: () => void handlePickPhoto('camera') },
    ];
    if (user?.photoUrl) {
      buttons.push({
        text: 'Fotoğrafı Kaldır',
        style: 'destructive',
        onPress: () => void handleRemovePhoto(),
      });
    }
    buttons.push({ text: 'Vazgeç', style: 'cancel' });

    Alert.alert('Profil Fotoğrafı', 'Profil fotoğrafını nasıl güncellemek istersin?', buttons);
  };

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
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        flexGrow: 1,
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      {/* Profil Kartı */}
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
        <Pressable
          onPress={openPhotoOptions}
          disabled={photoBusy}
          accessibilityRole="button"
          accessibilityLabel="Profil fotoğrafını değiştir"
          style={{ position: 'relative', marginBottom: spacing.md }}
        >
          <MemberAvatar
            name={user?.displayName ?? '?'}
            color={user?.color ?? colors.primary}
            photoUrl={user?.photoUrl}
            size={88}
          />
          <View
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: colors.primary,
              borderWidth: 2,
              borderColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {photoBusy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Camera size={15} color="#FFFFFF" />
            )}
          </View>
        </Pressable>

        <Text style={[typography.heading, { color: colors.text }]}>{user?.displayName}</Text>
        <Text style={[typography.body, { color: colors.textMuted, marginTop: spacing.xs }]}>
          {user?.email}
        </Text>

        <Pressable
          onPress={openPhotoOptions}
          disabled={photoBusy}
          style={{ marginTop: spacing.sm }}
        >
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
            {user?.photoUrl ? 'Profil fotoğrafını değiştir' : 'Profil fotoğrafı ekle'}
          </Text>
        </Pressable>
      </View>

      {/* Menü Öğeleri */}
      <View style={{ gap: spacing.sm }}>
        <MenuRow
          icon={<Bell size={20} color={colors.primary} />}
          title="Bildirimler"
          subtitle="Seyahat değişiklikleri ve sohbet bildirimleri"
          badgeCount={unreadCount}
          onPress={() => navigation.navigate('Notifications')}
        />
        <MenuRow
          icon={<Settings size={20} color={colors.primary} />}
          title="Ayarlar"
          subtitle="Bildirim ayarları ve tema tercihleri"
          onPress={() => navigation.navigate('Settings')}
        />
        <MenuRow
          icon={<FileText size={20} color={colors.textMuted} />}
          title="Aydınlatma Metinleri"
          subtitle="KVKK, gizlilik ve kullanım koşulları"
          onPress={() => navigation.navigate('Legal')}
        />
      </View>

      {/* Çıkış Yap */}
      <View style={{ gap: spacing.sm }}>
        <Pressable
          onPress={() => void handleSignOut()}
          disabled={signingOut}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            paddingVertical: spacing.md,
            opacity: signingOut ? 0.6 : pressed ? 0.85 : 1,
          })}
        >
          {signingOut ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <LogOut size={18} color={colors.danger} />
          )}
          <Text style={[typography.subheading, { color: colors.danger }]}>Çıkış Yap</Text>
        </Pressable>
        {error ? <Text style={[typography.caption, { color: colors.danger }]}>{error}</Text> : null}
      </View>

      {/* En Altta Geliştirici Bağış Butonu */}
      <View style={{ marginTop: 'auto', paddingTop: spacing.sm }}>
        <Pressable
          onPress={() => navigation.navigate('Donate')}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            backgroundColor: colors.secondarySoft,
            borderWidth: 1.5,
            borderColor: colors.secondary,
            borderRadius: radius.card,
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <Utensils size={18} color={colors.secondary} />
          <Text style={[typography.subheading, { color: colors.secondary, fontWeight: '700' }]}>
            Bağış Atın Da Kajun Yiyelim 🍗
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
