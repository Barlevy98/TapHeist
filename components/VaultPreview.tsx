import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Skin } from '../gamedata';
import { getVaultTheme } from '../theme';
import { Pointer } from './Pointer';
import { VaultBase, VaultHub, VaultWheel } from './VaultBody';

// Drawn at the size it has in the game, then scaled down, so it looks exactly the same.
const RING = 270;
const TRACK_WIDTH = 25;
const TRACK_RADIUS = (RING - TRACK_WIDTH) / 2;
const CANVAS = RING * 1.62;
const WHOLE = RING + 66;

// The player's own vault with a running pointer.
export const VaultPreview = React.memo(function VaultPreview({ worldId, skin, size }: { worldId: string; skin: Skin; size: number }) {
  const theme = React.useMemo(() => getVaultTheme(worldId), [worldId]);
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(360, { duration: 2800, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
      <View style={[styles.center, { width: CANVAS, height: CANVAS, transform: [{ scale: size / WHOLE }] }]}>
        <VaultBase canvas={CANVAS} circleSize={RING} trackRadius={TRACK_RADIUS} trackWidth={TRACK_WIDTH} theme={theme} boltsLocked={0} />
        <VaultWheel size={(TRACK_RADIUS - TRACK_WIDTH / 2) * 1.52} theme={theme} />
        <Animated.View style={[{ position: 'absolute', width: RING, height: RING }, style]}>
          <Pointer skin={skin} size={RING} trackRadius={TRACK_RADIUS} trackWidth={TRACK_WIDTH} />
        </Animated.View>
        <View style={{ position: 'absolute' }}><VaultHub size={RING * 0.35} theme={theme} capped /></View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({ center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' } });
