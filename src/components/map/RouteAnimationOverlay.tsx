import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import type MapView from 'react-native-maps';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import type { TransportMode } from '../../types';
import { resampleByDistance } from '../../utils/geo';
import type { PlaybackLeg } from '../../utils/routeGeometry';
import { VehicleSprite } from './VehicleSprite';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SAMPLE_COUNT = 56;
const INPUT_RANGE = Array.from({ length: SAMPLE_COUNT }, (_, i) => i / (SAMPLE_COUNT - 1));

const FADE_IN_MS = 240;
const FADE_OUT_MS = 480;
const HOLD_MS = 160;

const DURATION_MS: Record<TransportMode, number> = {
  flight: 3600,
  car: 3200,
  bus: 3600,
  train: 3000,
  ferry: 3800,
};

const SPRITE_SIZE: Record<TransportMode, number> = {
  flight: 58,
  car: 40,
  bus: 54,
  train: 62,
  ferry: 54,
};

/** Yol ortasında hafif büyüme (yükselme hissi). */
const LIFT: Record<TransportMode, number> = {
  flight: 0.22,
  car: 0,
  bus: 0,
  train: 0,
  ferry: 0,
};

interface ScreenPoint {
  x: number;
  y: number;
}

interface ScreenGeometry {
  xs: number[];
  ys: number[];
  angles: number[];
  length: number;
  d: string;
}

/** Paylaşılan değere atama (bileşen dışında tutulur). */
function assign<T>(target: SharedValue<T>, value: T): void {
  target.value = value;
}

/** Ekran noktalarından iz yolu, uzunluk ve yumuşatılmış yön açıları üretir. */
function buildScreenGeometry(points: ScreenPoint[]): ScreenGeometry | null {
  if (points.length < 2 || points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
    return null;
  }

  let length = 0;
  let d = '';
  points.forEach((p, i) => {
    d += `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
    if (i > 0) length += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
  });

  // Yön: 0° = yukarı. Komşu noktalar arasından hesaplanır.
  let lastAngle = 0;
  const raw = points.map((_, i) => {
    const a = points[Math.max(0, i - 2)];
    const b = points[Math.min(points.length - 1, i + 2)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx !== 0 || dy !== 0) lastAngle = (Math.atan2(dx, -dy) * 180) / Math.PI;
    return lastAngle;
  });

  // 360° sıçramalarını gider, sonra hareketli ortalamayla yumuşat.
  const unwrapped: number[] = [raw[0]];
  for (let i = 1; i < raw.length; i += 1) {
    let diff = raw[i] - raw[i - 1];
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    unwrapped.push(unwrapped[i - 1] + diff);
  }

  const angles = unwrapped.map((_, i) => {
    const from = Math.max(0, i - 2);
    const to = Math.min(unwrapped.length - 1, i + 2);
    let sum = 0;
    for (let j = from; j <= to; j += 1) sum += unwrapped[j];
    return sum / (to - from + 1);
  });

  return { xs: points.map((p) => p.x), ys: points.map((p) => p.y), angles, length, d };
}

interface RouteAnimationOverlayProps {
  mapRef: { readonly current: MapView | null };
  /** null ise hiçbir şey çizilmez. Her yeni nesne yeni bir oynatma başlatır. */
  leg: PlaybackLeg | null;
  /** Kameranın bacağa yaklaşmasını beklemek için gecikme. */
  startDelayMs: number;
  onFinished: () => void;
}

export function RouteAnimationOverlay({
  mapRef,
  leg,
  startDelayMs,
  onFinished,
}: RouteAnimationOverlayProps) {
  const { theme } = useTheme();
  const reduceMotion = useReducedMotion();

  const progress = useSharedValue(0);
  const fade = useSharedValue(0);
  const xs = useSharedValue<number[]>([]);
  const ys = useSharedValue<number[]>([]);
  const angles = useSharedValue<number[]>([]);
  const trailLength = useSharedValue(1);
  const lift = useSharedValue(0);
  const [trail, setTrail] = useState<{ d: string; length: number } | null>(null);

  const onFinishedRef = useRef(onFinished);
  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    if (!leg) return undefined;
    if (reduceMotion) {
      onFinishedRef.current();
      return undefined;
    }

    let cancelled = false;
    let finishTimer: ReturnType<typeof setTimeout> | undefined;
    const duration = DURATION_MS[leg.mode];

    const startTimer = setTimeout(() => {
      const map = mapRef.current;
      if (!map) {
        onFinishedRef.current();
        return;
      }

      const samples = resampleByDistance(leg.geometry, SAMPLE_COUNT);
      Promise.all(samples.map((coordinate) => map.pointForCoordinate(coordinate)))
        .then((points) => {
          if (cancelled) return;
          const geometry = buildScreenGeometry(points);
          if (!geometry || points.length !== SAMPLE_COUNT) {
            onFinishedRef.current();
            return;
          }

          assign(xs, geometry.xs);
          assign(ys, geometry.ys);
          assign(angles, geometry.angles);
          assign(trailLength, geometry.length);
          assign(lift, LIFT[leg.mode]);
          assign(progress, 0);

          setTrail({ d: geometry.d, length: geometry.length });

          assign(
            fade,
            withSequence(
              withTiming(1, { duration: FADE_IN_MS }),
              withDelay(duration + HOLD_MS, withTiming(0, { duration: FADE_OUT_MS })),
            ),
          );

          assign(
            progress,
            withDelay(FADE_IN_MS, withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) })),
          );

          finishTimer = setTimeout(
            () => onFinishedRef.current(),
            FADE_IN_MS + duration + HOLD_MS + FADE_OUT_MS + 80,
          );
        })
        .catch(() => {
          if (!cancelled) onFinishedRef.current();
        });
    }, startDelayMs);

    return () => {
      cancelled = true;
      clearTimeout(startTimer);
      if (finishTimer) clearTimeout(finishTimer);
      cancelAnimation(progress);
      cancelAnimation(fade);
      assign(fade, 0);
      assign(progress, 0);
      setTrail(null);
    };
  }, [leg, mapRef, startDelayMs, reduceMotion, progress, fade, xs, ys, angles, trailLength, lift]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  const vehicleStyle = useAnimatedStyle(() => {
    const px = xs.value;
    const py = ys.value;
    const pa = angles.value;
    if (px.length < 2) return { opacity: 0 };
    const p = progress.value;

    return {
      opacity: 1,
      transform: [
        { translateX: interpolate(p, INPUT_RANGE, px, Extrapolation.CLAMP) },
        { translateY: interpolate(p, INPUT_RANGE, py, Extrapolation.CLAMP) },
        { rotate: `${interpolate(p, INPUT_RANGE, pa, Extrapolation.CLAMP)}deg` },
        { scale: 1 + lift.value * Math.sin(Math.PI * p) },
      ],
    };
  });

  // İz, araç ilerledikçe çizilir (çizgi uzunluğuna bağlı kaydırma).
  const trailProps = useAnimatedProps(() => ({
    strokeDashoffset: trailLength.value * (1 - progress.value),
  }));

  if (!leg) return null;

  const size = SPRITE_SIZE[leg.mode];
  const trailColor =
    leg.mode === 'flight' || leg.mode === 'ferry' ? theme.colors.secondary : theme.colors.primary;

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fadeStyle]}>
      <Svg style={StyleSheet.absoluteFill}>
        {trail ? (
          <>
            <AnimatedPath
              d={trail.d}
              stroke={trailColor}
              strokeWidth={11}
              strokeOpacity={0.18}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${trail.length} ${trail.length}`}
              animatedProps={trailProps}
            />
            <AnimatedPath
              d={trail.d}
              stroke={trailColor}
              strokeWidth={3}
              strokeOpacity={0.95}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${trail.length} ${trail.length}`}
              animatedProps={trailProps}
            />
          </>
        ) : null}
      </Svg>

      <Animated.View
        style={[
          { position: 'absolute', width: size, height: size, left: -size / 2, top: -size / 2 },
          vehicleStyle,
        ]}
      >
        <VehicleSprite mode={leg.mode} size={size} />
      </Animated.View>
    </Animated.View>
  );
}
