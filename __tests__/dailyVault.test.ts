import {
  DAILY_HITS, DAILY_RULES, finishDailyRun, getDailyNumber, getDailyPrize, getDailyScore, getDailyShareText, getDailyStreak, getDailyVault,
  loadDaily, seededRandom,
} from '../dailyVault';

let mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore[key] = value; },
}));
jest.mock('expo-haptics', () => ({}));

const days = Array.from({ length: 400 }, (_, i) => i + 1);

it('gives every phone the same vault on the same date', () => {
  // These exact numbers are the promise: if they change, two app versions play different vaults.
  const next = seededRandom(1);
  expect([next(), next(), next()]).toEqual([0.5464560757391155, 0.45955629041418433, 0.2470416973810643]);
  const { world, rule, targets } = getDailyVault(1);
  expect({ world: world.id, rule: rule.id, first: targets.slice(0, 3) }).toEqual({
    world: 'zk_vault',
    rule: 'flip',
    first: [
      { angle: 126.5, zone: 45, isDiamond: false, direction: 1, turnMs: 2000 },
      { angle: 44.5, zone: 45, isDiamond: false, direction: 1, turnMs: 1955 },
      { angle: 229.5, zone: 45, isDiamond: false, direction: 1, turnMs: 1910 },
    ],
  });
  expect(getDailyVault(1)).toEqual(getDailyVault(1));
  expect(getDailyVault(1).targets).not.toEqual(getDailyVault(2).targets);
});

it('numbers the days by the date on the phone', () => {
  expect(getDailyNumber(new Date(2026, 11, 24, 0, 5))).toBe(1);
  expect(getDailyNumber(new Date(2026, 11, 24, 23, 55))).toBe(1);
  expect(getDailyNumber(new Date(2027, 11, 24, 12))).toBe(366);
});

it('uses every rule, and never asks for more than a person can do', () => {
  const vaults = days.map(getDailyVault);
  expect(new Set(vaults.map((v) => v.rule.id)).size).toBe(DAILY_RULES.length);
  vaults.forEach(({ targets }) => {
    expect(targets).toHaveLength(DAILY_HITS);
    let pointer = 0;
    targets.forEach((t) => {
      const center = t.angle + t.zone / 2;
      const ahead = ((((center - pointer) * t.direction) % 360) + 360) % 360;
      expect(ahead).toBeGreaterThanOrEqual(99);
      expect((t.zone / 360) * t.turnMs).toBeGreaterThanOrEqual(60);
      pointer = center;
    });
  });
});

it('writes a result that can be shared', () => {
  expect(getDailyShareText(42, 'hhpdhhhhhhhx')).toBe('Tap Heist Daily #42\n🟩🟩🟨💎🟩🟩🟩🟩🟩🟩\n🟩💥\n11 of 30 hits, 1,250 points');
  expect(getDailyScore('h'.repeat(30))).toBe(4000);
  expect(getDailyPrize('hdx')).toEqual({ cash: 300, diamonds: 1 });
});

it('repairs one missed day in seven', () => {
  expect(getDailyStreak({}, 10)).toEqual({ streak: 0, repaired: [] });
  expect(getDailyStreak({ 9: 5, 8: 5 }, 10)).toEqual({ streak: 2, repaired: [] });
  expect(getDailyStreak({ 10: 5, 8: 5, 7: 5 }, 10)).toEqual({ streak: 3, repaired: [9] });
  expect(getDailyStreak({ 10: 5, 8: 5, 6: 5 }, 10)).toEqual({ streak: 2, repaired: [9] });
  expect(getDailyStreak({ 10: 5, 7: 5 }, 10)).toEqual({ streak: 1, repaired: [] });
});

it('counts a try that was cut off, and pays it once', async () => {
  mockStore = { vault_bank: '100', daily_vault_run: JSON.stringify({ day: 5, marks: 'hd', isDone: false }) };
  const { run, history } = await loadDaily(5);
  expect(run).toEqual({ day: 5, marks: 'hd', isDone: true });
  expect(history).toEqual({ 5: 2 });
  await loadDaily(5);
  expect(mockStore).toMatchObject({ vault_bank: '400', vault_diamonds: '1' });
  expect((await loadDaily(6)).run).toBeNull();
});

it('keeps the calendar small', async () => {
  mockStore = { daily_vault_history: JSON.stringify(Object.fromEntries(days.map((d) => [d, 30]))) };
  await finishDailyRun(401, 'x');
  expect(Object.keys(JSON.parse(mockStore.daily_vault_history))).toHaveLength(60);
  expect(mockStore.daily_vault_history.length).toBeLessThan(2000);
});
