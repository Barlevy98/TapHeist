import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Boss } from '../gamedata';
import { BOSS_PHASES, getBossPhase } from '../bossFight';
import { FONT, mixColors, VaultTheme } from '../theme';
import { BossFace } from './BossFace';
import { arcPath, VaultHub } from './VaultBody';

const PHASE_GAP = 7;
const SHARDS = 12;

const getPlateArcs = (targetHits: number) => {
  const step = (360 - PHASE_GAP * BOSS_PHASES) / targetHits;
  const gap = Math.min(3, step * 0.25);
  return Array.from({ length: targetHits }, (_, i) => {
    const from = PHASE_GAP / 2 + i * step + getBossPhase(targetHits, targetHits - i) * PHASE_GAP;
    return [from + gap / 2, from + step - gap / 2];
  });
};

// One armor plate per hit. They replace the health bar and fall off clockwise.
export const BossArmor = React.memo(function BossArmor({ boss, hitsLeft, canvas, r }: { boss: Boss; hitsLeft: number; canvas: number; r: number }) {
  const c = canvas / 2;
  const arcs = React.useMemo(() => getPlateArcs(boss.targetHits), [boss.targetHits]);
  const lost = boss.targetHits - hitsLeft;
  return (
    <>
      <Svg width={canvas} height={canvas} style={styles.layer}>
        {arcs.map(([from, to], i) => (
          <Path key={i} d={arcPath(c, r, from, to)} stroke={i < lost ? mixColors('#0A0A0C', boss.themeColor, 0.18) : boss.themeColor} strokeWidth={8} fill="none" />
        ))}
      </Svg>
      {lost > 0 && lost <= arcs.length && <FallingPlate key={lost} canvas={canvas} r={r} arc={arcs[lost - 1]} />}
    </>
  );
});

function FallingPlate({ canvas, r, arc }: { canvas: number; r: number; arc: number[] }) {
  const fly = useSharedValue(0);
  useEffect(() => { fly.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }); }, []);
  const style = useAnimatedStyle(() => ({ opacity: 1 - fly.value, transform: [{ scale: 1 + fly.value * 0.16 }] }));
  return (
    <Animated.View style={[styles.layer, style]}>
      <Svg width={canvas} height={canvas}>
        <Path d={arcPath(canvas / 2, r, arc[0], arc[1])} stroke="#FFFFFF" strokeWidth={9} fill="none" />
      </Svg>
    </Animated.View>
  );
}

// The face in the middle: grows in at the start, flinches on a hit, breaks apart at the end.
export function BossHub({ boss, hitsLeft, defeated, size, theme, watchStyle }: {
  boss: Boss; hitsLeft: number; defeated: boolean; size: number; theme: VaultTheme; watchStyle: any;
}) {
  const scale = useSharedValue(0.2);
  const flash = useSharedValue(0);
  const previousHits = useRef<number | null>(null);

  useEffect(() => {
    const previous = previousHits.current;
    previousHits.current = hitsLeft;
    if (previous === null) {
      scale.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.back(2)) });
    } else if (hitsLeft < previous) {
      scale.value = withSequence(withTiming(0.88, { duration: 60 }), withTiming(1, { duration: 200, easing: Easing.out(Easing.back(3)) }));
      flash.value = 0.55;
      flash.value = withTiming(0, { duration: 200 });
    } else if (hitsLeft > previous) {
      scale.value = withSequence(withTiming(1.12, { duration: 140 }), withTiming(1, { duration: 320 }));
    }
  }, [hitsLeft]);

  const faceStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  return (
    <>
      <VaultHub size={size} theme={theme} capped={false} />
      {defeated ? (
        <BreakUp color={boss.themeColor} size={size} />
      ) : (
        <Animated.View style={[styles.layer, faceStyle]}>
          <BossFace bossId={boss.id} color={boss.themeColor} size={size * 0.76} phase={getBossPhase(boss.targetHits, hitsLeft)} watchStyle={watchStyle} />
        </Animated.View>
      )}
      <Animated.View style={[styles.layer, { width: size - 20, height: size - 20, borderRadius: size / 2, backgroundColor: '#FFFFFF' }, flashStyle]} />
    </>
  );
}

function BreakUp({ color, size }: { color: string; size: number }) {
  const time = useSharedValue(0);
  useEffect(() => { time.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }); }, []);
  const waveStyle = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - time.value), transform: [{ scale: 0.4 + time.value * 2.4 }] }));
  return (
    <>
      <Svg width={size} height={size} style={styles.layer}>
        <Path d="M50 14L44 34L55 46L42 62L52 86" transform={`scale(${size / 100})`} stroke={color} strokeWidth={3} fill="none" />
      </Svg>
      <Animated.View style={[styles.layer, waveStyle]}>
        <Svg width={size} height={size}><Circle cx={size / 2} cy={size / 2} r={size / 2 - 3} stroke={color} strokeWidth={4} fill="none" /></Svg>
      </Animated.View>
      {Array.from({ length: SHARDS }, (_, i) => <Shard key={i} index={i} time={time} color={color} />)}
    </>
  );
}

function Shard({ index, time, color }: { index: number; time: { value: number }; color: string }) {
  const angle = (index / SHARDS) * Math.PI * 2 + (index % 3) * 0.2;
  const far = 120 + (index % 4) * 28;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - time.value * time.value,
    transform: [
      { translateX: Math.cos(angle) * far * time.value },
      { translateY: Math.sin(angle) * far * time.value + 50 * time.value * time.value },
      { rotate: `${(index % 2 ? 1 : -1) * 260 * time.value}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.layer, style]}>
      <Svg width={26} height={26}><Path d="M3 4L23 9L12 24Z" fill={index % 3 ? color : '#FFFFFF'} /></Svg>
    </Animated.View>
  );
}

export function BossStatus({ boss, hitsLeft }: { boss: Boss; hitsLeft: number }) {
  const hasTricks = getBossPhase(boss.targetHits, hitsLeft) > 0;
  return (
    <View style={styles.status} pointerEvents="none">
      <Text style={styles.platesLeft}>{hitsLeft} {hitsLeft === 1 ? 'hit' : 'hits'} left</Text>
      <Text style={[styles.tip, { color: mixColors(boss.themeColor, '#FFFFFF', 0.45) }]}>{hasTricks ? boss.trickTip : 'It reverses every 5 hits'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute' },
  status: { position: 'absolute', bottom: -108, width: 320, alignItems: 'center' },
  platesLeft: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 19 },
  tip: { fontFamily: FONT.medium, fontSize: 15, marginTop: 4 },
});
