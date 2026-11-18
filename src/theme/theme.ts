export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  primarySoft: string;
  secondary: string;
  secondarySoft: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  onPrimary: string;
  success: string;
  warning: string;
  danger: string;
}

export const lightColors: ThemeColors = {
  primary: '#2563EB', // Pusula Mavisi
  primarySoft: '#DBEAFE',
  secondary: '#F97316', // Ufuk Turuncusu
  secondarySoft: '#FFEDD5',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  onPrimary: '#FFFFFF',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const darkColors: ThemeColors = {
  primary: '#2563EB',
  primarySoft: '#1E3A8A',
  secondary: '#F97316',
  secondarySoft: '#7C2D12',
  background: '#0F172A',
  surface: '#1E293B',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  border: '#334155',
  onPrimary: '#FFFFFF',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
};

export const radius = {
  card: 16,
  control: 12, // Buton ve input
  sheet: 24, // BottomSheet
  pill: 999, // Rozet ve çip
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const },
  heading: { fontSize: 20, fontWeight: '700' as const },
  subheading: { fontSize: 16, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '500' as const },
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
} as const;

export interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
  radius: typeof radius;
  spacing: typeof spacing;
  typography: typeof typography;
  shadow: typeof shadow;
}

export function createTheme(mode: ThemeMode): Theme {
  return {
    mode,
    colors: mode === 'dark' ? darkColors : lightColors,
    radius,
    spacing,
    typography,
    shadow,
  };
}
