import { Boss } from './gamedata';

// Rules of a boss fight, kept apart from the screen so they can be tested.
export const BOSS_LIVES = 3;
export const BOSS_PHASES = 3;
export const JUMP_DELAY_MS = 450;
const JUMP_SAFE_DEGREES = 70;
const MIN_FAKE_GAP = 12;

const normalize = (angle: number) => ((angle % 360) + 360) % 360;
const distance = (a: number, b: number) => {
  const diff = Math.abs(normalize(a) - normalize(b));
  return Math.min(diff, 360 - diff);
};

// Hits left when each phase starts, for example 20, 13, 7.
export function getPhaseStart(targetHits: number, phase: number): number {
  return targetHits - Math.round((targetHits * phase) / BOSS_PHASES);
}

export function getBossPhase(targetHits: number, hitsLeft: number): number {
  let phase = 0;
  while (phase < BOSS_PHASES - 1 && hitsLeft <= getPhaseStart(targetHits, phase + 1)) phase++;
  return phase;
}

type Pace = Pick<Boss, 'targetHits' | 'startDuration' | 'endDuration' | 'endZone'>;

// The equipped world does not matter here: a boss is as hard for everyone.
export function getBossPace(boss: Pace, hitsLeft: number, baseZone: number) {
  const progress = Math.min(1, Math.max(0, (boss.targetHits - hitsLeft) / (boss.targetHits - 1)));
  return {
    duration: boss.startDuration + (boss.endDuration - boss.startDuration) * progress,
    zone: baseZone * (1 + (boss.endZone - 1) * progress),
  };
}

// The first phase has no tricks, so the player can learn the rhythm.
export function getTrickChance(boss: Pick<Boss, 'targetHits' | 'trickChance'>, hitsLeft: number): number {
  const phase = getBossPhase(boss.targetHits, hitsLeft);
  return phase === 0 ? 0 : Math.min(1, boss.trickChance * (phase === 2 ? 1.4 : 1));
}

// Where a jumping target lands, or null when the pointer is about to reach it and a jump would be unfair.
export function getJumpAngle(pointer: number, targetAngle: number, zone: number, direction: number, lead: number): number | null {
  const ahead = normalize((targetAngle + zone / 2 - pointer) * direction);
  const reach = zone / 2;
  if (ahead < JUMP_SAFE_DEGREES + reach || ahead > 360 - reach - 5) return null;
  return normalize(pointer + direction * lead - reach);
}

// Fake targets sit where the player hit most recently, and never touch the real target.
export function getFakeAngles(recentCenters: number[], targetAngle: number, zone: number, count: number): number[] {
  const taken = [targetAngle + zone / 2];
  for (const center of recentCenters) {
    if (taken.length > count) break;
    if (taken.every((other) => distance(other, center) >= zone + MIN_FAKE_GAP)) taken.push(center);
  }
  return taken.slice(1).map((center) => normalize(center - zone / 2));
}
