import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { mixColors, VaultTheme } from '../theme';

const RIM_WIDTH = 20;
const BOLT_COUNT = 8;
const SPOKES = [0, 60, 120, 180, 240, 300];

export const polar = (center: number, r: number, degrees: number) => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [center + r * Math.cos(a), center + r * Math.sin(a)];
};

export const arcPath = (center: number, r: number, from: number, to: number) => {
  const [x1, y1] = polar(center, r, from);
  const [x2, y2] = polar(center, r, to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

// Turned metal: many short arcs, each with its own brightness.
export function MetalRing({ center, r, width, theme }: { center: number; r: number; width: number; theme: VaultTheme }) {
  return (
    <>
      {Array.from({ length: 90 }, (_, i) => {
        const t = (i * 4 * Math.PI) / 180;
        const light = 0.5 + 0.32 * Math.cos(2 * (t + 0.55)) + 0.18 * Math.cos(t + 0.5) + 0.04 * Math.sin(17 * t);
        return (
          <Path
            key={i}
            d={arcPath(center, r, i * 4, i * 4 + 4.5)}
            stroke={mixColors(theme.low, theme.high, Math.min(1, Math.max(0, light)))}
            strokeWidth={width}
            fill="none"
          />
        );
      })}
    </>
  );
}

function Bolt({ index, locked, canvas, outer, theme }: { index: number; locked: boolean; canvas: number; outer: number; theme: VaultTheme }) {
  const slide = useSharedValue(locked ? 1 : 0);
  useEffect(() => {
    slide.value = withTiming(locked ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) });
  }, [locked]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: slide.value * 11 }] }));

  return (
    <View style={[styles.layer, { width: canvas, height: canvas, transform: [{ rotate: `${index * 45 + 22.5}deg` }] }]}>
      <Animated.View style={[{ position: 'absolute', left: canvas / 2 - 9, top: canvas / 2 - outer - 16 }, style]}>
        <Svg width={18} height={26}>
          <Defs>
            <LinearGradient id={`bolt${index}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={theme.low} />
              <Stop offset="0.4" stopColor={theme.high} />
              <Stop offset="1" stopColor={mixColors(theme.low, theme.high, 0.15)} />
            </LinearGradient>
          </Defs>
          <Rect width={18} height={26} rx={4} fill={`url(#bolt${index})`} />
          {locked && <Rect y={0} width={18} height={4} rx={2} fill={theme.glow} />}
        </Svg>
      </Animated.View>
    </View>
  );
}

export function VaultBolts({ canvas, outer, theme, boltsLocked }: { canvas: number; outer: number; theme: VaultTheme; boltsLocked: number }) {
  return (
    <>
      {Array.from({ length: BOLT_COUNT }, (_, i) => (
        <Bolt key={i} index={i} locked={i < boltsLocked} canvas={canvas} outer={outer} theme={theme} />
      ))}
    </>
  );
}

// Everything behind the target. Drawn again only when the theme or the bolts change.
export const VaultBase = React.memo(function VaultBase({ canvas, circleSize, trackRadius, trackWidth, theme, boltsLocked }: {
  canvas: number; circleSize: number; trackRadius: number; trackWidth: number; theme: VaultTheme; boltsLocked: number;
}) {
  const outer = circleSize / 2 + RIM_WIDTH;
  return (
    <>
      <Glow canvas={canvas} color={theme.glow} />
      <VaultBolts canvas={canvas} outer={outer} theme={theme} boltsLocked={boltsLocked} />
      <Dial canvas={canvas} circleSize={circleSize} trackRadius={trackRadius} trackWidth={trackWidth} theme={theme} />
    </>
  );
});

const Glow = React.memo(function Glow({ canvas, color }: { canvas: number; color: string }) {
  return (
    <Svg width={canvas} height={canvas} style={styles.layer}>
      <Defs>
        <RadialGradient id="vaultGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0.55" stopColor={color} stopOpacity={0.42} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={canvas / 2} cy={canvas / 2} r={canvas / 2} fill="url(#vaultGlow)" />
    </Svg>
  );
});

export const Dial = React.memo(function Dial({ canvas, circleSize, trackRadius, trackWidth, theme }: {
  canvas: number; circleSize: number; trackRadius: number; trackWidth: number; theme: VaultTheme;
}) {
  const c = canvas / 2;
  return (
    <Svg width={canvas} height={canvas} style={styles.layer}>
      <Defs>
        <RadialGradient id="vaultFace" cx="50%" cy="42%" r="60%">
          <Stop offset="0" stopColor={theme.faceTop} />
          <Stop offset="1" stopColor={theme.faceBottom} />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={circleSize / 2 + RIM_WIDTH} fill="#07080A" />
      <MetalRing center={c} r={circleSize / 2 + RIM_WIDTH / 2 + 1} width={RIM_WIDTH - 3} theme={theme} />
      <Circle cx={c} cy={c} r={trackRadius} stroke={theme.track} strokeWidth={trackWidth} fill="none" />
      {Array.from({ length: 72 }, (_, i) => {
        const major = i % 6 === 0;
        const [x1, y1] = polar(c, trackRadius - 6, i * 5);
        const [x2, y2] = polar(c, trackRadius + 6, i * 5);
        return <Path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={theme.high} strokeOpacity={major ? 0.4 : 0.14} strokeWidth={major ? 2 : 1} />;
      })}
      <Circle cx={c} cy={c} r={trackRadius - trackWidth / 2 - 2} fill="url(#vaultFace)" stroke={mixColors(theme.low, theme.high, 0.35)} strokeWidth={2} />
    </Svg>
  );
});

export const VaultWheel = React.memo(function VaultWheel({ size, theme }: { size: number; theme: VaultTheme }) {
  const c = size / 2;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <LinearGradient id="spoke" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={theme.low} />
          <Stop offset="0.4" stopColor={theme.high} />
          <Stop offset="1" stopColor={mixColors(theme.low, theme.high, 0.15)} />
        </LinearGradient>
      </Defs>
      {SPOKES.map((a) => (
        <G key={a} rotation={a} origin={`${c}, ${c}`}>
          <Rect x={c - 7} y={3} width={16} height={c * 0.6} rx={8} fill="#000" opacity={0.45} />
          <Rect x={c - 7.5} y={0} width={15} height={c * 0.6} rx={7.5} fill="url(#spoke)" />
        </G>
      ))}
    </Svg>
  );
});

export const VaultHub = React.memo(function VaultHub({ size, theme, capped }: { size: number; theme: VaultTheme; capped: boolean }) {
  const c = size / 2;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="hubCap" cx="38%" cy="30%" r="85%">
          <Stop offset="0" stopColor={mixColors(theme.high, '#FFFFFF', 0.4)} />
          <Stop offset="0.55" stopColor={mixColors(theme.low, theme.high, 0.45)} />
          <Stop offset="1" stopColor={theme.low} />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={c} fill="#000" opacity={0.5} />
      <MetalRing center={c} r={c - 6} width={8} theme={theme} />
      <Circle cx={c} cy={c} r={c - 10} fill={capped ? 'url(#hubCap)' : theme.track} />
    </Svg>
  );
});

const styles = StyleSheet.create({ layer: { position: 'absolute' } });
