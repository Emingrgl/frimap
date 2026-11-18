import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import type { TransportMode } from '../../types';

interface VehicleSpriteProps {
  mode: TransportMode;
  size: number;
}

const STROKE = '#94A3B8';
const DARK = '#1E293B';

/** Gradyanlar: gövde (soldan sağa gölgeli), cam (yukarıdan aşağı) ve yumuşak zemin gölgesi. */
function Gradients({ id }: { id: string }) {
  return (
    <Defs>
      <LinearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#F8FAFC" />
        <Stop offset="0.5" stopColor="#FFFFFF" />
        <Stop offset="1" stopColor="#CBD5E1" />
      </LinearGradient>
      <LinearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#475569" />
        <Stop offset="1" stopColor="#0F172A" />
      </LinearGradient>
      <RadialGradient id={`${id}-shadow`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#0F172A" stopOpacity="0.32" />
        <Stop offset="1" stopColor="#0F172A" stopOpacity="0" />
      </RadialGradient>
    </Defs>
  );
}

/**
 * Üstten görünüm vektör modeller. Hepsi burnu yukarı (kuzey) bakacak biçimde çizilmiştir;
 * yön, üst bileşende döndürülerek verilir.
 */
export function VehicleSprite({ mode, size }: VehicleSpriteProps) {
  const { theme } = useTheme();
  const accent = mode === 'flight' || mode === 'ferry' ? theme.colors.secondary : theme.colors.primary;
  const body = `url(#${mode}-body)`;
  const glass = `url(#${mode}-glass)`;
  const shadow = `url(#${mode}-shadow)`;

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Gradients id={mode} />

      {mode === 'flight' ? (
        <>
          <Ellipse cx={34} cy={36} rx={22} ry={24} fill={shadow} />
          <Path
            d="M30 24 L5 41 L5 46 L30 39 Z"
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <Path
            d="M34 24 L59 41 L59 46 L34 39 Z"
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <Path
            d="M30 49 L19 57 L19 60 L30 55 Z"
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <Path
            d="M34 49 L45 57 L45 60 L34 55 Z"
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
            strokeLinejoin="round"
          />
          <Path
            d="M32 3 C35.5 3 37 9 37 16 L37 47 C37 53 35 58 32 61 C29 58 27 53 27 47 L27 16 C27 9 28.5 3 32 3 Z"
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
          />
          <Path d="M32 8 C34 8 35 11 35 14 L29 14 C29 11 30 8 32 8 Z" fill={glass} />
          <Rect x={31} y={20} width={2} height={30} rx={1} fill={accent} />
        </>
      ) : null}

      {mode === 'car' ? (
        <>
          <Ellipse cx={34} cy={36} rx={17} ry={27} fill={shadow} />
          <Rect x={17} y={16} width={4} height={10} rx={2} fill={DARK} />
          <Rect x={43} y={16} width={4} height={10} rx={2} fill={DARK} />
          <Rect x={17} y={39} width={4} height={10} rx={2} fill={DARK} />
          <Rect x={43} y={39} width={4} height={10} rx={2} fill={DARK} />
          <Rect
            x={20}
            y={7}
            width={24}
            height={50}
            rx={10}
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
          />
          <Path d="M24 22 L40 22 L38.5 30 L25.5 30 Z" fill={glass} />
          <Rect x={25} y={30} width={14} height={11} rx={3} fill={accent} opacity={0.9} />
          <Path d="M25.5 41 L38.5 41 L40 48 L24 48 Z" fill={glass} />
          <Circle cx={25} cy={11} r={1.8} fill="#FDE68A" />
          <Circle cx={39} cy={11} r={1.8} fill="#FDE68A" />
          <Circle cx={25} cy={53} r={1.6} fill="#F87171" />
          <Circle cx={39} cy={53} r={1.6} fill="#F87171" />
        </>
      ) : null}

      {mode === 'bus' ? (
        <>
          <Ellipse cx={34} cy={34} rx={14} ry={30} fill={shadow} />
          <Rect
            x={22}
            y={3}
            width={20}
            height={58}
            rx={6}
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
          />
          <Path d="M24.5 6 L39.5 6 L38.5 11 L25.5 11 Z" fill={glass} />
          <Rect x={25} y={14} width={14} height={9} rx={2} fill={accent} opacity={0.9} />
          <Rect x={25} y={26} width={14} height={9} rx={2} fill={accent} opacity={0.9} />
          <Rect x={25} y={38} width={14} height={9} rx={2} fill={accent} opacity={0.9} />
          <Rect x={25} y={50} width={14} height={7} rx={2} fill={accent} opacity={0.9} />
        </>
      ) : null}

      {mode === 'train' ? (
        <>
          <Ellipse cx={34} cy={34} rx={12} ry={31} fill={shadow} />
          <Rect
            x={24}
            y={2}
            width={16}
            height={60}
            rx={8}
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
          />
          <Path d="M27 9 C28.5 5.5 35.5 5.5 37 9 L36 15 L28 15 Z" fill={glass} />
          <Rect x={30.5} y={19} width={3} height={39} rx={1.5} fill={accent} />
          <Rect x={24.5} y={28} width={15} height={0.8} fill={STROKE} />
          <Rect x={24.5} y={44} width={15} height={0.8} fill={STROKE} />
        </>
      ) : null}

      {mode === 'ferry' ? (
        <>
          <Ellipse cx={34} cy={36} rx={16} ry={27} fill={shadow} />
          <Path
            d="M32 3 C41 14 44 27 43 48 C43 56 39 60 32 61 C25 60 21 56 21 48 C20 27 23 14 32 3 Z"
            fill={body}
            stroke={STROKE}
            strokeWidth={0.8}
          />
          <Path d="M32 12 C37.5 20 39 30 38 45 L26 45 C25 30 26.5 20 32 12 Z" fill="#E2E8F0" />
          <Rect x={27} y={30} width={10} height={13} rx={3} fill={accent} />
          <Circle cx={32} cy={36} r={2.6} fill="#FFFFFF" />
        </>
      ) : null}
    </Svg>
  );
}
