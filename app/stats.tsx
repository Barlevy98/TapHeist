import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useRouter, useFocusEffect } from 'expo-router';
import { Button } from '../components/Button';
import { LeaderboardButton } from '../components/LeaderboardButton';
import { Price } from '../components/Price';
import { Card, ProgressBar, Screen, TEXT } from '../components/Screen';
import { STORAGE_KEYS, getHackerRank, getNextRankDetails, titleCase } from '../gameHelpers';
import { COLORS, FONT } from '../theme';

export default function StatsScreen() {
  const router = useRouter();
  const [stats, setStats] = useState({
    maxCombo: 0,
    maxMultiplier: 1,
    bestRunCash: 0,
    bestRunDiamonds: 0,
    totalHeists: 0,
    streak: 0,
  });

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [])
  );

  const loadStats = async () => {
    const [maxCombo, maxMult, bestCash, bestDiamonds, totalHeists, streak] = await Promise.all([
      SecureStore.getItemAsync(STORAGE_KEYS.maxCombo),
      SecureStore.getItemAsync(STORAGE_KEYS.maxMultiplier),
      SecureStore.getItemAsync(STORAGE_KEYS.bestRunCash),
      SecureStore.getItemAsync(STORAGE_KEYS.bestRunDiamonds),
      SecureStore.getItemAsync(STORAGE_KEYS.totalHeists),
      SecureStore.getItemAsync(STORAGE_KEYS.dailyStreak),
    ]);

    setStats({
      maxCombo: maxCombo ? Number(maxCombo) : 0,
      maxMultiplier: maxMult ? Number(maxMult) : 1,
      bestRunCash: bestCash ? Number(bestCash) : 0,
      bestRunDiamonds: bestDiamonds ? Number(bestDiamonds) : 0,
      totalHeists: totalHeists ? Number(totalHeists) : 0,
      streak: streak ? Number(streak) : 0,
    });
  };

  const currentRank = getHackerRank(stats.totalHeists, stats.maxCombo);
  const nextRankInfo = getNextRankDetails(stats.totalHeists, stats.maxCombo);

  const records: [string, React.ReactNode][] = [
    ['Best combo', <Text style={TEXT.value}>{stats.maxCombo.toLocaleString()}</Text>],
    ['Top multiplier', <Text style={TEXT.value}>x{stats.maxMultiplier.toLocaleString()}</Text>],
    ['Best heist', <Price amount={stats.bestRunCash} currency="cash" size={20} />],
    ['Most diamonds', <Price amount={stats.bestRunDiamonds} currency="diamond" size={20} />],
    ['Heists', <Text style={TEXT.value}>{stats.totalHeists.toLocaleString()}</Text>],
    ['Daily streak', <Text style={TEXT.value}>{stats.streak} {stats.streak === 1 ? 'day' : 'days'}</Text>],
  ];

  return (
    <Screen title="Profile">
      <ScrollView contentContainerStyle={styles.list}>
        <Card color={COLORS.gold}>
          <View>
            <Text style={TEXT.small}>Your rank</Text>
            <Text style={styles.rank} numberOfLines={1} adjustsFontSizeToFit>{titleCase(currentRank)}</Text>
          </View>
          {nextRankInfo ? (
            <>
              <Text style={TEXT.body}>Reach one of these to become {titleCase(nextRankInfo.name)}:</Text>
              <Goal label="Heists" value={stats.totalHeists} target={nextRankInfo.targetHeists} />
              <Goal label="Best combo" value={stats.maxCombo} target={nextRankInfo.targetCombo} />
              {nextRankInfo.reward && (
                <View style={styles.row}>
                  <Text style={TEXT.body}>Prize</Text>
                  <Price amount={nextRankInfo.reward.amount} currency={nextRankInfo.reward.type} size={18} />
                </View>
              )}
            </>
          ) : (
            <Text style={TEXT.body}>This is the top rank.</Text>
          )}
        </Card>

        <View style={styles.grid}>
          {records.map(([label, value]) => (
            <Card key={label} style={styles.record}>
              {value}
              <Text style={TEXT.small}>{label}</Text>
            </Card>
          ))}
        </View>

        <LeaderboardButton label="Leaderboards" />
        <Button small outline label="Settings" color={COLORS.text} onPress={() => router.push('/settings')} />
      </ScrollView>
    </Screen>
  );
}

function Goal({ label, value, target }: { label: string; value: number; target: number }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.row}>
        <Text style={TEXT.body}>{label}</Text>
        <Text style={TEXT.body}>{value.toLocaleString()} / {target.toLocaleString()}</Text>
      </View>
      <ProgressBar value={value / target} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rank: { color: COLORS.gold, fontFamily: FONT.bold, fontSize: 30 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  record: { width: '48.5%', gap: 2 },
});
