import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

let mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore[key] = value; },
}));
jest.mock('expo-haptics', () => ({ impactAsync: async () => {}, ImpactFeedbackStyle: {}, NotificationFeedbackType: {} }));
jest.mock('../sound', () => ({ playSound: () => {} }));
jest.mock('expo', () => {
  const state = { isSignedIn: true, isBroken: false, sent: [] as any[] };
  const module = {
    signIn: async () => state.isSignedIn,
    isSignedIn: () => state.isSignedIn,
    submitScore: async (id: string, score: number) => { if (state.isBroken) throw new Error('offline'); state.sent.push([id, score]); },
    unlockAchievements: async (ids: string[]) => { state.sent.push(ids); },
    showLeaderboards: async (id: string | null) => { state.sent.push(['show', id]); },
  };
  return { ...jest.requireActual('expo'), state, requireOptionalNativeModule: () => module };
});

import { LeaderboardButton } from '../components/LeaderboardButton';
import { getDailyNumber } from '../dailyVault';
import { LEADERBOARDS, prepareGameCenter, syncGameCenter } from '../gameCenter';

const { state } = jest.requireMock('expo');
beforeEach(() => { mockStore = {}; Object.assign(state, { isSignedIn: true, isBroken: false, sent: [] }); });

it('sends the saved records and the achievements they earned', async () => {
  const today = getDailyNumber();
  mockStore = {
    stat_maxCombo: '61', stat_best_run_cash: '1234.5', vault_defeated_bosses: '["boss_quantum"]',
    daily_vault_run: JSON.stringify({ day: today, marks: 'hpdx', isDone: true }),
    daily_vault_history: JSON.stringify({ [today - 1]: 30 }),
  };
  await syncGameCenter();
  expect(state.sent).toEqual([
    ['tapheist.best_combo', 61], ['tapheist.best_heist', 1234], ['tapheist.daily_vault', 450],
    ['tapheist.combo_25', 'tapheist.combo_50', 'tapheist.boss_quantum', 'tapheist.daily_cracked'],
  ]);
});

it("keeps yesterday's vault out of today's list, and sends nothing for a new player", async () => {
  mockStore = { daily_vault_run: JSON.stringify({ day: getDailyNumber() - 1, marks: 'hh', isDone: true }) };
  await syncGameCenter();
  expect(state.sent).toEqual([]);
});

it('stays quiet when signed out or offline, and lets a new player play first', async () => {
  mockStore = { stat_maxCombo: '30' };
  await prepareGameCenter();
  expect(state.sent).toEqual([]);
  state.isBroken = true;
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await syncGameCenter();
  state.isBroken = false;
  state.isSignedIn = false;
  await syncGameCenter();
  expect(state.sent).toEqual([['tapheist.combo_25']]);
});

it('opens the list, or says how to turn Game Center on', async () => {
  await render(<LeaderboardButton label="Compare with others" leaderboardId={LEADERBOARDS.daily} />);
  const press = () => act(async () => { fireEvent.press(screen.getByText('Compare with others')); });
  await press();
  expect(state.sent).toEqual([['show', 'tapheist.daily_vault']]);
  state.isSignedIn = false;
  await press();
  expect(screen.getByText(/turn on Game Center/)).toBeTruthy();
});
