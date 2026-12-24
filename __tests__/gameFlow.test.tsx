import React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Share, Text } from 'react-native';
import { Stack, router } from 'expo-router';

// Runs the real screens. Only native modules and the random target choice are replaced.
let mockStore: Record<string, string> = {};
let mockAngle = 0;
let mockTricks = false;
let mockSpecial: string | null = null;
let mockDiamond = false;
let mockChange: string | null = null;
const mockHaptics = jest.fn();
const mockReview = jest.fn();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore[key] ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore[key] = value; },
  deleteItemAsync: async (key: string) => { delete mockStore[key]; },
}));
jest.mock('expo-haptics', () => ({
  impactAsync: async (style: string) => mockHaptics(style),
  notificationAsync: async (type: string) => mockHaptics(type),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Error: 'error', Warning: 'warning' },
}));
jest.mock('react-native-view-shot', () => ({ captureRef: async () => 'file:///heist.png' }));
jest.mock('expo-store-review', () => ({ hasAction: async () => true, requestReview: async () => mockReview() }));
jest.mock('../sound', () => {
  const played: string[] = [];
  return {
    played,
    playSound: (name: string) => played.push(name),
    playHit: (combo: number) => played.push(`hit ${combo}`),
    setMusicLevel: (level: number) => played.push(`music ${level}`),
    pauseMusic: () => played.push('pause music'), resumeMusic: () => played.push('resume music'),
    getSoundSettings: () => ({ sound: true, music: true }), setSoundSetting: () => {},
  };
});
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('react-native-google-mobile-ads', () => {
  const mockAds: any = { order: [] };
  const make = (kind: string) => ({
    createForAdRequest: () => {
      const listeners: Record<string, () => void> = {};
      const ad = {
        loaded: false,
        load: jest.fn(() => { mockAds.order.push('load'); }),
        show: jest.fn(async () => {}),
        addAdEventListener: (type: string, cb: () => void) => { listeners[type] = cb; return () => {}; },
        addAdEventsListener: () => () => {},
        emit: (type: string) => listeners[type]?.(),
      };
      mockAds[kind] ??= ad;
      return ad;
    },
  });
  return {
    __esModule: true,
    mockAds,
    default: () => ({
      setRequestConfiguration: async (config: any) => { mockAds.config = config; mockAds.order.push('config'); },
      initialize: async () => {},
    }),
    RewardedAd: make('rewarded'), InterstitialAd: make('interstitial'), MaxAdContentRating: { G: 'G' },
    RewardedAdEventType: { LOADED: 'rewarded_loaded', EARNED_REWARD: 'earned' },
    AdEventType: { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error' }, TestIds: {},
  };
});
// The pointer always reads 0 degrees here: a target at 0 is a hit, a target at 180 is a miss.
jest.mock('../targetPicker', () => ({
  pickTargetAngle: () => mockAngle, pickIsDiamond: () => mockDiamond,
  pickBossTrick: (chance: number) => mockTricks && chance > 0, pickJumpLead: () => 180,
  pickSpecial: () => mockSpecial, pickFirewallChange: () => mockChange }));

import GameScreen from '../app/index';
import BossesScreen from '../app/bosses';
import SettingsScreen from '../app/settings';
import { setHapticsEnabledCache, todayKey } from '../gameHelpers';

const mockPlayed: string[] = jest.requireMock('../sound').played;

const { mockAds } = jest.requireMock('react-native-google-mobile-ads');

// renderRouter turns on fake timers.
const settle = async (ms = 40) => {
  await act(async () => { await jest.advanceTimersByTimeAsync(ms); });
};

const start = async (saved: Record<string, string> = {}) => {
  mockAngle = 0;
  mockTricks = false;
  mockSpecial = null;
  mockDiamond = false;
  mockReview.mockClear();
  mockChange = null;
  mockStore = {
    has_seen_tutorial: 'true', has_seen_core_tutorial: 'true', has_seen_risk_tutorial: 'true',
    has_seen_mine_tutorial: 'true',
    last_daily_claim_date: todayKey(),
    vault_bank: '1000', stat_total_heists: '5', ...saved,
  };
  await renderRouter(
    { _layout: () => <Stack />, index: GameScreen, bosses: BossesScreen, settings: SettingsScreen, rush: () => <Text>rush screen</Text> },
    { initialUrl: '/' }
  );
  await settle(100);
};

const tap = async () => {
  await act(async () => { fireEvent(screen.getByTestId('vault-touch-area'), 'pressIn'); });
  await settle(20);
};
const press = async (text: string | RegExp) => {
  const button = screen.getByText(text);
  await act(async () => { fireEvent.press(button); });
  await settle();
};
const playTo = async (combo: number) => {
  await tap();
  while (!screen.queryByText(String(combo))) {
    if (screen.queryByText(/RISK IT/)) await press(/RISK IT/);
    else await tap();
  }
};
const missNext = async () => { mockAngle = 180; await tap(); await tap(); };

afterEach(() => jest.restoreAllMocks());

describe('cash out', () => {
  const reachRisk = async () => { await tap(); for (let i = 0; i < 10; i++) await tap(); };

  it('pays once when pressed twice', async () => {
    await start();
    await reachRisk();
    const button = screen.getByText(/CASH OUT/);
    await act(async () => { fireEvent.press(button); fireEvent.press(button); });
    await settle();
    expect(mockStore.vault_bank).toBe('1250');
    expect(mockStore.stat_total_heists).toBe('6');
  });

  it('ignores RISK IT once CASH OUT was pressed', async () => {
    await start();
    await reachRisk();
    const cashOut = screen.getByText(/CASH OUT/);
    const riskIt = screen.getByText(/RISK IT/);
    await act(async () => { fireEvent.press(cashOut); fireEvent.press(riskIt); });
    await settle();
    expect(screen.getByText('VAULT OPEN')).toBeTruthy();
    expect(mockStore.vault_bank).toBe('1250');
  });
});

describe('open vault', () => {
  const cashOut = async () => {
    await tap();
    for (let i = 0; i < 10; i++) await tap();
    await press(/CASH OUT/);
  };

  it('counts up to exactly what was banked', async () => {
    await start();
    await cashOut();
    await settle(2000);
    expect(screen.getByText('$250')).toBeTruthy();
    expect(mockStore.vault_bank).toBe('1250');
  });

  it('is skipped by the first tap, and the second tap starts the next heist', async () => {
    await start();
    await cashOut();
    await tap();
    expect(screen.getByText('VAULT OPEN')).toBeTruthy();
    expect(screen.getByText('$250')).toBeTruthy();
    await tap();
    expect(screen.queryByText('VAULT OPEN')).toBeNull();
    expect(screen.getByText('Arsenal')).toBeTruthy();
  });

  it('shares a picture of it', async () => {
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as any);
    await start();
    await cashOut();
    await press('Share this heist');
    await settle(200);
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: 'file:///heist.png', message: expect.stringContaining('$250') }));
    expect(screen.getByText('NEXT HEIST')).toBeTruthy();
  });
});

describe('ads', () => {
  it('asks for ads only after the child-safe settings are in place', async () => {
    await start();
    expect(mockAds.order[0]).toBe('config');
    expect(mockAds.order).toContain('load');
    expect(mockAds.config).toEqual({ maxAdContentRating: 'G', tagForChildDirectedTreatment: true });
  });

  it('shows a full-screen ad only on the way to the next heist, which then starts by itself', async () => {
    await start({ stat_total_heists: '10' });
    await act(async () => { mockAds.interstitial.emit('loaded'); });
    for (let i = 0; i < 5; i++) {
      mockAngle = 0;
      await tap();
      await missNext();
      expect(mockAds.interstitial.show).not.toHaveBeenCalled();
      if (i < 4) await press('Menu');
    }
    mockAngle = 0;
    await press('RETRY');
    expect(mockAds.interstitial.show).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Arsenal')).toBeNull();
    expect(mockPlayed.pop()).toBe('pause music');
    await act(async () => { mockAds.interstitial.emit('closed'); });
    await settle();
    expect(mockPlayed).toContain('resume music');
    expect(screen.getByText('Arsenal')).toBeTruthy();
  });
});

describe('sound', () => {
  it('plays a sound for every step of a heist', async () => {
    await start();
    mockPlayed.length = 0;
    await tap();
    for (let i = 0; i < 10; i++) await tap();
    await press(/RISK IT/);
    await missNext();
    expect(mockPlayed.filter((name) => !name.startsWith('music'))).toEqual([
      ...Array.from({ length: 10 }, (_, i) => `hit ${i + 1}`), 'risk', 'riskit', 'hit 11', 'miss',
    ]);
  });
});

describe('home', () => {
  it('shows how far the next unlock is', async () => {
    await start({ vault_bank: '100', vault_unlocked_skins: '["white"]' });
    expect(screen.getByText('Next: Neon Pink')).toBeTruthy();
    expect(screen.getByText('$250 to go')).toBeTruthy();
  });
});

describe('perfect hits', () => {
  it('pay half more in the middle of the target', async () => {
    await start();
    await tap();
    mockAngle = -22.5; // the pointer at 0 is now the middle of the next target
    await tap(); // $25
    expect(screen.queryByText('PERFECT')).toBeNull();
    await tap(); // $25 and half of it
    expect(screen.getByText('PERFECT')).toBeTruthy();
    expect(screen.getByText('$62')).toBeTruthy();
    expect(mockPlayed).toContain('perfect');
  });
});

describe('first heist', () => {
  const fresh = { has_seen_core_tutorial: '', stat_total_heists: '0', last_daily_claim_date: '' };

  it('starts at once, explains on the way and forgives misses until the first choice', async () => {
    await start(fresh);
    expect(screen.queryByText('Daily bonus')).toBeNull();
    await press('START HEIST');
    expect(screen.getByText('Tap when the pointer is on green')).toBeTruthy();
    await tap();
    mockAngle = 180;
    await tap(); // a hit that puts the next target out of reach
    await tap();
    expect(screen.getByText('Missed! Try again')).toBeTruthy();
    expect(screen.queryByText('RETRY')).toBeNull();
    expect(screen.getByText('$50')).toBeTruthy();
  });

  it('explains diamonds only after the first few hits', async () => {
    await start({ ...fresh, has_seen_tutorial: '' });
    mockDiamond = true;
    await tap();
    for (let i = 0; i < 3; i++) await tap();
    expect(screen.queryByText('Diamond target')).toBeNull();
    await tap();
    expect(screen.getByText('Diamond target')).toBeTruthy();
  });

  it('is over after the first cash out, and the next goal is shown', async () => {
    await start({ ...fresh, vault_bank: '0' });
    await tap();
    for (let i = 0; i < 10; i++) await tap();
    await press(/CASH OUT/);
    expect(mockStore.has_seen_core_tutorial).toBe('true');
    expect(screen.getByText('Buy Neon Pink')).toBeTruthy(); // the first pointer, after one heist
  });

  it('shows how much is missing for the next goal after a loss', async () => {
    await start({ vault_bank: '0' });
    await tap();
    await missNext();
    expect(screen.getByText(/^Neon Pink: \$\d+ to go$/)).toBeTruthy();
  });
});

describe('bank half', () => {
  it('puts half in the bank once, keeps the multiplier, and survives a miss', async () => {
    await start({ vault_bank: '0', stat_total_heists: '2500' });
    await tap();
    for (let i = 0; i < 10; i++) await tap();
    expect(screen.queryByText(/^Bank/)).toBeNull(); // not at the first choice
    await press(/RISK IT/);
    for (let i = 0; i < 10; i++) await tap();
    const button = screen.getByText(/^Bank .* and stay at x2$/);
    await act(async () => { fireEvent.press(button); fireEvent.press(button); });
    await settle();
    const half = Number(mockStore.vault_bank);
    expect(half).toBe(375); // of 10 hits at $25 and 10 at $50
    expect(screen.getByText('x2')).toBeTruthy();
    await missNext();
    const kept = Number(mockStore.vault_bank);
    expect(kept).toBe(481); // and a quarter of the $425 still in play
    expect(screen.getByText(`You keep $${kept.toLocaleString()} of your loot`)).toBeTruthy();
    expect(mockStore.stat_best_run_cash).toBe(String(kept));
  });
});

describe('change cue', () => {
  it('is on the ring one hit before the pointer reverses, and gone after it', async () => {
    await start();
    await playTo(3);
    expect(screen.queryAllByTestId('cue-reverse')).toHaveLength(0);
    await tap();
    expect(screen.queryAllByTestId('cue-reverse').length).toBeGreaterThan(0);
    await tap();
    expect(screen.queryAllByTestId('cue-reverse')).toHaveLength(0);
  });
});

describe('rating window', () => {
  const beatBest = async (saved: Record<string, string>) => {
    await start({ stat_maxCombo: '12', stat_total_heists: '11', stat_sessions: '3', ...saved });
    await tap();
    for (let i = 0; i < 10; i++) await tap();
    await press(/RISK IT/);
    for (let i = 0; i < 10; i++) await tap();
    await press(/CASH OUT/);
    await settle(1800);
  };

  it('comes after a new best combo, from the third session', async () => {
    await beatBest({ stat_total_heists: '30' });
    expect(mockReview).toHaveBeenCalledTimes(1);
  });

  it('stays away in the first sessions, soon after the last time, and together with a new rank', async () => {
    await beatBest({ stat_total_heists: '30', stat_sessions: '2' });
    await beatBest({ stat_total_heists: '30', last_review_ask: String(Date.now()) });
    await beatBest({}); // 20 in a row is a new rank here
    expect(mockReview).not.toHaveBeenCalled();
  });
});

describe('power-ups', () => {
  it('work once per heist, so shields cannot buy an endless run', async () => {
    await start({ inv_smart_shield: '3' });
    await tap();
    await tap();
    const useShield = async () => {
      await press('Arsenal');
      await act(async () => { fireEvent.press(screen.getByLabelText('Smart Shield')); });
      await settle();
    };
    await useShield();
    expect(mockStore.inv_smart_shield).toBe('2');
    mockAngle = 180;
    await tap(); // this hit moves the target away from the pointer
    await tap(); // the shield takes the miss
    expect(screen.queryByText('RETRY')).toBeNull();
    await useShield();
    expect(mockStore.inv_smart_shield).toBe('2');
  });
});

describe('speed of the pointer', () => {
  const lastTurnMs = (spy: jest.SpyInstance) =>
    spy.mock.calls.filter(([to, config]) => Math.abs(to) >= 360 && config?.duration).pop()?.[1].duration;

  it('comes back when Time Freeze ends, without another tap', async () => {
    const spy = jest.spyOn(require('react-native-reanimated'), 'withTiming');
    await start({ inv_time_freeze: '1' });
    await tap();
    await settle();
    expect(lastTurnMs(spy)).toBe(2000);
    await press('Arsenal');
    await act(async () => { fireEvent.press(screen.getByLabelText('Time Freeze')); });
    await settle();
    expect(lastTurnMs(spy)).toBe(5000);
    await settle(3100);
    expect(lastTurnMs(spy)).toBe(2000);
  });

  it('is higher from the first turn of a Firewall heist', async () => {
    const spy = jest.spyOn(require('react-native-reanimated'), 'withTiming');
    await start({ stat_games_firewall: '9' });
    mockSpecial = 'firewall';
    await press('START HEIST');
    await press('TAKE IT');
    expect(lastTurnMs(spy)).toBe(1600);
  });
});

describe('firewall', () => {
  it('asks first, pays what it says and shows each change one hit ahead', async () => {
    await start({ stat_games_firewall: '9' });
    mockSpecial = 'firewall';
    await press('START HEIST');
    expect(screen.getByText('Firewall heist')).toBeTruthy();
    expect(mockStore.stat_games_firewall).toBe('0');
    await press('TAKE IT');
    mockChange = 'fast';
    await tap();
    expect(screen.getByText('$100')).toBeTruthy();
    expect(screen.getByText('Faster next')).toBeTruthy();
    mockChange = null;
    await tap();
    expect(screen.queryByText('Faster next')).toBeNull();
  });

  it('sometimes offers Gold Rush instead, on its own screen', async () => {
    await start({ stat_games_firewall: '9' });
    mockSpecial = 'rush';
    await press('START HEIST');
    expect(screen.getByText('Gold Rush')).toBeTruthy();
    await press('TAKE IT');
    expect(screen.getByText('rush screen')).toBeTruthy();
  });

  it('can be refused', async () => {
    await start({ stat_games_firewall: '9' });
    mockSpecial = 'firewall';
    await press('START HEIST');
    await press('Play a normal heist');
    await tap();
    expect(screen.getByText('$25')).toBeTruthy();
  });

  it('is not offered in the first heists', async () => {
    await start({ stat_games_firewall: '3' });
    mockSpecial = 'firewall';
    await press('START HEIST');
    expect(screen.queryByText('Firewall heist')).toBeNull();
  });
});

it('never vibrates when vibration is off', async () => {
  await start({ settings_haptics_enabled: 'false', pending_boss_battle: 'boss_mainframe' });
  await act(async () => { setHapticsEnabledCache(false); });
  mockHaptics.mockClear();
  for (let i = 0; i < 20; i++) await tap();
  expect(screen.getByText('The Mainframe beaten')).toBeTruthy();
  expect(mockHaptics).not.toHaveBeenCalled();
  setHapticsEnabledCache(true);
});

describe('boss fights', () => {
  const boss = { pending_boss_battle: 'boss_mainframe', stat_maxCombo: '12', stat_total_heists: '10' };
  const win = async () => { for (let i = 0; i < 20; i++) await tap(); };

  it('applies the starting multiplier once, banks what it shows and rewards the new rank', async () => {
    await start({ ...boss, vault_player_skills: JSON.stringify({ base_multiplier: 3 }) });
    await win();
    // 19 paid hits of 25 x 8, plus the prize exactly as the boss screen shows it
    expect(mockStore.vault_bank).toBe(String(1000 + 19 * 200 + 20000));
    expect(screen.getByText(`$${(19 * 200 + 20000).toLocaleString()}`)).toBeTruthy();
    await settle(1800);
    expect(screen.getByText('New rank')).toBeTruthy();
    expect(mockStore.vault_diamonds).toBe('65'); // 40 for the boss, 25 for WHITE HAT
  });

  it('pays a tenth on a rematch, once a day', async () => {
    await start({ ...boss, stat_maxCombo: '20', vault_defeated_bosses: '["boss_mainframe"]' });
    await win();
    expect(mockStore.vault_bank).toBe(String(1000 + 19 * 25 + 2000));
    expect(mockStore.vault_diamonds).toBe('4');
    expect(JSON.parse(mockStore.vault_boss_prize_days)).toEqual({ boss_mainframe: todayKey() });
  });

  it('pays only for the hits in a second rematch on the same day', async () => {
    const paid = JSON.stringify({ boss_mainframe: todayKey() });
    await start({ ...boss, stat_maxCombo: '20', vault_defeated_bosses: '["boss_mainframe"]', vault_boss_prize_days: paid });
    await win();
    expect(mockStore.vault_bank).toBe(String(1000 + 19 * 25));
    expect(mockStore.vault_diamonds ?? '0').toBe('0');
  });

  it('keeps the win screen when the player taps once more', async () => {
    await start(boss);
    await win();
    await act(async () => { fireEvent(screen.getByTestId('vault-touch-area'), 'pressIn'); });
    await settle();
    expect(screen.getByText('The Mainframe beaten')).toBeTruthy();
  });

  it('takes a life and the phase progress on a miss, and the fight on the third', async () => {
    await start(boss);
    expect(screen.getByText('Arsenal')).toBeTruthy();
    for (let i = 0; i < 9; i++) await tap();
    expect(screen.getByText('11 hits left')).toBeTruthy();
    expect(screen.getByText('Phase 2 of 3')).toBeTruthy();
    await missNext(); // one hit, then a miss: back to the start of phase 2
    expect(screen.getByText('13 hits left')).toBeTruthy();
    expect(screen.getByLabelText('2 lives left')).toBeTruthy();
    await tap();
    await tap();
    expect(screen.getByText(/THE MAINFRAME: phase 2 of 3, 13 hits left/)).toBeTruthy();
    mockAngle = 0;
    await press('RETRY');
    expect(screen.getByText('20 hits left')).toBeTruthy();
    expect(screen.getByLabelText('3 lives left')).toBeTruthy();
  });

  it('needs two hits on steel targets of The Mainframe', async () => {
    await start(boss);
    mockTricks = true;
    for (let i = 0; i < 7; i++) await tap();
    expect(screen.getByText('13 hits left')).toBeTruthy();
    await tap();
    expect(screen.getByText('13 hits left')).toBeTruthy();
    await tap();
    expect(screen.getByText('12 hits left')).toBeTruthy();
  });

  it('moves flashing targets of Quantum Core', async () => {
    await start({ ...boss, pending_boss_battle: 'boss_quantum' });
    mockTricks = true;
    for (let i = 0; i < 11; i++) await tap();
    mockAngle = 180;
    await tap(); // the target now sits at 180, and the pointer stays at 0
    expect(screen.getByText('23 hits left')).toBeTruthy();
    await settle(500);
    await tap(); // it jumped 180 degrees ahead of the pointer, so this is a miss
    expect(screen.getByLabelText('2 lives left')).toBeTruthy();
  });
});

describe('mines', () => {
  it('cost cash, 10 combo and half the multiplier', async () => {
    await start();
    await playTo(51);
    expect(screen.getByText('x16')).toBeTruthy();
    jest.spyOn(Math, 'random').mockReturnValue(0.98); // puts the mine under the pointer
    await missNext();
    expect(screen.getByText('x8')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
  });

  it('are explained the first time', async () => {
    await start({ has_seen_mine_tutorial: '' });
    await tap();
    for (let i = 0; i < 80 && !screen.queryByText(/Mines ahead/); i++) {
      if (screen.queryByText(/RISK IT/)) await press(/RISK IT/);
      else await tap();
    }
    expect(screen.getByText(/Mines ahead/)).toBeTruthy();
    expect(mockStore.has_seen_mine_tutorial).toBe('true');
    await tap();
    expect(screen.queryByText(/Mines ahead/)).toBeNull();
    expect(screen.getByText('51')).toBeTruthy();
  });
});

describe('navigation', () => {
  const homeScreens = () => screen.getAllByTestId('vault-touch-area', { includeHiddenElements: true }).length;

  it('keeps one home screen after several boss launches', async () => {
    await start({ vault_unlocked_bosses: '["boss_mainframe"]' });
    for (let i = 0; i < 2; i++) {
      await act(async () => router.push('/bosses'));
      await settle();
      await press('Fight');
      expect(homeScreens()).toBe(1);
      expect(screen.getByText('20 hits left')).toBeTruthy();
    }
  });

  it('shows no old balance after a factory reset', async () => {
    await start({ vault_bank: '777000' });
    await act(async () => router.push('/settings'));
    await settle();
    await press('Factory Reset');
    await press('Delete everything');
    expect(homeScreens()).toBe(1);
    expect(screen.queryByText('$777,000')).toBeNull();
  });
});
