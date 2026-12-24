import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import { Stack, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import Animated from 'react-native-reanimated';
import { Button } from '../components/Button';
import type { Hit } from '../components/HitBurst';
import { LeaderboardButton } from '../components/LeaderboardButton';
import { Price } from '../components/Price';
import { Card, Screen, TEXT } from '../components/Screen';
import VaultOpen, { VAULT_OPEN_MS } from '../components/VaultOpen';
import VaultRing from '../components/VaultRing';
import { WorldScene, WorldThumb } from '../components/WorldScene';
import {
  countHits, DAILY_HITS, DailyHistory, finishDailyRun, getDailyDate, getDailyNumber, getDailyPrize, getDailyScore, getDailyShareText,
  getDailyStreak, getDailyVault, loadDaily, Mark, saveDailyRun,
} from '../dailyVault';
import { LEADERBOARDS, syncGameCenter } from '../gameCenter';
import { SKINS } from '../gamedata';
import { APP_STORE_URL, formatNumber, hapticImpact, hapticNotification, isPerfectHit, STORAGE_KEYS, titleCase } from '../gameHelpers';
import { playHit, playSound, setMusicLevel } from '../sound';
import { COLORS, FONT } from '../theme';
import { useDial } from '../useDial';

const { width, height } = Dimensions.get('window');
const RING = Math.min(width * 0.7, height * 0.325);
const TRACK = 25;
const START_PAUSE_MS = 700;
const MISS_SHOW_MS = 1100;
const CALENDAR_DAYS = 28;

const MARK_COLORS: Record<string, string> = { h: COLORS.target, p: COLORS.gold, d: COLORS.diamond, x: COLORS.danger };

type Phase = 'loading' | 'ready' | 'playing' | 'missed' | 'cracked' | 'done';

export default function DailyScreen() {
  const [day, setDay] = useState(getDailyNumber);
  const vault = useMemo(() => getDailyVault(day), [day]);
  const [phase, setPhase] = useState<Phase>('loading');
  const [marks, setMarks] = useState('');
  const [history, setHistory] = useState<DailyHistory>({});
  const [money, setMoney] = useState({ bank: 0, diamonds: 0 });
  const [skin, setSkin] = useState(SKINS[0]);
  const [lastHit, setLastHit] = useState<Hit | null>(null);
  const marksRef = useRef(''); // the truth between two fast taps, before React has rendered
  const saving = useRef<Promise<unknown>>(Promise.resolve()); // one save at a time, so an old one never lands last
  const endTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<View>(null);

  const dial = useDial();

  const load = async () => {
    const today = getDailyNumber();
    const { run, history: saved } = await loadDaily(today);
    const skinId = await SecureStore.getItemAsync(STORAGE_KEYS.equippedSkin);
    setSkin(SKINS.find((s) => s.id === skinId) ?? SKINS[0]);
    setMoney({
      bank: Number((await SecureStore.getItemAsync(STORAGE_KEYS.bank)) ?? 0),
      diamonds: Number((await SecureStore.getItemAsync(STORAGE_KEYS.diamonds)) ?? 0),
    });
    setDay(today);
    setHistory(saved);
    setMarks(run?.marks ?? '');
    setPhase(run ? 'done' : 'ready');
  };

  useFocusEffect(useCallback(() => {
    load().catch((e) => console.log('Daily Vault did not load', e));
    return () => setMusicLevel(0);
  }, []));
  useEffect(() => () => { if (endTimer.current) clearTimeout(endTimer.current); }, []);

  const aimAt = (index: number, pauseMs: number) => dial.aimAt(vault.targets[index], pauseMs, vault.rule.id === 'fade');

  const saveMarks = () => {
    const run = { day, marks: marksRef.current, isDone: false };
    saving.current = saving.current.then(() => saveDailyRun(run)).catch((e) => console.log('Not saved', e));
  };

  const start = async () => {
    if (phase !== 'ready') return;
    // Past midnight the vault on the screen is yesterday's.
    if (getDailyNumber() !== day) { await load(); return; }
    setPhase('playing');
    marksRef.current = '';
    saveMarks();
    dial.reset();
    aimAt(0, START_PAUSE_MS);
  };

  const end = (result: 'missed' | 'cracked') => {
    dial.stop();
    setMusicLevel(0);
    setPhase(result);
    const saved = saving.current.then(() => finishDailyRun(day, marksRef.current));
    endTimer.current = setTimeout(() => {
      saved.then(load).then(syncGameCenter).catch((e) => console.log('Daily Vault was not saved', e));
    }, result === 'cracked' ? VAULT_OPEN_MS : MISS_SHOW_MS);
  };

  const handleTap = () => {
    if (phase !== 'playing' || marksRef.current.includes('x') || marksRef.current.length >= DAILY_HITS) return;
    const index = marksRef.current.length;
    const target = vault.targets[index];
    const { angle, away, isHit } = dial.readTap(target);

    if (!isHit) {
      marksRef.current += 'x';
      setMarks(marksRef.current);
      playSound('miss');
      hapticNotification(Haptics.NotificationFeedbackType.Error);
      dial.shake();
      end('missed');
      return;
    }

    const isPerfect = isPerfectHit(away, target.zone);
    const mark: Mark = target.isDiamond ? 'd' : isPerfect ? 'p' : 'h';
    marksRef.current += mark;
    const hits = marksRef.current.length;
    setMarks(marksRef.current);
    setLastHit({ id: hits, angle, isPerfect, color: isPerfect ? COLORS.gold : MARK_COLORS[mark] });
    dial.flash();
    hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    if (target.isDiamond) playSound('diamond'); else playHit(hits);
    if (isPerfect) playSound('perfect');

    if (hits === DAILY_HITS) {
      playSound('vault');
      end('cracked');
      return;
    }
    setMusicLevel(hits >= 20 ? 2 : hits >= 10 ? 1 : 0);
    saveMarks();
    aimAt(hits, 0);
  };

  const share = async () => {
    const message = `${getDailyShareText(day, marks)}\n${APP_STORE_URL}`;
    let url: string | undefined;
    try { url = await captureRef(cardRef, { format: 'png', result: 'tmpfile' }); } catch (e) { console.log('No picture to share', e); }
    try { await Share.share(url ? { message, url } : { message }); } catch (_) {}
  };

  const hits = countHits(marks);

  if (phase === 'playing' || phase === 'missed' || phase === 'cracked') {
    const target = vault.targets[Math.min(hits, DAILY_HITS - 1)];
    const modeColor = phase === 'missed' ? COLORS.danger : phase === 'cracked' ? COLORS.gold : undefined;
    return (
      <SafeAreaView style={styles.game}>
        <Stack.Screen options={{ gestureEnabled: false }} />
        <Animated.View style={[styles.game, dial.shakeStyle]}>
          <WorldScene worldId={vault.world.id} modeColor={modeColor} />
          <View style={styles.gameHeader} pointerEvents="none">
            <Text style={styles.count}>{hits} / {DAILY_HITS}</Text>
            <Text style={styles.gameText}>{phase === 'missed' ? 'Vault locked' : phase === 'cracked' ? 'Vault cracked!' : vault.rule.text}</Text>
          </View>
          <Pressable testID="daily-touch-area" style={styles.touch} onPressIn={handleTap}>
            {phase === 'cracked' ? (
              <VaultOpen size={RING} trackRadius={(RING - TRACK) / 2} trackWidth={TRACK} worldId={vault.world.id} isOpen isSkipped={false} loot="diamonds" />
            ) : (
              <VaultRing
                CIRCLE_SIZE={RING}
                STROKE_WIDTH={TRACK}
                radius={(RING - TRACK) / 2}
                activeWorld={vault.world}
                activeSkin={skin}
                gameState={phase === 'playing' ? 'PLAYING' : 'GAMEOVER'}
                {...dial.ringStyles}
                targetAngle={target.angle}
                zoneSize={target.zone}
                isDiamondTarget={target.isDiamond}
                direction={target.direction}
                nextChange={vault.targets[hits + 1] && vault.targets[hits + 1].direction !== target.direction ? 'reverse' : null}
                combo={hits}
                riskInterval={DAILY_HITS}
                modeColor={modeColor}
                isLocked={phase === 'missed'}
                lastHit={lastHit}
              />
            )}
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    );
  }

  const { streak, repaired } = getDailyStreak(history, day);
  const prize = getDailyPrize(marks);

  return (
    <Screen title="Daily Vault" money={money}>
      <Stack.Screen options={{ gestureEnabled: true }} />
      <ScrollView contentContainerStyle={styles.list}>
        {phase === 'ready' && (
          <Card color={COLORS.gold} style={{ overflow: 'hidden' }}>
            <View style={styles.picture}><View style={styles.pictureInside}><WorldThumb worldId={vault.world.id} /></View></View>
            <View>
              <Text style={styles.name}>Vault #{day}</Text>
              <Text style={TEXT.body}>{titleCase(vault.world.name)}. {vault.rule.text}.</Text>
            </View>
            <Text style={TEXT.body}>{DAILY_HITS} hits and only one try. Everyone in the world gets the same vault today.</Text>
            <Button label="Start" color={COLORS.gold} onPress={start} />
          </Card>
        )}

        {phase === 'done' && (
          <>
            <View ref={cardRef} collapsable={false} style={{ backgroundColor: COLORS.background }}>
              <Card color={hits === DAILY_HITS ? COLORS.gold : COLORS.target}>
                <Text style={styles.shareTitle}>TAP HEIST DAILY #{day}</Text>
                <View style={styles.marks} accessible accessibilityLabel={`${hits} of ${DAILY_HITS} hits`}>
                  {Array.from({ length: DAILY_HITS }, (_, i) => (
                    <View key={i} style={[styles.mark, { backgroundColor: MARK_COLORS[marks[i]] ?? COLORS.raised }]} />
                  ))}
                </View>
                <Text style={styles.score}>{formatNumber(getDailyScore(marks))} points</Text>
                <Text style={[TEXT.body, { textAlign: 'center' }]}>
                  {hits === DAILY_HITS ? 'Vault cracked!' : `${hits} of ${DAILY_HITS} hits`}
                </Text>
              </Card>
            </View>
            <View style={styles.prize}>
              <Text style={TEXT.body}>Your prize</Text>
              <Price amount={prize.cash} currency="cash" size={18} />
              {prize.diamonds > 0 && <Price amount={prize.diamonds} currency="diamond" size={18} />}
            </View>
            <Button label="Share result" color={COLORS.gold} onPress={share} />
            <LeaderboardButton label="Compare with others" leaderboardId={LEADERBOARDS.daily} />
            <Text style={[TEXT.body, { textAlign: 'center' }]}>A new vault opens at midnight</Text>
          </>
        )}

        {phase !== 'loading' && (
          <Card>
            <Text style={TEXT.heading}>{streak === 1 ? '1 day in a row' : `${streak} days in a row`}</Text>
            <View style={styles.calendar}>
              {Array.from({ length: CALENDAR_DAYS }, (_, i) => {
                const cell = day - CALENDAR_DAYS + 1 + i;
                const played = history[cell];
                const isSaved = repaired.includes(cell);
                const color = played === undefined ? COLORS.raised : played === DAILY_HITS ? COLORS.gold : COLORS.target;
                return (
                  <View key={cell} style={styles.cellBox}>
                    <View style={[styles.cell, { backgroundColor: color }, isSaved && styles.savedCell, cell === day && styles.todayCell]}>
                      <Text style={[styles.cellText, played !== undefined && { color: '#0B1410' }]}>{getDailyDate(cell).getUTCDate()}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
            <Text style={TEXT.small}>Gold means cracked. One missed day a week does not break your streak.</Text>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  game: { flex: 1, backgroundColor: COLORS.background },
  gameHeader: { position: 'absolute', top: 24, width: '100%', alignItems: 'center', zIndex: 5 },
  count: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 48 },
  gameText: { color: COLORS.text, fontFamily: FONT.semibold, fontSize: 17, backgroundColor: 'rgba(5,6,10,0.72)', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 4 },
  touch: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 16 },
  picture: { height: 150, margin: -14, marginBottom: 0, overflow: 'hidden', justifyContent: 'center' },
  pictureInside: { width: '100%', aspectRatio: 1 },
  name: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 24 },
  shareTitle: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 24, textAlign: 'center' },
  marks: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', width: 280 },
  mark: { width: 24, height: 24, margin: 2, borderRadius: 6 },
  score: { color: COLORS.gold, fontFamily: FONT.bold, fontSize: 34, textAlign: 'center' },
  prize: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap' },
  cellBox: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 3 },
  cell: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  savedCell: { borderWidth: 2, borderColor: COLORS.target },
  todayCell: { borderWidth: 2, borderColor: '#FFFFFF' },
  cellText: { color: COLORS.quiet, fontFamily: FONT.semibold, fontSize: 14 },
});
