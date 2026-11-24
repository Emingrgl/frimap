import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { FileText, Globe, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';

interface LegalSectionProps {
  icon: React.ReactNode;
  title: string;
  paragraphs: string[];
}

function LegalSection({ icon, title, paragraphs }: LegalSectionProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        padding: spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        {icon}
        <Text style={[typography.subheading, { color: colors.text, flex: 1 }]}>{title}</Text>
      </View>
      {paragraphs.map((text, idx) => (
        <Text key={idx} style={[typography.body, { color: colors.textMuted, fontSize: 14, lineHeight: 20 }]}>
          {text}
        </Text>
      ))}
    </View>
  );
}

export function LegalScreen() {
  const { theme } = useTheme();
  const { colors, spacing, typography } = theme;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl }}
    >
      <LegalSection
        icon={<ShieldCheck size={20} color={colors.primary} />}
        title="KVKK Aydınlatma Metni"
        paragraphs={[
          '6698 sayılı Kişisel Verilerin Korunması Kanunu (“KVKK”) kapsamında; FRIMAP uygulamasını kullanırken paylaştığınız ad-soyad, e-posta adresi, isteğe bağlı profil fotoğrafı, oluşturduğunuz seyahat rotaları, harcama kayıtları ve grup sohbet mesajları yalnızca seyahat planlama ve ortak paylaşım deneyimini sunmak amacıyla işlenir.',
          'Kişisel verileriniz yalnızca aynı davet kodunu paylaştığınız seyahat katılımcıları tarafından görüntülenebilir. Verileriniz üçüncü taraf reklam şirketleriyle paylaşılmaz ve satılmaz.',
          'Profil fotoğrafınızı dilediğiniz zaman profil ekranından kaldırabilir veya hesabınızla ilgili silme/düzeltme taleplerinizi uygulama destek kanallarından iletebilirsiniz.',
        ]}
      />

      <LegalSection
        icon={<Globe size={20} color={colors.secondary} />}
        title="Üçüncü Taraf Servisler ve Gizlilik"
        paragraphs={[
          'Kimlik doğrulama ve gerçek zamanlı senkronizasyon için Google Firebase (Authentication & Cloud Firestore) altyapısı kullanılır.',
          'Harita yer arama için Photon (Komoot), karayolu rota hesaplamaları için OpenRouteService / OSRM ve hava durumu tahminleri için Open-Meteo servislerine yalnızca seçtiğiniz durakların konum koordinatları iletilir; kişisel kimlik bilgileriniz bu servislere gönderilmez.',
        ]}
      />

      <LegalSection
        icon={<FileText size={20} color={colors.success} />}
        title="Kullanım Koşulları ve Sorumluluk Notu"
        paragraphs={[
          'Uygulamada gösterilen bilet fiyatları, yakıt hesaplamaları, rota süreleri ve döviz kurları bilgilendirme amaçlı tahmini değerlerdir. Kesin fiyat ve sefer bilgileri için ilgili ulaşım sağlayıcısının resmi sayfasını kontrol ediniz.',
          'Hava durumu tahminleri ve aktivite önerileri otomatik değerlendirmelere dayanır; seyahat öncesinde resmi meteoroloji uyarılarını dikkate almanız önerilir.',
        ]}
      />

      <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm }]}>
        FRIMAP v1.0.0 · Türkiye &amp; Avrupa Seyahat Planlayıcı
      </Text>
    </ScrollView>
  );
}
