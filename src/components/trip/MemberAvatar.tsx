import React from 'react';
import { Image, Text, View } from 'react-native';

interface MemberAvatarProps {
  name: string;
  color: string;
  size?: number;
  photoUrl?: string | null;
}

/** Açık renklerde (örn. sarı) okunaklılık için koyu, diğerlerinde beyaz yazı kullanır. */
function readableTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#0F172A' : '#FFFFFF';
}

export function MemberAvatar({ name, color, size = 32, photoUrl }: MemberAvatarProps) {
  const initial = name.trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';

  if (photoUrl) {
    return (
      <Image
        source={{ uri: photoUrl }}
        accessibilityLabel={name}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: readableTextColor(color), fontSize: size * 0.42, fontWeight: '700' }}>
        {initial}
      </Text>
    </View>
  );
}
