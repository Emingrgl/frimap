import React from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { Bell, Moon, Volume2 } from 'lucide-react-native';
import { Button } from '../../components/common/Button';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { useNotifications } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import type { ThemePreference } from '../../context/ThemeContext';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açık' },
  { value: 'dark', label: 'Koyu' },
];

interface SettingRowProps {
  title: string;
  description: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (val: boolean) => void;
}

function SettingSwitchRow({
  title,
  description,
  value,
  disabled = false,
  onValueChange,
}: SettingRowProps) {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>{title}</Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export function SettingsScreen() {
  const { theme, preference, setPreference } = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const { settings, updateSettings, sendTestNotification } = useNotifications();

  const cardStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }}
    >
      {/* Tema Ayarları */}
      <View style={cardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
          <Moon size={18} color={colors.primary} />
          <Text style={[typography.subheading, { color: colors.text }]}>Tema Ayarları</Text>
        </View>
        <SegmentedControl<ThemePreference>
          options={THEME_OPTIONS}
          value={preference}
          onChange={setPreference}
        />
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          &quot;Sistem&quot; seçilirse telefonunun açık veya koyu mod ayarı otomatik izlenir.
        </Text>
      </View>

      {/* Bildirim Ayarları */}
      <View style={cardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
          <Bell size={18} color={colors.primary} />
          <Text style={[typography.subheading, { color: colors.text }]}>Bildirim Ayarları</Text>
        </View>

        <SettingSwitchRow
          title="Seyahat Bildirimleri"
          description="Aynı seyahatteki diğer katılımcılar değişiklik yaptığında bildirim al."
          value={settings.enabled}
          onValueChange={(enabled) => void updateSettings({ enabled })}
        />

        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.xs }} />

        <SettingSwitchRow
          title="Rota ve Durak Değişiklikleri"
          description="Durak ekleme, silme, sıralama ve ulaşım tercih değişiklikleri."
          value={settings.tripChanges}
          disabled={!settings.enabled}
          onValueChange={(tripChanges) => void updateSettings({ tripChanges })}
        />

        <SettingSwitchRow
          title="Harcama ve Bütçe"
          description="Yeni harcama ekleme, güncelleme veya silme işlemleri."
          value={settings.expenseChanges}
          disabled={!settings.enabled}
          onValueChange={(expenseChanges) => void updateSettings({ expenseChanges })}
        />

        <SettingSwitchRow
          title="Katılımcılar"
          description="Seyahate yeni biri katıldığında veya ayrıldığında haber ver."
          value={settings.memberChanges}
          disabled={!settings.enabled}
          onValueChange={(memberChanges) => void updateSettings({ memberChanges })}
        />

        <SettingSwitchRow
          title="Sohbet Mesajları"
          description="Seyahat grup sohbetinden gelen yeni mesajlar."
          value={settings.chatMessages}
          disabled={!settings.enabled}
          onValueChange={(chatMessages) => void updateSettings({ chatMessages })}
        />

        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: spacing.xs }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs }}>
          <Volume2 size={16} color={colors.textMuted} />
          <View style={{ flex: 1 }}>
            <SettingSwitchRow
              title="Bildirim Sesi"
              description="Bildirim geldiğinde cihaz sesi çalsın."
              value={settings.soundEnabled}
              disabled={!settings.enabled}
              onValueChange={(soundEnabled) => void updateSettings({ soundEnabled })}
            />
          </View>
        </View>

        <View style={{ marginTop: spacing.md }}>
          <Button
            label="Test Bildirimi Gönder"
            onPress={() => void sendTestNotification()}
            variant="ghost"
          />
        </View>
      </View>
    </ScrollView>
  );
}
