import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { useTheme } from '../../context/ThemeContext';
import type { Stop } from '../../types';

interface StopMarkerProps {
  stop: Stop;
  index: number;
}

/** Numaralı turuncu daire. Android'de özel görünümün boş çıkmaması için ilk 500 ms izlenir. */
export function StopMarker({ stop, index }: StopMarkerProps) {
  const { theme } = useTheme();
  const { colors } = theme;
  const [tracking, setTracking] = useState(true);

  useEffect(() => {
    const id = setTimeout(() => setTracking(false), 500);
    return () => clearTimeout(id);
  }, []);

  return (
    <Marker
      coordinate={{ latitude: stop.location.lat, longitude: stop.location.lng }}
      title={stop.name}
      description={stop.address || undefined}
      tracksViewChanges={tracking}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: colors.secondary,
          borderWidth: 3,
          borderColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{index + 1}</Text>
      </View>
    </Marker>
  );
}
