let mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({ getItemAsync: async (key: string) => mockStore[key] ?? null }));
jest.mock('expo-haptics', () => ({}));
jest.mock('expo-audio', () => {
  const players: any[] = [];
  return {
    players,
    setAudioModeAsync: jest.fn(async () => {}),
    createAudioPlayer: jest.fn(() => {
      const player: any = {
        playing: false, volume: 1, currentTime: 0, loop: false, plays: 0,
        play() { player.playing = true; player.plays += 1; },
        pause() { player.playing = false; },
        seekTo: jest.fn(async (time: number) => { player.currentTime = time; }),
        addListener: (_: string, listener: any) => { player.finish = () => listener({ didJustFinish: true }); },
      };
      players.push(player);
      return player;
    }),
  };
});

const load = async (saved = {}) => {
  jest.resetModules();
  mockStore = saved;
  const sound = require('../sound') as typeof import('../sound');
  const { players, setAudioModeAsync } = require('expo-audio');
  await sound.prepareSound();
  return { sound, setAudioModeAsync, effects: players.slice(0, -3), music: players.slice(-3) };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('follows the silent switch and does not stop other music', async () => {
  const { setAudioModeAsync } = await load();
  expect(setAudioModeAsync).toHaveBeenCalledWith({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
});

it('climbs one note with every hit and starts over after ten', async () => {
  const { sound, effects } = await load();
  for (let combo = 1; combo <= 11; combo++) sound.playHit(combo);
  expect(effects.slice(0, 10).map((p: any) => p.plays)).toEqual([2, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
});

it('rewinds a sound when it ends, so it can play again at once', async () => {
  const { sound, effects } = await load();
  sound.playHit(1);
  effects[0].currentTime = 0.4;
  effects[0].finish();
  expect(effects[0].currentTime).toBe(0);
});

it('fades to a busier loop at the same point of the beat', async () => {
  const { sound, music } = await load();
  jest.runAllTimers();
  expect(music[0].volume).toBeCloseTo(0.35);
  music[0].currentTime = 12.5;
  sound.setMusicLevel(2);
  jest.runAllTimers();
  expect(music.map((p: any) => p.playing)).toEqual([false, false, true]);
  expect(music[2].seekTo).toHaveBeenCalledWith(12.5);
  expect(music[2].volume).toBeCloseTo(0.35);
});

it('stops the music for an ad and brings it back', async () => {
  const { sound, music } = await load();
  sound.pauseMusic();
  sound.setMusicLevel(1);
  expect(music.some((p: any) => p.playing)).toBe(false);
  sound.resumeMusic();
  expect(music[1].playing).toBe(true);
});

it('stays quiet when the player turned it off', async () => {
  const { sound, effects, music } = await load({ settings_sound_enabled: 'false', settings_music_enabled: 'false' });
  sound.playHit(1);
  expect(effects[0].plays).toBe(0);
  expect(music.some((p: any) => p.playing)).toBe(false);
  sound.setSoundSetting('music', true);
  expect(music[0].playing).toBe(true);
});
