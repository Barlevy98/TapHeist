import { BOSSES, SKINS } from '../gamedata';
import { getBossPace, getBossPhase, getFakeAngles, getJumpAngle, getPhaseStart, getTrickChance } from '../bossFight';

const MIN_WINDOW_MS: Record<string, number> = { boss_mainframe: 90, boss_quantum: 75, boss_ai_overlord: 60 };

describe.each(BOSSES)('$name', (boss) => {
  it('never gives less time than its minimum', () => {
    for (let left = boss.targetHits; left > 0; left--) {
      const { duration, zone } = getBossPace(boss, left, 45);
      expect((zone / 360) * duration).toBeGreaterThanOrEqual(MIN_WINDOW_MS[boss.id]);
    }
  });

  it('starts without tricks and has a trophy', () => {
    expect(getTrickChance(boss, boss.targetHits)).toBe(0);
    expect(getTrickChance(boss, 1)).toBeGreaterThan(0.4);
    expect(SKINS.filter((s) => s.bossId === boss.id)).toHaveLength(1);
  });
});

it('gives every boss its own trick', () => {
  expect(new Set(BOSSES.map((b) => b.trick)).size).toBe(BOSSES.length);
});

it('splits a fight into three phases', () => {
  expect([0, 1, 2].map((p) => getPhaseStart(20, p))).toEqual([20, 13, 7]);
  expect([20, 14, 13, 8, 7, 1].map((left) => getBossPhase(20, left))).toEqual([0, 0, 1, 1, 2, 2]);
});

it('jumps only when the pointer is far from the target', () => {
  expect(getJumpAngle(0, 40, 30, 1, 180)).toBeNull(); // about to be reached
  expect(getJumpAngle(0, 350, 30, 1, 180)).toBeNull(); // on it now
  expect(getJumpAngle(0, 200, 30, 1, 180)).toBe(165);
  expect(getJumpAngle(0, 200, 30, -1, 150)).toBe(195);
  expect(getJumpAngle(-750, 300, 30, -1, 150)).toBeNull(); // the same rule after many turns
});

it('places fakes on recent hits, away from the real target', () => {
  expect(getFakeAngles([20, 180, 300], 0, 30, 2)).toEqual([165, 285]);
  expect(getFakeAngles([180, 185, 300], 0, 30, 1)).toEqual([165]);
  expect(getFakeAngles([], 0, 30, 2)).toEqual([]);
});
