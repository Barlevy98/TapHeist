import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/Button';
import { Price } from '../components/Price';
import { Card, ProgressBar, Screen, Tabs, TEXT } from '../components/Screen';
import { MISSIONS, Mission, WEEKLY_MISSIONS, WeeklyMission } from '../gamedata';
import { updateMaxBank, loadWeeklyMissionsData, STORAGE_KEYS, titleCase, hapticNotification } from '../gameHelpers';
import { playSound } from '../sound';
import { COLORS } from '../theme';

const TABS = [['core', 'Missions'], ['weekly', 'This week']] as const;

export default function MissionsScreen() {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number][0]>('core');
  
  const [bank, setBank] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>([]);
  
  const [stats, setStats] = useState({ combo: 0, multiplier: 1, bank: 0 });
  const [claimedMissions, setClaimedMissions] = useState<string[]>([]);

  const [weeklyMissions, setWeeklyMissions] = useState<WeeklyMission[]>([]);
  const [weeklyClaimed, setWeeklyClaimed] = useState<string[]>([]);
  const [weeklyHeistsCount, setWeeklyHeistsCount] = useState(0);
  
  const [weeklyMaxCombo, setWeeklyMaxCombo] = useState(0);
  const [weeklyMaxMultiplier, setWeeklyMaxMultiplier] = useState(1);
  
  const [weeklyCountdown, setWeeklyCountdown] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadMissionsData();
    }, [])
  );

  const loadMissionsData = async () => {
    try {
      const savedBank = await SecureStore.getItemAsync('vault_bank');
      const savedDiamonds = await SecureStore.getItemAsync('vault_diamonds');
      const savedUnlocked = await SecureStore.getItemAsync('vault_unlocked_skins');
      const savedClaimed = await SecureStore.getItemAsync('vault_claimed_missions');
      
      const maxCombo = await SecureStore.getItemAsync('stat_maxCombo');
      const maxMult = await SecureStore.getItemAsync('stat_maxMultiplier');
      const maxBank = await SecureStore.getItemAsync('stat_maxBank');

      // הוחלף ל-Number
      if (savedBank) setBank(Number(savedBank));
      if (savedDiamonds) setDiamonds(Number(savedDiamonds));
      if (savedUnlocked) setUnlockedSkins(JSON.parse(savedUnlocked));
      if (savedClaimed) setClaimedMissions(JSON.parse(savedClaimed));

      setStats({
        combo: maxCombo ? Number(maxCombo) : 0,
        multiplier: maxMult ? Number(maxMult) : 1,
        bank: maxBank ? Number(maxBank) : 0,
      });

      const wData = await loadWeeklyMissionsData();
      setWeeklyMissions(wData.missions);
      setWeeklyClaimed(wData.claimed);
      setWeeklyHeistsCount(wData.weeklyHeists);
      setWeeklyMaxCombo(wData.weeklyMaxCombo);
      setWeeklyMaxMultiplier(wData.weeklyMaxMultiplier);
      setWeeklyCountdown(wData.countdown);

    } catch (e) { console.log('Error loading data', e); }
  };

  const handleClaim = async (mission: Mission | WeeklyMission, isWeekly = false) => {
    playSound('diamond');
    hapticNotification(Haptics.NotificationFeedbackType.Success);
    
    if (isWeekly) {
      const newWeeklyClaimed = [...weeklyClaimed, mission.id];
      setWeeklyClaimed(newWeeklyClaimed);
      await SecureStore.setItemAsync(STORAGE_KEYS.weeklyClaimed, JSON.stringify(newWeeklyClaimed));
    } else {
      const newClaimed = [...claimedMissions, mission.id];
      setClaimedMissions(newClaimed);
      await SecureStore.setItemAsync('vault_claimed_missions', JSON.stringify(newClaimed));
    }


    if (mission.rewardType === 'diamond') {
      const newDiamonds = diamonds + mission.rewardValue;
      setDiamonds(newDiamonds);
      await SecureStore.setItemAsync('vault_diamonds', newDiamonds.toString());
      
    } else if (mission.rewardType === 'cash') {
      const newBank = bank + mission.rewardValue;
      setBank(newBank);
      await SecureStore.setItemAsync('vault_bank', newBank.toString());
      await updateMaxBank(newBank);
      
    } else if (mission.rewardType === 'skin') {
      const skinVal = (mission as Mission).rewardValue;
      if (!unlockedSkins.includes(skinVal)) {
        const newUnlocked = [...unlockedSkins, skinVal];
        setUnlockedSkins(newUnlocked);
        await SecureStore.setItemAsync('vault_unlocked_skins', JSON.stringify(newUnlocked));
      }
    }
  };

  const checkProgress = (mission: Mission) => {
    let current = 0;
    if (mission.type === 'combo') current = stats.combo;
    if (mission.type === 'multiplier') current = stats.multiplier;
    if (mission.type === 'bank') current = stats.bank;
    return { current, target: mission.target, isCompleted: current >= mission.target };
  };

  const checkWeeklyProgress = (mission: WeeklyMission) => {
    let current = 0;
    if (mission.type === 'combo') current = weeklyMaxCombo;
    if (mission.type === 'multiplier') current = weeklyMaxMultiplier;
    if (mission.type === 'weekly_heists') current = weeklyHeistsCount;
    return { current, target: mission.target, isCompleted: current >= mission.target };
  };

  const isWeekly = activeTab === 'weekly';
  const claimed = isWeekly ? weeklyClaimed : claimedMissions;
  // Ready to claim first, then the open ones, and the finished ones last.
  const list = (isWeekly ? weeklyMissions : MISSIONS)
    .map((mission) => {
      const progress = isWeekly ? checkWeeklyProgress(mission as WeeklyMission) : checkProgress(mission as Mission);
      const isClaimed = claimed.includes(mission.id);
      return { mission, ...progress, isClaimed, order: isClaimed ? 2 : progress.isCompleted ? 0 : 1 };
    })
    .sort((a, b) => a.order - b.order);

  return (
    <Screen title="Missions" money={{ bank, diamonds }}>
      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />
      {isWeekly && <Text style={[TEXT.body, { textAlign: 'center' }]}>New missions in {weeklyCountdown.replace(' left', '')}</Text>}

      <ScrollView key={activeTab} contentContainerStyle={styles.list}>
        {list.map(({ mission, current, target, isCompleted, isClaimed }) => (
          <Card key={mission.id} color={isCompleted && !isClaimed ? COLORS.target : undefined} style={isClaimed ? { opacity: 0.55 } : undefined}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={TEXT.heading}>{titleCase(mission.title)}</Text>
                <Text style={TEXT.body}>{mission.desc}</Text>
              </View>
              {isClaimed
                ? <Text style={TEXT.body}>Done</Text>
                : mission.rewardType === 'skin' ? <Text style={TEXT.heading}>Pointer</Text> : <Price amount={mission.rewardValue} currency={mission.rewardType} size={18} />}
            </View>
            {isCompleted && !isClaimed && <Button small label="Claim" color={COLORS.target} onPress={() => handleClaim(mission, isWeekly)} />}
            {!isCompleted && (
              <View style={styles.row}>
                <View style={{ flex: 1 }}><ProgressBar value={current / target} /></View>
                <Text style={TEXT.small}>{current.toLocaleString()} / {target.toLocaleString()}</Text>
              </View>
            )}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
