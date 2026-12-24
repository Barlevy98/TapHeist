import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

let mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore[key] = value; },
  deleteItemAsync: async (key: string) => { delete mockStore[key]; },
}));
jest.mock('expo-haptics', () => ({
  impactAsync: async () => {}, notificationAsync: async () => {},
  ImpactFeedbackStyle: {}, NotificationFeedbackType: {},
}));
jest.mock('expo-store-review', () => ({}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: () => {}, push: () => {}, dismissTo: () => {} }),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('../sound', () => ({ playSound: () => {}, playHit: () => {}, resumeMusic: () => {}, getSoundSettings: () => ({ sound: true, music: true }), setSoundSetting: () => {} }));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

import BossesScreen from '../app/bosses';
import MissionsScreen from '../app/missions';
import SettingsScreen from '../app/settings';
import SkillsScreen from '../app/skills';
import StatsScreen from '../app/stats';

const press = (element: any) => act(async () => { fireEvent.press(element); });
const open = async (element: React.JSX.Element, saved: Record<string, string>) => {
  mockStore = { ...saved };
  await render(element);
  await act(async () => {});
};

it('upgrades a skill once and takes its price', async () => {
  await open(<SkillsScreen />, { vault_bank: '30000' });
  await press(screen.getByText('Upgrade $25,000'));
  expect(mockStore.vault_bank).toBe('5000');
  expect(screen.getByText('Level 1 of 5')).toBeTruthy();
  await press(screen.getByText('Upgrade $75,000'));
  expect(mockStore.vault_bank).toBe('5000');
});

it('unlocks a boss only with enough money', async () => {
  await open(<BossesScreen />, { vault_bank: '49999' });
  await press(screen.getByText('Unlock $50,000'));
  expect(mockStore).toEqual({ vault_bank: '49999' });
  expect(screen.getByText('$1 more to go')).toBeTruthy();
});

it('shows missions that are ready first and pays each one once', async () => {
  await open(<MissionsScreen />, { stat_maxCombo: '5', vault_bank: '100' });
  await press(screen.getByText('Claim'));
  expect(mockStore.vault_bank).toBe('600');
  expect(JSON.parse(mockStore.vault_claimed_missions)).toEqual(['m_easy_1']);
  expect(screen.queryByText('Claim')).toBeNull();
});

it('shows the way to the next rank', async () => {
  await open(<StatsScreen />, { stat_total_heists: '3', stat_maxCombo: '4' });
  expect(screen.getByText('Script Kiddie')).toBeTruthy();
  expect(screen.getByText('3 / 5')).toBeTruthy();
  expect(screen.getByText('4 / 8')).toBeTruthy();
});

it('deletes the data only after the second confirmation', async () => {
  await open(<SettingsScreen />, { vault_bank: '100' });
  await press(screen.getByText('Factory Reset'));
  await press(screen.getByText('Cancel'));
  expect(mockStore.vault_bank).toBe('100');
  await press(screen.getByText('Factory Reset'));
  await press(screen.getAllByText('Delete everything').pop());
  expect(mockStore.vault_bank).toBeUndefined();
});
