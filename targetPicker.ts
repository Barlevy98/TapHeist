// Random choices for the next target, kept apart from the screen so tests can control them.
export function pickTargetAngle(zoneSize: number): number {
  return Math.floor(Math.random() * Math.max(10, 360 - zoneSize));
}

export function pickIsDiamond(chance: number): boolean {
  return Math.random() < chance;
}
