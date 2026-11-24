import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Flame, Heart, Sparkles, Utensils } from 'lucide-react-native';
import { Button } from '../../components/common/Button';
import { useTheme } from '../../context/ThemeContext';

const KAJUN_COUNT_KEY = 'frimap.kajunCount.v1';

interface KajunTier {
  id: string;
  emoji: string;
  title: string;
  priceLabel: string;
  perk: string;
}

const KAJUN_TIERS: KajunTier[] = [
  {
    id: 'tender',
    emoji: '🍗',
    title: '1 Çıtır Kajun',
    priceLabel: '50 ₺',
    perk: 'Kodlardaki bir bug’ı korkutup kaçırır.',
  },
  {
    id: 'menu',
    emoji: '🍟',
    title: 'Kajun Menü + Patates',
    priceLabel: '180 ₺',
    perk: 'Harita animasyonuna +15 FPS moral desteği sağlar.',
  },
  {
    id: 'bucket',
    emoji: 'Bucket 🪣',
    title: 'Dev Kova Kajun',
    priceLabel: '350 ₺',
    perk: 'Geliştiriciyi sabaha kadar yeni özellik yazmaya ikna eder.',
  },
];

const FUN_THANKS = [
  'Kajun enerjisi sisteme yüklendi! Geliştirici şu an sos seçiyor...',
  'Teşekkürler! Çıtır tavuk kokusu buraya kadar geldi, yeni özellikler yolda!',
  'Moral puanı +100! Bir sonraki güncelleme daha da çıtır olacak.',
];

export function DonateScreen() {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const [selectedId, setSelectedId] = useState<string>('menu');
  const [kajunCount, setKajunCount] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(KAJUN_COUNT_KEY)
      .then((val) => {
        if (!mounted) return;
        const n = Number(val);
        if (Number.isFinite(n) && n > 0) setKajunCount(n);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const selectedTier = KAJUN_TIERS.find((t) => t.id === selectedId) ?? KAJUN_TIERS[1];

  const handleOrderKajun = () => {
    const next = kajunCount + 1;
    setKajunCount(next);
    void AsyncStorage.setItem(KAJUN_COUNT_KEY, String(next)).catch(() => {});

    const message = FUN_THANKS[next % FUN_THANKS.length] ?? FUN_THANKS[0];
    Alert.alert(
      `🍗 ${selectedTier.title} Ismarlandı!`,
      `${message}\n\n(Bu ekran şimdilik tamamen moral & şaka amaçlıdır; kartından gerçek para çekilmez! 😉)`,
    );
  };

  const handleShareSupport = async () => {
    try {
      await Share.share({
        message:
          'FRIMAP ile tatil rotası planlıyorum, geliştiriciye bir kajun menü ısmarlamayı unutma! 🍗🗺️',
      });
    } catch {
      // Kullanıcı paylaşımı iptal ettiyse sorun yok.
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl }}
    >
      {/* Üst Esprili Kart */}
      <View
        style={[
          shadow.card,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            padding: spacing.xl,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: colors.secondary,
          },
        ]}
      >
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: colors.secondarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: spacing.md,
          }}
        >
          <Utensils size={34} color={colors.secondary} />
        </View>

        <Text style={[typography.heading, { color: colors.text, textAlign: 'center' }]}>
          Bağış Atın Da Kajun Yiyelim! 🍗
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm, lineHeight: 21 },
          ]}
        >
          FRIMAP kodlanırken tüketilen kahve ve kajun baharatlı çıtır tavuk stokları kritik seviyeye
          indi. Geliştiriciye moral vermek için aşağıdaki menülerden birini seçebilirsin!
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            backgroundColor: colors.primarySoft,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            borderRadius: radius.pill,
            marginTop: spacing.md,
          }}
        >
          <Flame size={15} color={colors.primary} />
          <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
            Gönderilen Kajun Moral Puanı: {kajunCount}
          </Text>
        </View>
      </View>

      {/* Menü Seçenekleri */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[typography.subheading, { color: colors.text }]}>Kajun Destek Menüsü</Text>
        {KAJUN_TIERS.map((tier) => {
          const isSelected = tier.id === selectedId;
          return (
            <Pressable
              key={tier.id}
              onPress={() => setSelectedId(tier.id)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                backgroundColor: isSelected ? colors.secondarySoft : colors.surface,
                borderRadius: radius.card,
                borderWidth: isSelected ? 2 : 1,
                borderColor: isSelected ? colors.secondary : colors.border,
                padding: spacing.md,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Text style={{ fontSize: 24 }}>{tier.id === 'bucket' ? '🪣' : tier.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[typography.subheading, { color: colors.text }]}>{tier.title}</Text>
                <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
                  {tier.perk}
                </Text>
              </View>
              <Text style={[typography.subheading, { color: colors.secondary, fontWeight: '800' }]}>
                {tier.priceLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: spacing.md }}>
        <Pressable
          onPress={handleOrderKajun}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            backgroundColor: colors.secondary,
            borderRadius: radius.control,
            paddingVertical: spacing.md,
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <Heart size={18} color="#FFFFFF" />
          <Text style={[typography.subheading, { color: '#FFFFFF' }]}>
            {selectedTier.title} Ismarla ({selectedTier.priceLabel})
          </Text>
        </Pressable>

        <Button
          label="Arkadaşlarına Öner"
          onPress={() => void handleShareSupport()}
          variant="ghost"
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.xs,
        }}
      >
        <Sparkles size={14} color={colors.textMuted} />
        <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center' }]}>
          Ödeme altyapısı bağlı değildir — gönlünden kopması yeter!
        </Text>
      </View>
    </ScrollView>
  );
}
