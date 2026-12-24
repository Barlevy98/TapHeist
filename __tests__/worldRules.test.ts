import { WORLDS } from '../gamedata';
import { getBloodMoonZoneScale, getWorldTurnMs } from '../gameHelpers';
import { getWorldEasing, repeatHistory } from '../worldRules';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-haptics', () => ({}));
jest.mock('react-native-reanimated', () => ({ Easing: { linear: (t: number) => t } }));

const TICKS = 3600;

it('always ends a turn where it started, and never moves back', () => {
  WORLDS.forEach(({ id }) => {
    [0, 0.2, 0.5, 0.9].forEach((targetAt) => {
      const ease = getWorldEasing(id, targetAt);
      expect(ease(0)).toBeCloseTo(0);
      expect(ease(1)).toBeCloseTo(1);
      for (let i = 1; i <= TICKS; i++) expect(ease(i / TICKS)).toBeGreaterThanOrEqual(ease((i - 1) / TICKS) - 1e-9);
    });
  });
});

it('leaves enough time to hit in every world, at full speed and wherever the target is', () => {
  WORLDS.forEach(({ id }) => {
    const zone = (45 * (id === 'blood' ? getBloodMoonZoneScale(1024, 1) : 1)) / 360;
    for (let targetAt = 0.15; targetAt < 0.85; targetAt += 0.05) {
      const ease = getWorldEasing(id, targetAt);
      let inside = 0;
      for (let i = 0; i < TICKS; i++) if (Math.abs(ease(i / TICKS) - targetAt) <= zone / 2) inside++;
      expect((inside / TICKS) * getWorldTurnMs(id, 500)).toBeGreaterThanOrEqual(50);
    }
  });
});

it('repeats the first five targets of a heist', () => {
  let next = 0;
  const history: number[] = [];
  const seen = Array.from({ length: 12 }, (_, i) => repeatHistory(history, i, () => (next += 10)));
  expect(seen).toEqual([10, 20, 30, 40, 50, 10, 20, 30, 40, 50, 10, 20]);
});
