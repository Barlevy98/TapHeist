import React from 'react';
import { Share } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

let mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore[key] = value; },
}));
jest.mock('expo-haptics', () => ({
  impactAsync: async () => {}, notificationAsync: async () => {},
  ImpactFeedbackStyle: {}, NotificationFeedbackType: {},
}));
jest.mock('react-native-view-shot', () => ({ captureRef: async () => 'file:///daily.png' }));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('../sound', () => ({ playSound: () => {}, playHit: () => {}, setMusicLevel: () => {} }));
// The pointer always reads 0 degrees here, so a target around 0 is a perfect hit and one at 180 is a miss.
let mockMissAt = 99;
jest.mock('../dailyVault', () => {
  const real = jest.requireActual('../dailyVault');
  return {
    ...real,
    getDailyVault: (day: number) => {
      const vault = real.getDailyVault(day);
      return { ...vault, targets: vault.targets.map((t: any, i: number) => ({ ...t, zone: 40, isDiamond: i === 1, angle: i === mockMissAt ? 180 : -20 })) };
    },
  };
});

import DailyScreen from '../app/daily';
import { getDailyNumber } from '../dailyVault';

const settle = (ms = 40) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const open = async (saved: Record<string, string> = {}) => {
  mockStore = { vault_bank: '1000', ...saved };
  await renderRouter({ index: DailyScreen }, { initialUrl: '/' });
  await settle(100);
};
const press = async (text: string) => { await act(async () => { fireEvent.press(screen.getByText(text)); }); await settle(); };
const tap = async () => { await act(async () => { fireEvent(screen.getByTestId('daily-touch-area'), 'pressIn'); }); await settle(20); };

it('gives one try, pays it and shares it with a link', async () => {
  mockMissAt = 3;
  await open();
  await press('Start');
  await tap();
  await tap();
  expect(screen.getByText('2 / 30')).toBeTruthy();
  await tap();
  await tap(); // the miss
  expect(screen.getByText('Vault locked')).toBeTruthy();
  await settle(1500);
  expect(screen.getByText('500 points')).toBeTruthy();
  expect(mockStore.vault_bank).toBe('1500');
  expect(mockStore.vault_diamonds).toBe('1');
  expect(screen.getByText('1 day in a row')).toBeTruthy();
  expect(screen.queryByText('Start')).toBeNull();

  const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as any);
  await press('Share result');
  expect(share).toHaveBeenCalledWith({
    url: 'file:///daily.png',
    message: `Tap Heist Daily #${getDailyNumber()}\n🟨💎🟨💥\n3 of 30 hits, 500 points\nhttps://apps.apple.com/app/id6771778269`,
  });
});

it('opens the vault after 30 hits', async () => {
  mockMissAt = 99;
  await open();
  await press('Start');
  for (let i = 0; i < 31; i++) await tap(); // one tap too many changes nothing
  expect(screen.getByText('Vault cracked!')).toBeTruthy();
  await settle(2000);
  expect(screen.getByText('5,550 points')).toBeTruthy();
  expect(mockStore.vault_diamonds).toBe('21');
});

it('shows the result again after the app was closed in the middle', async () => {
  await open({ daily_vault_run: JSON.stringify({ day: getDailyNumber(), marks: 'hh', isDone: false }) });
  expect(screen.getByText('200 points')).toBeTruthy();
  expect(mockStore.vault_bank).toBe('1200');
});
