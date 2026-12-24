import { cancelAnimation, Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const HIT_BUFFER = 0.8;
export const turnAngle = (angle: number) => ((angle % 360) + 360) % 360;

export type DialTarget = { angle: number; zone: number; direction: 1 | -1; turnMs: number };

// The moving parts of a vault with simple rules. The Daily Vault and Gold Rush share them.
export function useDial() {
  const rotation = useSharedValue(0);
  const targetOpacity = useSharedValue(1);
  const hitFlash = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const pointerAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  const targetOpacityStyle = useAnimatedStyle(() => ({ opacity: targetOpacity.value }));
  const hitFlashStyle = useAnimatedStyle(() => ({ opacity: hitFlash.value }));
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));

  // The pointer always turns, even with Reduce Motion on, because without it there is no game.
  const aimAt = ({ direction, turnMs }: DialTarget, pauseMs = 0, isFading = false) => {
    const from = rotation.value % 360;
    cancelAnimation(rotation);
    rotation.value = from;
    const spin = withRepeat(withTiming(from + 360 * direction, { duration: turnMs, easing: Easing.linear }), -1, false, undefined, ReduceMotion.Never);
    rotation.value = pauseMs > 0 ? withDelay(pauseMs, spin, ReduceMotion.Never) : spin;

    cancelAnimation(targetOpacity);
    targetOpacity.value = 1;
    if (isFading) {
      targetOpacity.value = withDelay(pauseMs, withSequence(ReduceMotion.Never, withTiming(1, { duration: 350 }), withTiming(0, { duration: 250 })), ReduceMotion.Never);
    }
  };

  const reset = () => { cancelAnimation(rotation); rotation.value = 0; };

  const stop = () => {
    cancelAnimation(rotation);
    cancelAnimation(targetOpacity);
    targetOpacity.value = 1;
  };

  // Where the pointer is, and how far that is from the middle of the target.
  const readTap = ({ angle: start, zone }: DialTarget) => {
    const angle = turnAngle(rotation.value);
    const away = Math.abs(turnAngle(angle - (start + zone / 2) + 180) - 180);
    return { angle, away, isHit: away <= zone / 2 + HIT_BUFFER };
  };

  const flash = () => { hitFlash.value = 0.55; hitFlash.value = withTiming(0, { duration: 220 }); };
  const shake = () => { shakeX.value = withSequence(...[-12, 12, -8, 8, 0].map((x) => withTiming(x, { duration: 40 }))); };

  return { rotation, aimAt, reset, stop, readTap, flash, shake, shakeStyle, ringStyles: { pointerAnimatedStyle, targetOpacityStyle, hitFlashStyle } };
}
