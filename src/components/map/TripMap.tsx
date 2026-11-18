import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';
import { INITIAL_MAP_REGION } from '../../constants/region';
import { useTheme } from '../../context/ThemeContext';
import type { LatLng, Stop } from '../../types';
import type { Coordinate } from '../../utils/geo';
import { geometryForLeg } from '../../utils/routeGeometry';
import type { PlaybackLeg } from '../../utils/routeGeometry';
import { RouteAnimationOverlay } from './RouteAnimationOverlay';
import { StopMarker } from './StopMarker';

export interface TripMapHandle {
  fitToStops: () => void;
  focusStop: (stop: Stop) => void;
}

interface TripMapProps {
  stops: Stop[];
  /** Alttaki sheet'in kapladığı yükseklik; duraklar bunun üstündeki alana sığdırılır. */
  bottomInset: number;
  onLongPress: (coordinate: LatLng) => void;
  /** Oynatılacak bacak. null ise animasyon yok. */
  playback: PlaybackLeg | null;
  onPlaybackFinished: () => void;
  /** Kullanıcı haritayı sürüklediğinde animasyon iptal edilir. */
  onPlaybackCancel: () => void;
}

interface Segment {
  key: string;
  coordinates: Coordinate[];
  dashed: boolean;
  color: string;
}

/** Kameranın bacağa yaklaşması için animasyon başlamadan önce beklenen süre. */
const PLAYBACK_START_DELAY_MS = 1200;

/**
 * Ardışık duraklar arasındaki çizgiler:
 * - Araç/otobüs: gerçek karayolu rotası (düz çizgi)
 * - Tren/uçak/vapur: kesikli yay (gerçek hat değil)
 * - Ulaşım henüz hesaplanmadıysa: kesikli düz çizgi
 */
function buildSegments(stops: Stop[], primary: string, secondary: string): Segment[] {
  const segments: Segment[] = [];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const from = stops[i];
    const to = stops[i + 1];
    const transit = from.transitToNext?.toStopId === to.id ? from.transitToNext : null;
    const key = `${from.id}-${to.id}-${transit?.mode ?? 'none'}`;

    if (!transit) {
      segments.push({
        key,
        dashed: true,
        color: primary,
        coordinates: [
          { latitude: from.location.lat, longitude: from.location.lng },
          { latitude: to.location.lat, longitude: to.location.lng },
        ],
      });
      continue;
    }

    const onRoad = (transit.mode === 'car' || transit.mode === 'bus') && Boolean(transit.encodedPolyline);
    segments.push({
      key,
      coordinates: geometryForLeg(from, to, transit),
      dashed: !onRoad,
      color: onRoad ? primary : secondary,
    });
  }
  return segments;
}

export const TripMap = forwardRef<TripMapHandle, TripMapProps>(function TripMap(
  { stops, bottomInset, onLongPress, playback, onPlaybackFinished, onPlaybackCancel },
  ref,
) {
  const { theme } = useTheme();
  const mapRef = useRef<MapView>(null);
  const stopsRef = useRef<Stop[]>(stops);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    stopsRef.current = stops;
  }, [stops]);

  const segments = useMemo(
    () => buildSegments(stops, theme.colors.primary, theme.colors.secondary),
    [stops, theme.colors.primary, theme.colors.secondary],
  );

  const fit = useCallback(() => {
    const map = mapRef.current;
    const list = stopsRef.current;
    const first = list[0];
    if (!map || !ready || !first) return;

    if (list.length === 1) {
      map.animateToRegion(
        {
          latitude: first.location.lat,
          longitude: first.location.lng,
          latitudeDelta: 4,
          longitudeDelta: 4,
        },
        500,
      );
      return;
    }

    map.fitToCoordinates(
      list.map((s) => ({ latitude: s.location.lat, longitude: s.location.lng })),
      {
        edgePadding: { top: 80, right: 60, bottom: bottomInset, left: 60 },
        animated: true,
      },
    );
  }, [ready, bottomInset]);

  // Durak eklenince/silinince yeniden sığdır (yalnızca sıra veya rota değişince harita oynamaz).
  useEffect(() => {
    fit();
  }, [fit, stops.length]);

  // Bir bacak oynatılacaksa kamera önce o bacağa yaklaşır.
  useEffect(() => {
    const map = mapRef.current;
    if (!playback || !map || !ready) return;
    map.fitToCoordinates(playback.geometry, {
      edgePadding: { top: 140, right: 80, bottom: bottomInset, left: 80 },
      animated: true,
    });
  }, [playback, ready, bottomInset]);

  useImperativeHandle(
    ref,
    () => ({
      fitToStops: fit,
      focusStop: (stop) =>
        mapRef.current?.animateToRegion(
          {
            latitude: stop.location.lat,
            longitude: stop.location.lng,
            latitudeDelta: 1.5,
            longitudeDelta: 1.5,
          },
          400,
        ),
    }),
    [fit],
  );

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={INITIAL_MAP_REGION}
        userInterfaceStyle={theme.mode}
        toolbarEnabled={false}
        onMapReady={() => setReady(true)}
        onPanDrag={() => {
          if (playback) onPlaybackCancel();
        }}
        onLongPress={(e) =>
          onLongPress({
            lat: e.nativeEvent.coordinate.latitude,
            lng: e.nativeEvent.coordinate.longitude,
          })
        }
      >
        {segments.map((segment) => (
          <Polyline
            key={segment.key}
            coordinates={segment.coordinates}
            strokeColor={segment.color}
            strokeWidth={segment.dashed ? 3 : 4}
            lineDashPattern={segment.dashed ? [10, 8] : undefined}
          />
        ))}
        {stops.map((stop, index) => (
          // key'e index eklendi: sıra değişince numara etiketi yeniden çizilsin.
          <StopMarker key={`${stop.id}-${index}`} stop={stop} index={index} />
        ))}
      </MapView>

      <RouteAnimationOverlay
        mapRef={mapRef}
        leg={playback}
        startDelayMs={PLAYBACK_START_DELAY_MS}
        onFinished={onPlaybackFinished}
      />
    </View>
  );
});
