import { Easing } from 'react-native-reanimated';

// How the pointer moves in each world. Every function takes the part of the turn that has passed, from 0 to 1.
const RETRO_STEPS = 36; // 10 degrees each, small enough to stop inside the perfect zone
const ICE_GLIDES = 3;
const ICE_STRENGTH = 0.55;
const GRAVITY = 0.4;

const inSteps = (t: number) => {
  'worklet';
  return Math.floor(t * RETRO_STEPS + 1e-6) / RETRO_STEPS;
};

// Three glides in every turn: fast, slow, fast, slow.
const onIce = (t: number) => {
  'worklet';
  const wave = 2 * Math.PI * ICE_GLIDES;
  return t + (ICE_STRENGTH * Math.sin(wave * t)) / wave;
};

// Fastest at the target and slowest on the other side of the dial.
const withGravity = (targetAt: number) => (t: number) => {
  'worklet';
  const wave = 2 * Math.PI;
  return t + (GRAVITY * (Math.sin(wave * (t - targetAt)) + Math.sin(wave * targetAt))) / wave;
};

// targetAt is where the middle of the target is, as a part of the turn that starts now.
export function getWorldEasing(worldId: string, targetAt: number): (t: number) => number {
  if (worldId === 'retro') return inSteps;
  if (worldId === 'arctic') return onIce;
  if (worldId === 'nebula') return withGravity(targetAt);
  return Easing.linear;
}

// Proof-of-History: the first targets of a heist come back again and again, so the player can learn them.
export const HISTORY_LENGTH = 5;
export function repeatHistory(history: number[], index: number, pick: () => number): number {
  const place = index % HISTORY_LENGTH;
  if (history[place] === undefined) history[place] = pick();
  return history[place];
}
