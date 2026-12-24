import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { mixColors } from '../theme';

type FaceProps = { color: string; phase: number };

function MainframeFace({ color, phase }: FaceProps) {
  const inner = [27, 32, 38][phase];
  return (
    <>
      <Path d={`M16 ${26 - phase * 2}L42 ${inner}M84 ${26 - phase * 2}L58 ${inner}`} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <Path d="M12 50Q50 18 88 50Q50 80 12 50Z" fill={mixColors('#080506', color, 0.12)} stroke={color} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={50} cy={49} r={20} fill={color} opacity={0.22} />
      {Array.from({ length: 7 }, (_, i) => {
        const height = 5 + ((i * 5) % 7) + phase * 3;
        return <Rect key={i} x={29.5 + i * 6.2} y={79} width={4} height={Math.min(14, height)} rx={1} fill={color} opacity={0.85} />;
      })}
    </>
  );
}

function QuantumFace({ color, phase }: FaceProps) {
  const spread = [9, 16, 23][phase];
  const light = mixColors(color, '#FFFFFF', 0.65);
  return (
    <>
      {[0, 60, 120].map((a) => (
        <G key={a} rotation={a + phase * 12} origin="50, 50">
          <Ellipse cx={50} cy={50} rx={44} ry={15} stroke={color} strokeWidth={1.8} strokeOpacity={0.6} fill="none" />
        </G>
      ))}
      {[0, 120, 240].map((a) => {
        const t = ((a - 90 + phase * 20) * Math.PI) / 180;
        const x = 50 + spread * Math.cos(t);
        const y = 50 + spread * Math.sin(t);
        return (
          <G key={a}>
            <Circle cx={x} cy={y} r={17} fill={color} opacity={0.22} />
            <Circle cx={x} cy={y} r={12.5} fill={mixColors('#04161C', color, 0.55)} stroke={light} strokeWidth={1.8} />
            <Path d={`M${x - 6.5} ${y - 2}L${x + 6.5} ${y - 2}L${x} ${y + 4 + phase}Z`} fill={light} />
          </G>
        );
      })}
    </>
  );
}

function OverlordFace({ color, phase }: FaceProps) {
  const light = mixColors(color, '#FFFFFF', 0.6);
  const slant = [2, 6, 10][phase];
  const mouth = [
    'M38 74L62 74',
    'M34 70L42 76L50 72L58 76L66 70',
    'M31 67L69 67L63 81L57 73L50 82L43 73L37 81Z',
  ][phase];
  return (
    <>
      <Path
        d="M50 24L62 6L66 25L86 14L80 48L72 74L50 95L28 74L20 48L14 14L34 25L38 6Z"
        fill={mixColors('#0B060E', color, 0.2)} stroke={color} strokeWidth={3} strokeLinejoin="round"
      />
      <Path d="M50 32L55 40L50 48L45 40Z" fill={light} />
      <Path d={`M26 ${48 - slant}L45 54L42 61L29 57Z`} fill={light} />
      <Path d={`M74 ${48 - slant}L55 54L58 61L71 57Z`} fill={light} />
      <Path d="M50 54L50 64" stroke={color} strokeWidth={2} />
      <Path d={mouth} stroke={light} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" fill={phase === 2 ? '#0B060E' : 'none'} />
    </>
  );
}

// Turns with the pointer, so the boss seems to watch it.
function Watcher({ bossId, color }: { bossId: string; color: string }) {
  if (bossId === 'boss_mainframe') {
    return (
      <>
        <Circle cx={50} cy={46} r={13} fill={color} />
        <Rect x={47} y={36} width={6} height={20} rx={3} fill="#120305" />
        <Circle cx={55} cy={40} r={2.5} fill="#FFFFFF" />
      </>
    );
  }
  if (bossId === 'boss_quantum') {
    return <Circle cx={50} cy={7} r={4} fill={mixColors(color, '#FFFFFF', 0.7)} />;
  }
  return null;
}

const FACES: Record<string, (props: FaceProps) => React.JSX.Element> = {
  boss_mainframe: MainframeFace,
  boss_quantum: QuantumFace,
  boss_ai_overlord: OverlordFace,
};

export const BossFace = React.memo(function BossFace({ bossId, color, size, phase = 0, watchStyle }: {
  bossId: string; color: string; size: number; phase?: number; watchStyle?: any;
}) {
  const Face = FACES[bossId] ?? MainframeFace;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100"><Face color={color} phase={phase} /></Svg>
      <Animated.View style={[StyleSheet.absoluteFill, watchStyle]}>
        <Svg width={size} height={size} viewBox="0 0 100 100"><Watcher bossId={bossId} color={color} /></Svg>
      </Animated.View>
    </View>
  );
});
