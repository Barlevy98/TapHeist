import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { Button } from '../components/Button';
import type { Hit } from '../components/HitBurst';
import { Price } from '../components/Price';
import { ProgressBar } from '../components/Screen';
import VaultOpen, { VAULT_OPEN_MS } from '../components/VaultOpen';
import VaultRing from '../components/VaultRing';
import { WorldScene } from '../components/WorldScene';
import { SKINS, WORLDS } from '../gamedata';
import { formatNumber, getSkillBonus, hapticImpact, hapticNotification, isPerfectHit, STORAGE_KEYS, updateMaxBank } from '../gameHelpers';
import { getRushCash, getRushLevel, getRushTarget, RUSH_MISS_SECONDS, RUSH_SECONDS } from '../goldRush';
import { playHit, playSound, setMusicLevel } from '../sound';
import { COLORS, FONT } from '../theme';
import { useDial } from '../useDial';

const { width, height } = Dimensions.get('window');
const RING = Math.min(width * 0.7, height * 0.325);
const TRACK = 25;
const START_PAUSE_MS = 700;
const TICK_MS = 100;

// Opened from the home screen's offer, so the clock starts at once.
export default function RushScreen() {
  const router = useRouter();
  const dial = useDial();
  const [phase, setPhase] = useState<'loading' | 'playing' | 'done'>('loading');
  const [target, setTarget] = useState(() => getRushTarget(0, 0));
  const [run, setRun] = useState({ cash: 0, hits: 0, streak: 0 });
  const [secondsLeft, setSecondsLeft] = useState(RUSH_SECONDS);
  const [lastHit, setLastHit] = useState<Hit | null>(null);
  const [look, setLook] = useState({ skin: SKINS[0], world: WORLDS[0] });
  const [canLeave, setCanLeave] = useState(false);
  const live = useRef({ target, run, endsAt: 0, isOver: false, startMultiplier: 1 }); // the truth between two fast taps

  useEffect(() => {
    let isMounted = true;
    (async () => {
      const skinId = await SecureStore.getItemAsync(STORAGE_KEYS.equippedSkin);
      const worldId = await SecureStore.getItemAsync(STORAGE_KEYS.equippedWorld);
      live.current.startMultiplier = Math.max(1, await getSkillBonus('base_multiplier'));
      if (!isMounted) return;
      setLook({ skin: SKINS.find((s) => s.id === skinId) ?? SKINS[0], world: WORLDS.find((w) => w.id === worldId) ?? WORLDS[0] });
      live.current.endsAt = Date.now() + START_PAUSE_MS + RUSH_SECONDS * 1000;
      setPhase('playing');
      setMusicLevel(1);
      dial.aimAt(live.current.target, START_PAUSE_MS);
    })().catch((e) => console.log('Gold Rush did not load', e));
    return () => { isMounted = false; setMusicLevel(0); };
  }, []);

  const finish = async () => {
    if (live.current.isOver) return;
    live.current.isOver = true;
    dial.stop();
    setSecondsLeft(0);
    setPhase('done');
    setMusicLevel(0);
    playSound('vault');
    hapticNotification(Haptics.NotificationFeedbackType.Success);
    const bank = Number((await SecureStore.getItemAsync(STORAGE_KEYS.bank)) ?? 0) + live.current.run.cash;
    await SecureStore.setItemAsync(STORAGE_KEYS.bank, String(bank));
    await updateMaxBank(bank);
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => {
      const left = (live.current.endsAt - Date.now()) / 1000;
      if (left > 0) { setSecondsLeft(Math.min(RUSH_SECONDS, left)); return; }
      finish().catch((e) => console.log('Gold Rush was not saved', e));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [phase]);

  // The button waits, because the player is still tapping when the time ends.
  useEffect(() => {
    if (phase !== 'done') return;
    const timer = setTimeout(() => setCanLeave(true), VAULT_OPEN_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const handleTap = () => {
    if (phase !== 'playing' || live.current.isOver) return;
    const { run: now, target: aim, startMultiplier } = live.current;
    const { angle, away, isHit } = dial.readTap(aim);

    if (!isHit) {
      live.current.endsAt -= RUSH_MISS_SECONDS * 1000;
      live.current.run = { ...now, streak: 0 };
      setRun(live.current.run);
      setMusicLevel(1);
      playSound('miss');
      hapticNotification(Haptics.NotificationFeedbackType.Error);
      dial.shake();
      return; // the pointer goes on to the same target
    }

    const isPerfect = isPerfectHit(away, aim.zone);
    const streak = now.streak + 1;
    live.current.run = { cash: now.cash + getRushCash(now.streak, startMultiplier, isPerfect), hits: now.hits + 1, streak };
    live.current.target = getRushTarget(angle, now.hits + 1);
    setRun(live.current.run);
    setTarget(live.current.target);
    setLastHit({ id: now.hits + 1, angle, isPerfect, color: isPerfect ? COLORS.gold : COLORS.target });
    dial.flash();
    hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    playHit(streak);
    if (isPerfect) playSound('perfect');
    if (getRushLevel(streak) > 1) setMusicLevel(2);
    dial.aimAt(live.current.target);
  };

  const level = getRushLevel(run.streak);

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Animated.View style={[styles.screen, dial.shakeStyle]}>
        <WorldScene worldId={look.world.id} modeColor={COLORS.gold} />
        <View style={styles.header} pointerEvents="none">
          {phase === 'done' ? <Text style={styles.title}>Time is up!</Text> : (
            <>
              <Text style={styles.cash}>${formatNumber(run.cash)}</Text>
              <View style={styles.time}>
                <ProgressBar value={secondsLeft / RUSH_SECONDS} color={secondsLeft < 6 ? COLORS.danger : COLORS.gold} />
              </View>
              <Text style={styles.info}>{Math.ceil(secondsLeft)} seconds{level > 1 ? `, every hit pays x${level}` : ''}</Text>
            </>
          )}
        </View>
        <Pressable testID="rush-touch-area" style={styles.touch} onPressIn={handleTap}>
          {phase === 'done' ? (
            <VaultOpen size={RING} trackRadius={(RING - TRACK) / 2} trackWidth={TRACK} worldId={look.world.id} isOpen isSkipped={false} loot="bars" />
          ) : (
            <VaultRing
              CIRCLE_SIZE={RING}
              STROKE_WIDTH={TRACK}
              radius={(RING - TRACK) / 2}
              activeWorld={look.world}
              activeSkin={look.skin}
              gameState="PLAYING"
              {...dial.ringStyles}
              targetAngle={target.angle}
              zoneSize={target.zone}
              direction={target.direction}
              nextChange={(run.hits + 1) % 5 === 0 ? 'reverse' : null}
              combo={run.streak}
              modeColor={COLORS.gold}
              lastHit={lastHit}
            />
          )}
        </Pressable>
        {phase === 'done' && (
          <View style={styles.panel}>
            <View style={styles.prize}><Price amount={run.cash} currency="cash" size={44} /></View>
            <Text style={styles.stats}>{run.hits === 1 ? '1 hit' : `${run.hits} hits`}</Text>
            <Button label="CONTINUE" color={COLORS.gold} disabled={!canLeave} onPress={() => router.back()} />
          </View>
        )}
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { position: 'absolute', top: 24, width: '100%', alignItems: 'center', gap: 6, zIndex: 5 },
  title: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 38, marginTop: 24 },
  cash: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 48 },
  time: { width: 220 },
  info: { color: COLORS.text, fontFamily: FONT.semibold, fontSize: 17 },
  touch: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { position: 'absolute', bottom: 24, width: '100%', paddingHorizontal: 28, gap: 12 },
  prize: { alignItems: 'center' },
  stats: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 16, textAlign: 'center' },
});
