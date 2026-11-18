import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { TripStackParamList } from '../../types/navigation';
import { PlaceholderScreen } from '../../components/common/PlaceholderScreen';

type Props = NativeStackScreenProps<TripStackParamList, 'Members'>;

export function MembersScreen({ route }: Props) {
  return (
    <PlaceholderScreen
      title="Katılımcılar"
      description={`tripId: ${route.params.tripId}. Üye listesi ve davet Aşama 7'de eklenecek.`}
    />
  );
}
