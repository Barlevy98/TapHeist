import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from './gameHelpers';

// All of these are made by scripts/make-sounds.py.
const EFFECTS = {
  hit0: require('./assets/sounds/hit0.wav'),
  hit1: require('./assets/sounds/hit1.wav'),
  hit2: require('./assets/sounds/hit2.wav'),
  hit3: require('./assets/sounds/hit3.wav'),
  hit4: require('./assets/sounds/hit4.wav'),
  hit5: require('./assets/sounds/hit5.wav'),
  hit6: require('./assets/sounds/hit6.wav'),
  hit7: require('./assets/sounds/hit7.wav'),
  hit8: require('./assets/sounds/hit8.wav'),
  hit9: require('./assets/sounds/hit9.wav'),
  diamond: require('./assets/sounds/diamond.wav'),
  perfect: require('./assets/sounds/perfect.wav'),
  armor: require('./assets/sounds/armor.wav'),
  miss: require('./assets/sounds/miss.wav'),
  mine: require('./assets/sounds/mine.wav'),
  shield: require('./assets/sounds/shield.wav'),
  risk: require('./assets/sounds/risk.wav'),
  riskit: require('./assets/sounds/riskit.wav'),
  overdrive: require('./assets/sounds/overdrive.wav'),
  phase: require('./assets/sounds/phase.wav'),
  vault: require('./assets/sounds/vault.wav'),
  bosswin: require('./assets/sounds/bosswin.wav'),
  buy: require('./assets/sounds/buy.wav'),
};
export type SoundName = keyof typeof EFFECTS;

// The same loop three times, each busier than the one before.
const MUSIC = [
  require('./assets/sounds/music0.m4a'),
  require('./assets/sounds/music1.m4a'),
  require('./assets/sounds/music2.m4a'),
];
export type MusicLevel = 0 | 1 | 2;

const MUSIC_VOLUME = 0.35;
const FADE_STEPS = 12;
const FADE_STEP_MS = 50;

let effects: Partial<Record<SoundName, AudioPlayer>> = {};
let music: AudioPlayer[] = [];
let level: MusicLevel = 0;
let isPaused = false;
let fade: ReturnType<typeof setInterval> | undefined;
const enabled = { sound: true, music: true };

// Sound is an extra: if it fails, the game goes on without it.
function safely(action: () => void) {
  try { action(); } catch (e) { console.log('Sound failed', e); }
}

// These settings follow the silent switch, and leave the player's own music playing.
const setMode = () => setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });

export async function prepareSound() {
  if (music.length) return;
  try {
    enabled.sound = (await SecureStore.getItemAsync(STORAGE_KEYS.soundEnabled)) !== 'false';
    enabled.music = (await SecureStore.getItemAsync(STORAGE_KEYS.musicEnabled)) !== 'false';
    await setMode();
    // The audio session stays on, because starting it again would delay the next hit.
    const options = { keepAudioSessionActive: true };
    (Object.keys(EFFECTS) as SoundName[]).forEach((name) => {
      const player = createAudioPlayer(EFFECTS[name], options);
      // Rewinds as soon as it ends, so the next play starts at once.
      player.addListener('playbackStatusUpdate', ({ didJustFinish }) => {
        if (didJustFinish) safely(() => { player.pause(); player.seekTo(0); });
      });
      effects[name] = player;
    });
    music = MUSIC.map((source) => {
      const player = createAudioPlayer(source, options);
      player.loop = true;
      player.volume = 0;
      return player;
    });
    updateMusic();
  } catch (e) {
    console.log('No sound', e);
  }
}

export function playSound(name: SoundName) {
  const player = effects[name];
  if (!player || !enabled.sound) return;
  safely(() => {
    if (player.currentTime > 0) player.seekTo(0);
    player.play();
  });
}

// Ten notes that climb with the combo and start over after every risk choice.
export const playHit = (combo: number) => playSound(`hit${(Math.max(1, combo) - 1) % 10}` as SoundName);

// Fades to the current level. The new loop picks up where the old one is, so the beat goes on.
function updateMusic() {
  if (fade) clearInterval(fade);
  fade = undefined;
  const isOn = enabled.music && !isPaused;
  const next = music[level];
  if (!next) return;
  if (!isOn) { safely(() => music.forEach((player) => player.pause())); return; }

  safely(() => {
    const old = music.find((player) => player !== next && player.playing);
    if (!next.playing) {
      if (old) next.seekTo(old.currentTime);
      next.play();
    }
  });
  let step = 0;
  fade = setInterval(() => {
    step += 1;
    safely(() => music.forEach((player) => {
      const goal = player === next ? MUSIC_VOLUME : 0;
      player.volume += (goal - player.volume) * (step / FADE_STEPS);
      if (step === FADE_STEPS && player !== next) player.pause();
    }));
    if (step >= FADE_STEPS && fade) { clearInterval(fade); fade = undefined; }
  }, FADE_STEP_MS);
}

export function setMusicLevel(next: MusicLevel) {
  if (next === level) return;
  level = next;
  updateMusic();
}

// Ads bring their own sound.
export function pauseMusic() {
  isPaused = true;
  updateMusic();
}

export function resumeMusic() {
  isPaused = false;
  setMode().catch(() => {});
  updateMusic();
}

export const getSoundSettings = () => ({ ...enabled });

export function setSoundSetting(kind: 'sound' | 'music', isOn: boolean) {
  enabled[kind] = isOn;
  if (kind === 'music') updateMusic();
  else if (isOn) playSound('buy');
}
