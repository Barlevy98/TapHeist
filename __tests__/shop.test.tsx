import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PointerThumb } from '../components/Pointer';
import { SKINS } from '../gamedata';

let mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore[key] = value; },
}));
jest.mock('expo-haptics', () => ({
  impactAsync: async () => {}, notificationAsync: async () => {},
  ImpactFeedbackStyle: {}, NotificationFeedbackType: {},
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: () => {} }),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('../sound', () => ({ playSound: () => {}, playHit: () => {}, resumeMusic: () => {}, getSoundSettings: () => ({ sound: true, music: true }), setSoundSetting: () => {} }));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('react-native-google-mobile-ads', () => ({
  RewardedAd: { createForAdRequest: () => ({ loaded: false, addAdEventListener: () => () => {} }) },
  RewardedAdEventType: {}, AdEventType: {}, TestIds: {},
}));
jest.mock('../ads', () => ({ loadAd: () => {} }));
jest.mock('../adRetry', () => ({ retryAdLoads: () => () => {} }));

import ShopScreen from '../app/shop';

const press = (element: any) => act(async () => { fireEvent.press(element); });
const openShop = async (saved: Record<string, string>) => {
  mockStore = { ...saved };
  await render(<ShopScreen />);
  await act(async () => {});
};

it('gives every pointer its own shape, not only its own color', async () => {
  const shapes = new Set<string>();
  for (const skin of SKINS) {
    const { toJSON, unmount } = await render(<PointerThumb skin={{ ...skin, color: '#FF0000', accent: '#00FF00' }} />);
    shapes.add(JSON.stringify(toJSON()));
    await unmount();
  }
  expect(shapes.size).toBe(SKINS.length);
});

it('shows a pointer before buying, then takes the price once and equips it', async () => {
  await openShop({ vault_bank: '1400' });
  await press(screen.getByLabelText('Cyber Cyan'));
  expect(mockStore.vault_bank).toBe('1400');

  await press(screen.getByText('Buy $1,000'));
  expect(mockStore.vault_bank).toBe('400');
  expect(JSON.parse(mockStore.vault_unlocked_skins)).toEqual(['white', 'cyan']);
  expect(mockStore.vault_equipped_skin).toBe('cyan');
  expect(screen.queryByText('Buy $1,000')).toBeNull();
});

it('does not sell what the player cannot afford', async () => {
  await openShop({ vault_diamonds: '10' });
  await press(screen.getByLabelText('God Mode'));
  expect(screen.getByText('49,990 more to go')).toBeTruthy();
  await press(screen.getByText('Buy 50,000'));
  expect(mockStore).toEqual({ vault_diamonds: '10' });
});

it('keeps earlier purchases and lets the player equip them', async () => {
  await openShop({ vault_unlocked_skins: '["white","ruby"]', vault_defeated_bosses: '["boss_quantum"]' });
  await press(screen.getByLabelText('Blood Ruby'));
  await press(screen.getByText('Equip'));
  expect(mockStore.vault_equipped_skin).toBe('ruby');
  await press(screen.getByLabelText('Quantum Arc'));
  await press(screen.getByText('Equip'));
  expect(mockStore.vault_equipped_skin).toBe('trophy_quantum');
  await press(screen.getByLabelText('Red Eye'));
  expect(screen.getByText('Beat The Mainframe to win it')).toBeTruthy();
});

it('sells a world and a power-up', async () => {
  await openShop({ vault_bank: '3000', vault_diamonds: '40', has_seen_powerup_tutorial: 'true' });
  await press(screen.getByText('Worlds'));
  await press(screen.getByLabelText('Retro Arcade'));
  await press(screen.getByText('Buy $3,000'));
  expect(mockStore.vault_equipped_world).toBe('retro');

  await press(screen.getByText('Power-ups'));
  await press(screen.getAllByText('Max')[2]);
  await press(screen.getByText('Buy 30'));
  expect(mockStore.vault_diamonds).toBe('10');
  expect(mockStore.inv_precision_focus).toBe('2');
});
