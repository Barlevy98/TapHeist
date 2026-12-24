// Random choices for the next target, kept apart from the screen so tests can control them.
export function pickTargetAngle(zoneSize: number): number {
  return Math.floor(Math.random() * Math.max(10, 360 - zoneSize));
}

export function pickIsDiamond(chance: number): boolean {
  return Math.random() < chance;
}

export function pickBossTrick(chance: number): boolean {
  return Math.random() < chance;
}

// How far ahead of the pointer a jumping target lands, in degrees.
export function pickJumpLead(): number {
  return 150 + Math.random() * 60;
}
