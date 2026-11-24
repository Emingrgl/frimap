import React from 'react';
import { Camera, Car, Hotel, Receipt, Utensils } from 'lucide-react-native';
import type { ExpenseCategory } from '../../types';

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  transit: 'Ulaşım',
  stay: 'Konaklama',
  food: 'Yeme & İçme',
  activity: 'Aktivite',
  other: 'Diğer',
};

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  transit: '#2563EB',
  stay: '#6366F1',
  food: '#F97316',
  activity: '#10B981',
  other: '#64748B',
};

interface CategoryIconProps {
  category: ExpenseCategory;
  size?: number;
  color?: string;
}

export function CategoryIcon({ category, size = 20, color }: CategoryIconProps) {
  const iconColor = color ?? CATEGORY_COLORS[category];

  switch (category) {
    case 'transit':
      return <Car size={size} color={iconColor} />;
    case 'stay':
      return <Hotel size={size} color={iconColor} />;
    case 'food':
      return <Utensils size={size} color={iconColor} />;
    case 'activity':
      return <Camera size={size} color={iconColor} />;
    case 'other':
      return <Receipt size={size} color={iconColor} />;
  }
}
