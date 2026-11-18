import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { TripStackParamList } from '../../types/navigation';
import { PlaceholderScreen } from '../../components/common/PlaceholderScreen';

type Props = NativeStackScreenProps<TripStackParamList, 'Weather'>;

export function WeatherScreen({ route }: Props) {
  return (
    <PlaceholderScreen
      title="Hava Durumu"
      description={`tripId: ${route.params.tripId}. Open-Meteo entegrasyonu Aşama 6'da eklenecek.`}
    />
  );
}
