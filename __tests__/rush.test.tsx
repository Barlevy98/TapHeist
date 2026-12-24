import React from 'react';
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
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('../sound', () => ({ playSound: () => {}, playHit: () => {}, setMusicLevel: () => {} }));
// The pointer always reads 0 degrees here: a target at -5 is a normal hit, one at 180 is a miss.
let mockAngle = -5;
jest.mock('../goldRush', () => ({
  ...jest.requireActual('../goldRush'),
  getRushTarget: () => ({ angle: mockAngle, zone: 45, direction: 1, turnMs: 1000 }),
}));

import RushScreen from '../app/rush';
const { getRushCash, getRushLevel, getRushTarget } = jest.requireActual('../goldRush');

const settle = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const tap = () => act(async () => { fireEvent(screen.getByTestId('rush-touch-area'), 'pressIn'); });
const open = async () => {
  mockAngle = -5;
  mockStore = { vault_bank: '1000' };
  await renderRouter({ index: RushScreen }, { initialUrl: '/' });
  await settle(100);
};

it('pays more for a streak, and saves the cash once when the time is up', async () => {
  await open();
  for (let i = 0; i < 11; i++) await tap();
  expect(screen.getByText('$300')).toBeTruthy(); // ten hits of $25 and one of $50
  await settle(31000);
  expect(screen.getByText('Time is up!')).toBeTruthy();
  expect(mockStore.vault_bank).toBe('1300');
  await tap();
  await settle(5000);
  expect(mockStore.vault_bank).toBe('1300');
});

it('takes three seconds for a miss, and goes on', async () => {
  await open();
  mockAngle = 180;
  await tap(); // a hit, and the next target is out of reach
  await tap();
  await tap();
  await settle(1000); // the clock starts 0.7 seconds after the screen opens
  expect(screen.getByText('$25')).toBeTruthy();
  expect(screen.getByText('24 seconds')).toBeTruthy();
  await settle(25000);
  expect(mockStore.vault_bank).toBe('1025');
});

it('keeps every target ahead of the pointer and possible to hit', () => {
  for (let hits = 0; hits < 60; hits++) {
    const pointer = (hits * 47) % 360;
    const { angle, zone, direction, turnMs } = getRushTarget(pointer, hits);
    const ahead = ((((angle + zone / 2 - pointer) * direction) % 360) + 360) % 360;
    expect(ahead).toBeGreaterThanOrEqual(89);
    expect(ahead).toBeLessThanOrEqual(221);
    expect((zone / 360) * turnMs).toBeGreaterThanOrEqual(120);
  }
  expect([0, 9, 10, 20, 90].map(getRushLevel)).toEqual([1, 1, 2, 3, 3]);
  expect(getRushCash(10, 2, true)).toBe(150);
});
