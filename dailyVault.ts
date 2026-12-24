import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS, updateMaxBank } from './gameHelpers';
import { WORLDS } from './gamedata';

// One vault a day, the same for every player. The date decides everything, so no server is needed.
export const DAILY_HITS = 30;
export const DAILY_CRACK_BONUS = { points: 1000, diamonds: 20 };
const DAY_MS = 24 * 60 * 60 * 1000;
const FIRST_DAY = Date.UTC(2026, 11, 24);
const HISTORY_DAYS = 60;
const REPAIR_EVERY = 7;

export const DAILY_RULES = [
  { id: 'fast', text: 'The pointer is faster' },
  { id: 'small', text: 'The targets are smaller' },
  { id: 'flip', text: 'The pointer reverses every 3 hits' },
  { id: 'fade', text: 'The targets fade out' },
  { id: 'rush', text: 'Slow at first, then very fast' },
  { id: 'sizes', text: 'Every target has a new size' },
] as const;

export type DailyTarget = { angle: number; zone: number; isDiamond: boolean; direction: 1 | -1; turnMs: number };
// h is a hit, p a perfect hit, d a diamond, x a miss.
export type Mark = 'h' | 'p' | 'd' | 'x';
export type DailyRun = { day: number; marks: string; isDone: boolean };
export type DailyHistory = Record<string, number>; // day number to hits

// The number of the vault on the player's own date. The first one is 1.
export function getDailyNumber(date = new Date()): number {
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - FIRST_DAY) / DAY_MS) + 1;
}

export const getDailyDate = (day: number) => new Date(FIRST_DAY + (day - 1) * DAY_MS);

// mulberry32: whole-number math only, so every phone gets the same numbers.
export function seededRandom(seed: number) {
  let state = Math.imul(seed, 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyVault(day: number) {
  const next = seededRandom(day);
  const world = WORLDS[Math.floor(next() * WORLDS.length)];
  const rule = DAILY_RULES[Math.floor(next() * DAILY_RULES.length)];
  const targets: DailyTarget[] = [];
  let center = 0;
  let direction: 1 | -1 = 1;

  for (let i = 0; i < DAILY_HITS; i++) {
    if (i > 0 && i % (rule.id === 'flip' ? 3 : 5) === 0) direction = direction === 1 ? -1 : 1;
    // Always at least 100 degrees ahead of the pointer, so no target comes as a surprise.
    center = Math.round((((center + direction * (100 + next() * 200)) % 360) + 360) % 360);
    const zone = rule.id === 'small' ? 34 : rule.id === 'sizes' ? Math.round(28 + next() * 34) : 45;
    const turnMs = rule.id === 'rush' ? 2400 - i * 58 : Math.max(850, 2000 - i * 45) * (rule.id === 'fast' ? 0.82 : 1);
    targets.push({ angle: center - zone / 2, zone, isDiamond: next() < 0.2, direction, turnMs: Math.round(turnMs) });
  }
  return { day, world, rule, targets };
}

const POINTS: Record<string, number> = { h: 100, p: 150, d: 200, x: 0 };
export const countHits = (marks: string) => marks.replace('x', '').length;

export function getDailyScore(marks: string): number {
  const points = [...marks].reduce((sum, mark) => sum + POINTS[mark], 0);
  return points + (countHits(marks) === DAILY_HITS ? DAILY_CRACK_BONUS.points : 0);
}

export function getDailyPrize(marks: string) {
  const isCracked = countHits(marks) === DAILY_HITS;
  return { cash: getDailyScore(marks), diamonds: [...marks].filter((m) => m === 'd').length + (isCracked ? DAILY_CRACK_BONUS.diamonds : 0) };
}

const EMOJI: Record<string, string> = { h: '🟩', p: '🟨', d: '💎', x: '💥' };

// Rows of ten, with no hint about where the targets are.
export function getDailyShareText(day: number, marks: string): string {
  const rows = [...marks].map((mark) => EMOJI[mark]).reduce<string[]>((all, emoji, i) => {
    if (i % 10 === 0) all.push('');
    all[all.length - 1] += emoji;
    return all;
  }, []);
  return [`Tap Heist Daily #${day}`, ...rows, `${countHits(marks)} of ${DAILY_HITS} hits, ${getDailyScore(marks).toLocaleString('en-US')} points`].join('\n');
}

// Counts back from today. One missed day is repaired in every seven, so a single busy day does not end a streak.
export function getDailyStreak(history: DailyHistory, today: number): { streak: number; repaired: number[] } {
  const isPlayed = (day: number) => history[day] !== undefined;
  const repaired: number[] = [];
  let streak = 0;
  for (let day = isPlayed(today) ? today : today - 1; ; day--) {
    if (isPlayed(day)) { streak++; continue; }
    const last = repaired[repaired.length - 1];
    if (!isPlayed(day - 1) || (last !== undefined && last - day < REPAIR_EVERY)) return { streak, repaired };
    repaired.push(day);
  }
}

async function readJson<T>(key: string, empty: T): Promise<T> {
  const saved = await SecureStore.getItemAsync(key);
  return saved ? JSON.parse(saved) : empty;
}

export const saveDailyRun = (run: DailyRun) => SecureStore.setItemAsync(STORAGE_KEYS.dailyRun, JSON.stringify(run));

// Pays the prize and writes the day into the calendar. Saved as done first, so it can never pay twice.
export async function finishDailyRun(day: number, marks: string): Promise<DailyRun> {
  const run = { day, marks, isDone: true };
  await saveDailyRun(run);
  const history = await readJson<DailyHistory>(STORAGE_KEYS.dailyHistory, {});
  history[day] = countHits(marks);
  const recent = Object.entries(history).filter(([key]) => Number(key) > day - HISTORY_DAYS);
  await SecureStore.setItemAsync(STORAGE_KEYS.dailyHistory, JSON.stringify(Object.fromEntries(recent)));

  const prize = getDailyPrize(marks);
  const bank = Number((await SecureStore.getItemAsync(STORAGE_KEYS.bank)) ?? 0) + prize.cash;
  const diamonds = Number((await SecureStore.getItemAsync(STORAGE_KEYS.diamonds)) ?? 0) + prize.diamonds;
  await SecureStore.setItemAsync(STORAGE_KEYS.bank, String(bank));
  await SecureStore.setItemAsync(STORAGE_KEYS.diamonds, String(diamonds));
  await updateMaxBank(bank);
  return run;
}

// The try starts when the player starts. If the app closed in the middle, what was hit so far is the result.
export async function loadDaily(today: number): Promise<{ run: DailyRun | null; history: DailyHistory }> {
  let run = await readJson<DailyRun | null>(STORAGE_KEYS.dailyRun, null);
  if (run && !run.isDone) run = await finishDailyRun(run.day, run.marks);
  const history = await readJson<DailyHistory>(STORAGE_KEYS.dailyHistory, {});
  return { run: run?.day === today ? run : null, history };
}
