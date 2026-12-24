import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';

import { BOSSES, Boss } from '../gamedata';
import { BossFace } from '../components/BossFace';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { BuyButton, Price } from '../components/Price';
import { Card, Screen, TEXT } from '../components/Screen';
import { BOSS_LIVES, BOSS_PHASES } from '../bossFight';
import { playSound } from '../sound';
import { COLORS, FONT, mixColors } from '../theme';
import { STORAGE_KEYS, getBossPrizeDays, getBossReward, titleCase, todayKey, hapticImpact, hapticNotification } from '../gameHelpers';

export default function BossesScreen() {
  const router = useRouter();
  const [bank, setBank] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  const [unlockedBosses, setUnlockedBosses] = useState<string[]>([]);
  const [prizeDays, setPrizeDays] = useState<Record<string, string>>({});
  const [defeatedBosses, setDefeatedBosses] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadSavedData();
    }, [])
  );

  const loadSavedData = async () => {
    try {
      const savedBank = await SecureStore.getItemAsync(STORAGE_KEYS.bank);
      const savedDiamonds = await SecureStore.getItemAsync(STORAGE_KEYS.diamonds);
      const savedBosses = await SecureStore.getItemAsync(STORAGE_KEYS.unlockedBosses);
      const savedDefeated = await SecureStore.getItemAsync(STORAGE_KEYS.defeatedBosses);

      setBank(savedBank ? Number(savedBank) : 0);
      setDiamonds(savedDiamonds ? Number(savedDiamonds) : 0);
      setUnlockedBosses(savedBosses ? JSON.parse(savedBosses) : []);
      setPrizeDays(await getBossPrizeDays());
      setDefeatedBosses(savedDefeated ? JSON.parse(savedDefeated) : []);
    } catch (e) {
      console.log('Error loading boss data', e);
    }
  };

  const handleUnlock = async (boss: Boss) => {
    const isCash = boss.unlockCurrency === 'cash';
    const left = (isCash ? bank : diamonds) - boss.unlockCost;
    if (left < 0) return;
    if (isCash) setBank(left); else setDiamonds(left);
    await SecureStore.setItemAsync(isCash ? STORAGE_KEYS.bank : STORAGE_KEYS.diamonds, left.toString());

    playSound('buy');
    const newUnlocked = [...unlockedBosses, boss.id];
    setUnlockedBosses(newUnlocked);
    await SecureStore.setItemAsync(STORAGE_KEYS.unlockedBosses, JSON.stringify(newUnlocked));
    hapticNotification(Haptics.NotificationFeedbackType.Success);
  };

  const handleStartBoss = async (boss: Boss) => {
    await hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
    await SecureStore.setItemAsync(STORAGE_KEYS.pendingBossBattle, boss.id);
    router.dismissTo('/');
  };

  return (
    <Screen title="Bosses" money={{ bank, diamonds }}>
      <ScrollView contentContainerStyle={styles.list}>
        {BOSSES.map((boss, index) => {
          const isDefeated = defeatedBosses.includes(boss.id);
          const isPrizePaid = isDefeated && prizeDays[boss.id] === todayKey();
          const reward = getBossReward(boss, isDefeated);
          // A boss opens only after the one before it was beaten.
          const previous = BOSSES[index - 1];
          const isHidden = index > 0 && !defeatedBosses.includes(previous.id);

          if (isHidden) {
            return (
              <Card key={boss.id} style={{ alignItems: 'center' }}>
                <BossFace bossId={boss.id} color="#3A424D" size={100} />
                <View style={styles.row}>
                  <Icon name="lock" color={COLORS.quiet} size={20} />
                  <Text style={TEXT.body}>Beat {titleCase(previous.name)} first</Text>
                </View>
              </Card>
            );
          }

          return (
            <Card key={boss.id} color={boss.themeColor} style={{ overflow: 'hidden' }}>
              <View style={[styles.portrait, { backgroundColor: mixColors(COLORS.background, boss.themeColor, 0.18) }]}>
                <BossFace bossId={boss.id} color={boss.themeColor} size={130} />
                {isDefeated && <Text style={styles.beaten}>Beaten</Text>}
              </View>
              <View>
                <Text style={styles.name}>{titleCase(boss.name)}</Text>
                <Text style={TEXT.body}>{boss.desc}</Text>
              </View>
              <View style={styles.facts}>
                {[[boss.targetHits, 'hits'], [BOSS_PHASES, 'phases'], [BOSS_LIVES, 'lives']].map(([value, label]) => (
                  <View key={label} style={styles.fact}>
                    <Text style={TEXT.value}>{value}</Text>
                    <Text style={TEXT.small}>{label}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.reward}>
                <Text style={TEXT.body}>{isPrizePaid ? 'Next prize tomorrow' : isDefeated ? "Today's prize" : 'Prize'}</Text>
                {!isPrizePaid && (
                  <View style={styles.row}>
                    <Price amount={reward.cash} currency="cash" size={17} />
                    <Price amount={reward.diamonds} currency="diamond" size={17} />
                  </View>
                )}
              </View>
              {unlockedBosses.includes(boss.id)
                ? <Button small label={isDefeated ? 'Fight again' : 'Fight'} color={boss.themeColor} onPress={() => handleStartBoss(boss)} />
                : <BuyButton verb="Unlock" price={boss.unlockCost} currency={boss.unlockCurrency} funds={{ bank, diamonds }} onPress={() => handleUnlock(boss)} />}
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  portrait: { alignItems: 'center', paddingVertical: 14, margin: -14, marginBottom: 0 },
  beaten: { position: 'absolute', top: 12, right: 12, color: '#063A28', backgroundColor: COLORS.target, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 3, fontFamily: FONT.bold, fontSize: 14 },
  name: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 24 },
  facts: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, alignItems: 'center', backgroundColor: COLORS.raised, borderRadius: 12, paddingVertical: 6 },
  reward: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
