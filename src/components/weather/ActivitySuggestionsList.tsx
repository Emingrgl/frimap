import React from 'react';
import { Text, View } from 'react-native';
import { AlertTriangle, Compass, Landmark, Sparkles, Utensils } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import type { ActivityCategory, ActivitySuggestion } from '../../types/weather';

interface ActivitySuggestionsListProps {
  suggestions: ActivitySuggestion[];
  forecastDateLabel: string;
}

function CategoryIcon({ category, color }: { category: ActivityCategory; color: string }) {
  switch (category) {
    case 'outdoor':
      return <Compass size={18} color={color} />;
    case 'indoor':
    case 'culture':
      return <Landmark size={18} color={color} />;
    case 'food':
      return <Utensils size={18} color={color} />;
    case 'warning':
      return <AlertTriangle size={18} color={color} />;
  }
}

export function ActivitySuggestionsList({
  suggestions,
  forecastDateLabel,
}: ActivitySuggestionsListProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography, shadow } = theme;

  const getBadgeStyle = (category: ActivityCategory) => {
    switch (category) {
      case 'outdoor':
        return { bg: colors.primarySoft, text: colors.success };
      case 'indoor':
      case 'culture':
        return { bg: colors.primarySoft, text: colors.primary };
      case 'food':
        return { bg: colors.secondarySoft, text: colors.secondary };
      case 'warning':
        return { bg: colors.secondarySoft, text: colors.warning };
    }
  };

  return (
    <View style={{ marginBottom: spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs }}>
        <Sparkles size={18} color={colors.primary} />
        <Text style={[typography.subheading, { color: colors.text }]}>
          Aktivite ve Gezi Önerileri
        </Text>
      </View>
      <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.md }]}>
        {forecastDateLabel} hava koşullarına göre önerilen planlar
      </Text>

      <View style={{ gap: spacing.md }}>
        {suggestions.map((item) => {
          const badgeColors = getBadgeStyle(item.category);

          return (
            <View
              key={item.id}
              style={[
                shadow.card,
                {
                  backgroundColor: colors.surface,
                  borderRadius: radius.card,
                  padding: spacing.lg,
                  borderLeftWidth: 4,
                  borderLeftColor: badgeColors.text,
                },
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: spacing.xs,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flex: 1 }}>
                  <CategoryIcon category={item.category} color={badgeColors.text} />
                  <Text style={[typography.subheading, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: badgeColors.bg,
                    borderRadius: radius.pill,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 2,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: badgeColors.text }}>
                    {item.badge}
                  </Text>
                </View>
              </View>

              <Text style={[typography.body, { color: colors.textMuted, fontSize: 13, lineHeight: 18 }]}>
                {item.description}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
