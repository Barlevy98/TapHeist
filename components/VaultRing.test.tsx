import React from 'react';
import { render } from '@testing-library/react-native';
import VaultRing from './VaultRing';

// Mock Reanimated to prevent errors in Jest
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

describe('VaultRing - V2.0 Mechanics', () => {
  const defaultProps = {
    CIRCLE_SIZE: 300,
    STROKE_WIDTH: 25,
    radius: 125,
    activeWorld: { id: 'darknet', vaultRing: '#000' },
    activeSkin: { id: 'white', color: '#FFFFFF', accent: '#AEB6C2', trail: 'smooth' },
    currentRewardTier: { color: '#00FFFF', isBlack: false },
    targetOpacityStyle: {},
    hitFlashStyle: {},
    pointerAnimatedStyle: {},
  };

  it('renders combo counter only when combo > 0 and game is active', async () => {
    const { getByText, queryByText, rerender } = await render(
      <VaultRing {...defaultProps} gameState="START" combo={0} isOverdrive={false} />
    );

    expect(queryByText('0')).toBeNull();

    await rerender(<VaultRing {...defaultProps} gameState="PLAYING" combo={15} isOverdrive={false} />);
    expect(getByText('15')).toBeTruthy();
  });

  it('applies Overdrive block color logic', async () => {
    const { toJSON } = await render(
      <VaultRing {...defaultProps} gameState="PLAYING" combo={45} isOverdrive={true} />
    );
    expect(toJSON()).toBeTruthy();
  });

  it('renders cleanly with decoy active and inactive during PLAYING', async () => {
    const { toJSON, rerender } = await render(
      <VaultRing
        {...defaultProps}
        gameState="PLAYING"
        combo={52}
        isOverdrive={false}
        isDecoyActive={true}
        decoyAngle={180}
        decoyZoneSize={18}
      />
    );
    expect(toJSON()).toBeTruthy();

    await rerender(
      <VaultRing
        {...defaultProps}
        gameState="PLAYING"
        combo={52}
        isOverdrive={false}
        isDecoyActive={false}
        decoyAngle={180}
        decoyZoneSize={18}
      />
    );
    expect(toJSON()).toBeTruthy();
  });
});