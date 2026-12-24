import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import BossesScreen from '../app/bosses'
import * as SecureStore from 'expo-secure-store';

// העדכון הקריטי: דימוי מחזור חיים תקין בעזרת React.useEffect
jest.mock('expo-router', () => {
  const actualReact = jest.requireActual('react');
  return {
    useRouter: () => ({ replace: jest.fn(), back: jest.fn() }),
    useFocusEffect: jest.fn((cb) => actualReact.useEffect(cb, [])),
  };
});

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

jest.mock('../sound', () => ({ playSound: () => {}, playHit: () => {}, resumeMusic: () => {}, getSoundSettings: () => ({ sound: true, music: true }), setSoundSetting: () => {} }));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
}));

// Mock Boss Data
jest.mock('../gamedata', () => ({
  BOSSES: [
    { 
      id: 'boss_1', 
      name: 'FIRST BOSS', 
      unlockCost: 0, 
      unlockCurrency: 'cash',
      targetHits: 10, 
      rewardCash: 10000,
      rewardDiamonds: 10,
      themeColor: '#FF0000' 
    },
    { 
      id: 'boss_2', 
      name: 'SECOND BOSS', 
      unlockCost: 0, 
      unlockCurrency: 'cash',
      targetHits: 20, 
      rewardCash: 20000,
      rewardDiamonds: 20,
      themeColor: '#00FF00' 
    },
  ],
}));

describe('BossesScreen - Linear Progression', () => {
  it('renders second boss as CLASSIFIED if first boss is not defeated', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('0'); // Bank
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('0'); // Diamonds
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('[]'); // Unlocked Bosses
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('[]'); // Defeated Bosses

    const { getByText, queryByText } = await render(<BossesScreen />);

    await waitFor(() => {
      expect(getByText('First Boss')).toBeTruthy();
      expect(queryByText('Second Boss')).toBeNull();
      expect(getByText('Beat First Boss first')).toBeTruthy();
    });
  });

  it('reveals second boss once first boss is defeated', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('0'); 
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('0'); 
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('["boss_1"]'); 
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValueOnce('["boss_1"]'); // boss_1 is defeated

    const { getByText, queryByText } = await render(<BossesScreen />);

    await waitFor(() => {
      expect(getByText('First Boss')).toBeTruthy();
      expect(getByText('Beaten')).toBeTruthy();
      expect(getByText('Second Boss')).toBeTruthy();
      expect(queryByText('Beat First Boss first')).toBeNull();
    });
  });
});