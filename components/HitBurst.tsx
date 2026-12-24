import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { COLORS, FONT } from '../theme';
import { polar } from './VaultBody';

export type Hit = { id: number; angle: number; isPerfect: boolean; color: string };

const SPARKS = 14;
const NORMAL_SPARKS = 7;

function Spark({ index, hit, time }: { index: number; hit: Hit; time: SharedValue<number> }) {
  const isShown = hit.isPerfect || index < NORMAL_SPARKS;
  const count = hit.isPerfect ? SPARKS : NORMAL_SPARKS;
  // The uneven steps keep the burst from looking like a perfect circle.
  const direction = ((index + ((index * 37) % 10) / 14) / count) * 2 * Math.PI;
  const reach = (hit.isPerfect ? 78 : 44) * (0.6 + ((index * 53) % 10) / 22);
  const size = (hit.isPerfect ? 12 : 9) - (index % 3) * 1.5;

  const style = useAnimatedStyle(() => ({
    opacity: isShown ? 1 - time.value * time.value : 0,
    transform: [
      { translateX: Math.cos(direction) * reach * time.value },
      { translateY: Math.sin(direction) * reach * time.value + 14 * time.value * time.value },
      { scale: 1 - 0.6 * time.value },
    ],
  }), [isShown, direction, reach]);

  return (
    <Animated.View
      style={[styles.spark, { width: size, height: size, borderRadius: size / 2, marginLeft: -size / 2, marginTop: -size / 2, backgroundColor: index % 3 === 1 ? '#FFFFFF' : hit.color }, style]}
    />
  );
}

// Sparks fly from the point the player hit. With Reduce Motion on, only the word PERFECT is left, and it stays still.
export default function HitBurst({ hit, size, trackRadius }: { hit: Hit | null; size: number; trackRadius: number }) {
  const time = useSharedValue(1);
  const textOpacity = useSharedValue(0);

  useEffect(() => {
    if (!hit) return;
    time.value = 0;
    time.value = withTiming(1, { duration: hit.isPerfect ? 520 : 340, easing: Easing.out(Easing.quad) });
    textOpacity.value = hit.isPerfect ? 1 : 0;
    if (hit.isPerfect) textOpacity.value = withTiming(0, { duration: 700, easing: Easing.in(Easing.quad), reduceMotion: ReduceMotion.Never });
  }, [hit?.id]);

  const textStyle = useAnimatedStyle(() => ({ opacity: textOpacity.value, transform: [{ scale: 1.25 - 0.25 * Math.min(1, time.value * 3) }] }));

  if (!hit) return null;
  const [x, y] = polar(size / 2, trackRadius, hit.angle);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={{ position: 'absolute', left: x, top: y }}>
        {Array.from({ length: SPARKS }, (_, i) => <Spark key={i} index={i} hit={hit} time={time} />)}
      </View>
      {hit.isPerfect && <Animated.Text style={[styles.perfect, { top: size * 0.17 }, textStyle]}>PERFECT</Animated.Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  spark: { position: 'absolute' },
  perfect: { position: 'absolute', alignSelf: 'center', color: COLORS.gold, backgroundColor: 'rgba(5,6,10,0.78)', borderRadius: 12, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 2, fontFamily: FONT.bold, fontSize: 20 },
});
