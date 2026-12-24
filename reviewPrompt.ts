import * as SecureStore from 'expo-secure-store';
import * as StoreReview from 'expo-store-review';
import { STORAGE_KEYS } from './gameHelpers';

// Apple shows the rating window at most three times a year, so it is worth waiting for a good moment.
const MIN_SESSIONS = 3;
const DAYS_BETWEEN = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

const readNumber = async (key: string) => Number((await SecureStore.getItemAsync(key)) ?? 0);

// Once for every time the app is opened.
export async function countSession() {
  await SecureStore.setItemAsync(STORAGE_KEYS.sessions, String((await readNumber(STORAGE_KEYS.sessions)) + 1));
}

export type GoodMoment = 'new best combo' | 'first boss win';

export async function canAskForReview(moment: GoodMoment, now = Date.now()): Promise<boolean> {
  const lastAsked = await readNumber(STORAGE_KEYS.lastReviewAsk);
  if (lastAsked && now - lastAsked < DAYS_BETWEEN * DAY_MS) return false;
  if (moment === 'new best combo' && (await readNumber(STORAGE_KEYS.sessions)) < MIN_SESSIONS) return false;
  return StoreReview.hasAction();
}

export async function askForReview() {
  await SecureStore.setItemAsync(STORAGE_KEYS.lastReviewAsk, String(Date.now()));
  await StoreReview.requestReview();
}
