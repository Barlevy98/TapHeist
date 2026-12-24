import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { getVaultTheme, VaultTheme } from '../theme';
import { Dial, MetalRing, polar, VaultBolts, VaultHub, VaultWheel } from './VaultBody';

export const VAULT_OPEN_MS = 1700;
const AJAR_DEGREES = 40;
const OPEN_DEGREES = 72;
const COINS = 26;

const GOLD: VaultTheme = { low: '#4A3A1C', high: '#FFF1C4', faceTop: '#3A2305', faceBottom: '#1C1002', track: '#120A02', glow: '#FFC83D' };

export type LootTier = 'coins' | 'bars' | 'diamonds';

export function getLootTier(cash: number, diamondsOnly = false): LootTier {
  if (diamondsOnly || cash >= 10000) return 'diamonds';
  return cash >= 1000 ? 'bars' : 'coins';
}

// Counts up to the real amount. The last value is always exact.
export function useCountUp(amount: number, isSkipped: boolean): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (isSkipped) { setShown(amount); return; }
    const startedAt = Date.now();
    const timer = setInterval(() => {
      const part = Math.min(1, Math.max(0, (Date.now() - startedAt - 350) / 1100));
      setShown(part === 1 ? amount : Math.floor(amount * (1 - (1 - part) ** 3)));
      if (part === 1) clearInterval(timer);
    }, 33);
    return () => clearInterval(timer);
  }, [amount, isSkipped]);
  return shown;
}

// The vault with its door ajar (choosing) or wide open (cashed out).
export default function VaultOpen({ size, trackRadius, trackWidth, worldId, isOpen, isSkipped, loot }: {
  size: number; trackRadius: number; trackWidth: number; worldId: string; isOpen: boolean; isSkipped: boolean; loot: LootTier;
}) {
  const theme = React.useMemo(() => getVaultTheme(worldId), [worldId]);
  const canvas = size * 1.62;
  const outer = size / 2 + 20;
  const layer = { position: 'absolute' as const, width: canvas, height: canvas, left: (size - canvas) / 2, top: (size - canvas) / 2 };

  const angle = useSharedValue(0);
  const light = useSharedValue(0);
  const burst = useSharedValue(0);
  const raysTurn = useSharedValue(0);

  useEffect(() => {
    if (!isOpen) {
      angle.value = withTiming(AJAR_DEGREES, { duration: 450, easing: Easing.out(Easing.back(1.4)) });
      light.value = withTiming(0.65, { duration: 450 });
      return;
    }
    if (isSkipped) {
      [angle, light, burst].forEach(cancelAnimation);
      angle.value = OPEN_DEGREES;
      light.value = 1;
      burst.value = 1;
      return;
    }
    angle.value = withTiming(OPEN_DEGREES, { duration: 800, easing: Easing.out(Easing.back(1.2)) });
    light.value = withTiming(1, { duration: 700 });
    burst.value = withDelay(250, withTiming(1, { duration: VAULT_OPEN_MS - 250, easing: Easing.linear }));
  }, [isOpen, isSkipped]);

  useEffect(() => {
    raysTurn.value = withRepeat(withTiming(360, { duration: 60000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(raysTurn);
  }, []);

  const doorStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(angle.value, [AJAR_DEGREES, OPEN_DEGREES], [0, -40], 'clamp') },
      { perspective: 1400 },
      { translateX: -outer },
      { rotateY: `${-angle.value}deg` },
      { translateX: outer },
    ],
  }));
  const wheelStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value * -4}deg` }] }));
  const raysStyle = useAnimatedStyle(() => ({ opacity: light.value, transform: [{ rotate: `${raysTurn.value}deg` }] }));
  const lightStyle = useAnimatedStyle(() => ({ opacity: light.value }));
  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(angle.value, [AJAR_DEGREES, OPEN_DEGREES], [0, 26], 'clamp') }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, slideStyle]} pointerEvents="none">
      <Animated.View style={[layer, raysStyle]}><Rays canvas={canvas} /></Animated.View>
      <Animated.View style={[layer, lightStyle]}><GoldGlow canvas={canvas} /></Animated.View>
      <View style={layer}><Interior canvas={canvas} outer={outer} loot={loot} /></View>

      <Animated.View style={[layer, doorStyle]}>
        <VaultBolts canvas={canvas} outer={outer} theme={theme} boltsLocked={0} />
        <Dial canvas={canvas} circleSize={size} trackRadius={trackRadius} trackWidth={trackWidth} theme={theme} />
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Animated.View style={[styles.layer, wheelStyle]}><VaultWheel size={(trackRadius - trackWidth / 2) * 1.52} theme={theme} /></Animated.View>
          <VaultHub size={size * 0.35} theme={theme} capped />
        </View>
      </Animated.View>

      {isOpen && (
        <View style={[layer, styles.center]}>
          {Array.from({ length: COINS }, (_, i) => <FlyingCoin key={i} index={i} burst={burst} isDiamond={loot === 'diamonds' && i % 3 === 0} />)}
        </View>
      )}
    </Animated.View>
  );
}

const Rays = React.memo(function Rays({ canvas }: { canvas: number }) {
  const c = canvas / 2;
  return (
    <Svg width={canvas} height={canvas} style={{ transform: [{ scale: 2.2 }] }}>
      <Defs>
        <RadialGradient id="ray" cx={c} cy={c} r={c} gradientUnits="userSpaceOnUse">
          <Stop offset="0.2" stopColor="#FFC83D" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#FFC83D" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {Array.from({ length: 16 }, (_, i) => {
        const [x1, y1] = polar(c, c, i * 22.5);
        const [x2, y2] = polar(c, c, i * 22.5 + 9);
        return <Path key={i} d={`M${c} ${c}L${x1} ${y1}L${x2} ${y2}Z`} fill="url(#ray)" />;
      })}
    </Svg>
  );
});

const GoldGlow = React.memo(function GoldGlow({ canvas }: { canvas: number }) {
  return (
    <Svg width={canvas} height={canvas}>
      <Defs>
        <RadialGradient id="goldGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0.5" stopColor="#FFC83D" stopOpacity={0.6} />
          <Stop offset="1" stopColor="#FF9A1F" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={canvas / 2} cy={canvas / 2} r={canvas / 2} fill="url(#goldGlow)" />
    </Svg>
  );
});

const Interior = React.memo(function Interior({ canvas, outer, loot }: { canvas: number; outer: number; loot: LootTier }) {
  const c = canvas / 2;
  const r = outer - 22;
  const u = r / 120; // drawn for a radius of 120
  const at = (x: number, y: number) => `translate(${c + x * u}, ${c + y * u}) scale(${u})`;
  return (
    <Svg width={canvas} height={canvas}>
      <Defs>
        <RadialGradient id="roomLight" cx="50%" cy="42%" r="60%">
          <Stop offset="0" stopColor="#FFF6D0" />
          <Stop offset="0.4" stopColor="#F9B934" />
          <Stop offset="1" stopColor="#5A3305" />
        </RadialGradient>
        <LinearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE999" />
          <Stop offset="0.5" stopColor="#F7B52C" />
          <Stop offset="1" stopColor="#A86A0C" />
        </LinearGradient>
        <ClipPath id="room"><Circle cx={c} cy={c} r={r} /></ClipPath>
      </Defs>
      <Circle cx={c} cy={c} r={outer} fill="#07080A" />
      <MetalRing center={c} r={outer - 11} width={20} theme={GOLD} />
      <G clipPath="url(#room)">
        <Circle cx={c} cy={c} r={r} fill="url(#roomLight)" />
        {loot === 'coins'
          ? [[92, 7], [80, 7], [68, 6], [56, 5], [44, 4], [32, 3], [20, 2]].map(([y, n]) =>
              Array.from({ length: n }, (_, i) => (
                <G key={`${y}-${i}`} transform={at((i - (n - 1) / 2) * 27 + (y % 4), y)}>
                  <Ellipse cx={0} cy={5} rx={15} ry={7} fill="#8A5408" />
                  <Ellipse cx={0} cy={0} rx={15} ry={7} fill="url(#gold)" stroke="#8A5408" strokeWidth={1} />
                  <Ellipse cx={0} cy={0} rx={9} ry={4} fill="none" stroke="#FFF1C4" strokeOpacity={0.8} strokeWidth={1.2} />
                </G>
              ))
            )
          : [[78, 5], [52, 4], [26, 3], [0, 2]].map(([y, n]) =>
              Array.from({ length: n }, (_, i) => (
                <G key={`${y}-${i}`} transform={at((i - n / 2) * 54, y)}>
                  <Path d="M6 0H48L54 24H0Z" fill="url(#gold)" stroke="#7A4A05" strokeWidth={1.2} />
                  <Path d="M9 3H45" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={2} />
                </G>
              ))
            )}
        {loot === 'diamonds' &&
          [[-54, 4, 1.5], [0, -34, 2], [48, 6, 1.3], [-88, 56, 1.2], [84, 58, 1.3]].map(([x, y, s]) => (
            <G key={x} transform={`${at(x - 12 * s, y - 12)} scale(${s})`}><Diamond /></G>
          ))}
      </G>
    </Svg>
  );
});

const Diamond = () => (
  <>
    <Path d="M5 3H19L24 10L12 23L0 10Z" fill="#5FE3FF" stroke="#0B6E8A" strokeWidth={0.8} />
    <Path d="M0 10H24M8 10L12 23L16 10L12 3Z" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={1} fill="none" />
  </>
);

function FlyingCoin({ index, burst, isDiamond }: { index: number; burst: { value: number }; isDiamond: boolean }) {
  const direction = ((index * 137.5) % 360) * (Math.PI / 180);
  const speed = 90 + ((index * 53) % 110);
  const start = (index % 6) * 0.05;
  const coin = 13 + (index % 4) * 3;
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (burst.value - start) / (1 - start)));
    return {
      opacity: t === 0 ? 0 : 1 - t ** 4,
      transform: [
        { translateX: Math.cos(direction) * speed * t * 1.3 },
        { translateY: Math.sin(direction) * speed * t - 170 * t + 380 * t * t },
        { rotate: `${(index % 2 ? 1 : -1) * 220 * t}deg` },
        { scaleY: isDiamond ? 1 : 0.45 + 0.55 * Math.abs(Math.cos(t * 9 + index)) },
      ],
    };
  });
  return (
    <Animated.View style={[styles.layer, style]}>
      <Svg width={coin} height={coin} viewBox="0 0 24 24">
        {isDiamond ? <Diamond /> : (
          <>
            <Circle cx={12} cy={12} r={11.5} fill="#F7B52C" stroke="#8A5408" strokeWidth={1} />
            <Circle cx={12} cy={12} r={7.5} fill="none" stroke="#FFF1C4" strokeWidth={2} />
            <Rect x={11} y={7.5} width={2.4} height={9} fill="#8A5408" />
          </>
        )}
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
