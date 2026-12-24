import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { formatNumber, NextUnlock, titleCase } from '../gameHelpers';
import { COLORS, FONT } from '../theme';
import { Button } from './Button';
import { Icon, IconName } from './Icon';
import { ProgressBar } from './Screen';

const TABS: { label: string; route: string; icon: IconName }[] = [
  { label: 'Shop', route: '/shop', icon: 'shop' },
  { label: 'Upgrades', route: '/skills', icon: 'upgrades' },
  { label: 'Bosses', route: '/bosses', icon: 'bosses' },
  { label: 'Missions', route: '/missions', icon: 'missions' },
  { label: 'Profile', route: '/stats', icon: 'profile' },
];

export function HomeTitle({ hackerRank }: { hackerRank: string }) {
  return (
    <View style={styles.titleBox} pointerEvents="none">
      <Text style={styles.title}>TAP HEIST</Text>
      <Text style={styles.rank}>{titleCase(hackerRank ?? '')}</Text>
    </View>
  );
}

export function HomePanel({ nextUnlock, missionBadge, isDailyDone, onStart }: {
  nextUnlock: NextUnlock | null; missionBadge: number; isDailyDone: boolean; onStart: () => void;
}) {
  const router = useRouter();
  const progress = nextUnlock ? (nextUnlock.price - nextUnlock.missing) / nextUnlock.price : 0;

  return (
    <View style={styles.panel}>
      {nextUnlock && (
        <View style={styles.goal}>
          <ProgressBar value={progress} />
          <View style={styles.goalRow}>
            <Text style={styles.goalText} numberOfLines={1}>Next: {titleCase(nextUnlock.name)}</Text>
            <Text style={[styles.goalText, { color: COLORS.gold, flexShrink: 0 }]}>
              {nextUnlock.missing === 0
                ? 'Ready to buy'
                : nextUnlock.currency === 'cash' ? `$${formatNumber(nextUnlock.missing)} to go` : `${formatNumber(nextUnlock.missing)} diamonds to go`}
            </Text>
          </View>
        </View>
      )}

      <Button label="START HEIST" color={COLORS.target} onPress={onStart} />
      <View style={{ height: 8 }} />
      <Button small outline label={isDailyDone ? 'Daily Vault: done for today' : 'Daily Vault: one try today'} color={isDailyDone ? COLORS.quiet : COLORS.gold} onPress={() => router.push('/daily' as any)} />

      <View style={styles.tabs}>
        {TABS.map(({ label, route, icon }) => (
          <TouchableOpacity key={label} accessibilityRole="button" onPress={() => router.push(route as any)} style={styles.tab}>
            <Icon name={icon} color={COLORS.quiet} size={26} thickness={1.8} />
            <Text style={styles.tabText}>{label}</Text>
            {label === 'Missions' && missionBadge > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{missionBadge}</Text></View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  titleBox: { position: 'absolute', top: 58, width: '100%', alignItems: 'center', zIndex: 5 },
  title: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 44, letterSpacing: 1 },
  rank: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 15, marginTop: -4 },
  panel: { width: '100%', paddingHorizontal: 28 },
  goal: { marginBottom: 14 },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  goalText: { color: '#F3F5F7', fontFamily: FONT.medium, fontSize: 15, flexShrink: 1 },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, marginHorizontal: -12 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabText: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 12 },
  badge: { position: 'absolute', top: -2, right: 12, backgroundColor: '#E5352B', minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontFamily: FONT.bold },
});
