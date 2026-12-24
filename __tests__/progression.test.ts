import { SKILLS, WORLDS } from '../gamedata';
import { getBloodMoonZoneScale, getDailyReward, getWorldTurnMs } from '../gameHelpers';

jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-haptics', () => ({}));

it('never makes a world faster than a person can hit', () => {
  WORLDS.forEach(({ id }) => {
    const scale = id === 'blood' ? getBloodMoonZoneScale(1024, 1) : 1;
    const windowMs = getWorldTurnMs(id, 500) * ((45 * scale) / 360);
    expect(windowMs).toBeGreaterThanOrEqual(50);
  });
});

it('shrinks the Blood Moon target with each risk, counted from the starting multiplier', () => {
  expect(getBloodMoonZoneScale(8, 8)).toBe(1);
  expect(getBloodMoonZoneScale(32, 8)).toBeCloseTo(0.88);
  expect(getBloodMoonZoneScale(4096, 1)).toBe(0.55);
});

it('grows the daily reward for seven days, then starts again', () => {
  expect(getDailyReward(1)).toEqual({ cash: 300, diamonds: 0 });
  expect(getDailyReward(7)).toEqual({ cash: 2100, diamonds: 30 });
  expect(getDailyReward(8)).toEqual(getDailyReward(1));
});

it('makes every skill level cost more than the one before it', () => {
  SKILLS.forEach(({ levels }) => {
    levels.slice(1).forEach((level, i) => expect(level.cost).toBeGreaterThan(levels[i].cost));
  });
});
