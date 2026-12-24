import type { DialTarget } from './useDial';

// Gold Rush: as many hits as possible before the time runs out. A miss costs time, not the run.
export const RUSH_SECONDS = 30;
export const RUSH_MISS_SECONDS = 3;
const HIT_CASH = 25;
const STREAK_STEP = 10;
const MAX_LEVEL = 3;

// Every ten hits in a row pay one level more, up to three times the cash.
export const getRushLevel = (streak: number) => Math.min(MAX_LEVEL, 1 + Math.floor(streak / STREAK_STEP));

export const getRushCash = (streak: number, startMultiplier: number, isPerfect: boolean) =>
  Math.floor(HIT_CASH * startMultiplier * getRushLevel(streak) * (isPerfect ? 1.5 : 1));

export function getRushTarget(pointer: number, hits: number, random = Math.random): DialTarget {
  const direction = Math.floor(hits / 5) % 2 === 0 ? 1 : -1;
  // Never far away, so there is always something to hit.
  const center = pointer + direction * (90 + random() * 130);
  const zone = 45;
  return { angle: (((center - zone / 2) % 360) + 360) % 360, zone, direction, turnMs: Math.max(1000, 1700 - hits * 25) };
}
