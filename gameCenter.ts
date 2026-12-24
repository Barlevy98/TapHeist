import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { DAILY_HITS, DailyHistory, DailyRun, getDailyNumber, getDailyScore } from './dailyVault';
import { STORAGE_KEYS } from './gameHelpers';

type GameCenterModule = {
  signIn(): Promise<boolean>;
  isSignedIn(): boolean;
  submitScore(leaderboardId: string, score: number): Promise<void>;
  unlockAchievements(ids: string[]): Promise<void>;
  showLeaderboards(leaderboardId: string | null): Promise<void>;
};

// The code is in modules/game-center. It is missing on Android, on the web and in Expo Go.
const native = requireOptionalNativeModule<GameCenterModule>('GameCenter');
export const hasGameCenter = native !== null;

// These ids must be the same in App Store Connect.
export const LEADERBOARDS = { combo: 'tapheist.best_combo', heist: 'tapheist.best_heist', daily: 'tapheist.daily_vault' };
const COMBO_ACHIEVEMENTS = [25, 50, 100];

const readNumber = async (key: string) => Number((await SecureStore.getItemAsync(key)) ?? 0);
async function readJson<T>(key: string, empty: T): Promise<T> {
  const saved = await SecureStore.getItemAsync(key);
  return saved ? JSON.parse(saved) : empty;
}

// Everything comes from the saved records, so a result made offline is sent the next time.
export async function getResults(): Promise<{ scores: [string, number][]; achievements: string[] }> {
  const combo = await readNumber(STORAGE_KEYS.maxCombo);
  const run = await readJson<DailyRun | null>(STORAGE_KEYS.dailyRun, null);
  const history = await readJson<DailyHistory>(STORAGE_KEYS.dailyHistory, {});
  const bosses = await readJson<string[]>(STORAGE_KEYS.defeatedBosses, []);

  const scores: [string, number][] = [
    [LEADERBOARDS.combo, combo],
    [LEADERBOARDS.heist, Math.floor(await readNumber(STORAGE_KEYS.bestRunCash))],
    // Only on its own day, so the "today" list holds results of the same vault.
    [LEADERBOARDS.daily, run?.isDone && run.day === getDailyNumber() ? getDailyScore(run.marks) : 0],
  ];
  return {
    scores: scores.filter(([, score]) => score > 0),
    achievements: [
      ...COMBO_ACHIEVEMENTS.filter((goal) => combo >= goal).map((goal) => `tapheist.combo_${goal}`),
      ...bosses.map((id) => `tapheist.${id}`),
      ...(Object.values(history).includes(DAILY_HITS) ? ['tapheist.daily_cracked'] : []),
    ],
  };
}

// Never throws: the game works the same without Game Center.
export async function syncGameCenter() {
  if (!native?.isSignedIn()) return;
  try {
    const { scores, achievements } = await getResults();
    const sends = scores.map(([id, score]) => native.submitScore(id, score));
    if (achievements.length > 0) sends.push(native.unlockAchievements(achievements));
    const failed = (await Promise.allSettled(sends)).filter((r) => r.status === 'rejected');
    if (failed.length > 0) console.log('Game Center did not take everything', failed);
  } catch (e) {
    console.log('Nothing was sent to Game Center', e);
  }
}

// When the app opens. A new player gets to play first, before Apple's sign-in screen.
export async function prepareGameCenter() {
  if (!native || !(await SecureStore.getItemAsync(STORAGE_KEYS.coreTutorial))) return;
  if (await native.signIn()) await syncGameCenter();
}

// False when the player is not signed in to Game Center.
export async function openLeaderboards(leaderboardId?: string): Promise<boolean> {
  if (!native || !(await native.signIn())) return false;
  await syncGameCenter();
  await native.showLeaderboards(leaderboardId ?? null);
  return true;
}
