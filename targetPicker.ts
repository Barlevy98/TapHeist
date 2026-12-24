// Random choices for the next target, kept apart from the screen so tests can control them.
export function pickTargetAngle(zoneSize: number): number {
  return Math.floor(Math.random() * Math.max(10, 360 - zoneSize));
}

export function pickIsDiamond(chance: number): boolean {
  return Math.random() < chance;
}

// Now and then the player is offered a special heist instead of a normal one.
export type SpecialHeist = 'firewall' | 'rush';
export function pickSpecial(chance: number): SpecialHeist | null {
  if (Math.random() >= chance) return null;
  return Math.random() < 0.5 ? 'firewall' : 'rush';
}

// What the Firewall changes on the hit after the next one. The player sees it one hit ahead.
export type FirewallChange = 'reverse' | 'fast' | 'slow' | null;
export function pickFirewallChange(): FirewallChange {
  const roll = Math.random();
  return roll < 0.15 ? 'reverse' : roll < 0.25 ? 'fast' : roll < 0.35 ? 'slow' : null;
}

export function pickBossTrick(chance: number): boolean {
  return Math.random() < chance;
}

// How far ahead of the pointer a jumping target lands, in degrees.
export function pickJumpLead(): number {
  return 150 + Math.random() * 60;
}
