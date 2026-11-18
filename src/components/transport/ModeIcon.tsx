import React from 'react';
import { Bus, Car, Plane, Ship, TrainFront } from 'lucide-react-native';
import type { TransportMode } from '../../types';

export const MODE_LABELS: Record<TransportMode, string> = {
  car: 'Araç',
  bus: 'Otobüs',
  train: 'Tren',
  flight: 'Uçak',
  ferry: 'Vapur / feribot',
};

interface ModeIconProps {
  mode: TransportMode;
  color: string;
  size?: number;
}

export function ModeIcon({ mode, color, size = 20 }: ModeIconProps) {
  switch (mode) {
    case 'car':
      return <Car size={size} color={color} />;
    case 'bus':
      return <Bus size={size} color={color} />;
    case 'train':
      return <TrainFront size={size} color={color} />;
    case 'flight':
      return <Plane size={size} color={color} />;
    case 'ferry':
      return <Ship size={size} color={color} />;
  }
}
