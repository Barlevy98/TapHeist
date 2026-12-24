import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { formatNumber, NextUnlock } from '../gameHelpers';
import { COLORS, FONT, isLightColor } from '../theme';
import { Button } from './Button';

const TABS = [
  { label: 'Shop', route: '/shop', icon: 'M4 8H20L18 20H6ZM8 8a4 4 0 018 0' },
  { label: 'Upgrades', route: '/skills', icon: 'M7 7H17V17H7ZM10 7V3M14 7V3M10 21V17M14 21V17M7 10H3M7 14H3M21 10H17M21 14H17' },
  { label: 'Bosses', route: '/bosses', icon: 'M12 3l8 4v6c0 4-4 7-8 8-4-1-8-4-8-8V7ZM9 11h.1M15 11h.1M9 16h6' },
  { label: 'Missions', route: '/missions', icon: 'M5 4H19V20H5ZM8 9h8M8 13h8M8 17h4' },
  { label: 'Profile', route: '/stats', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8ZM4 21c0-5 4-7 8-7s8 2 8 7' },
];

const titleCase = (text: string) => text.toLowerCase().replace(/(^|[\s.])\w/g, (c) => c.toUpperCase());

export function HomeTitle({ background, hackerRank }: { background: string; hackerRank: string }) {
  const isLight = isLightColor(background);
  return (
    <View style={styles.titleBox} pointerEvents="none">
      <Text style={[styles.title, isLight && { color: '#1C1C1E' }]}>TAP HEIST</Text>
      <Text style={[styles.rank, isLight && { color: '#3A4652' }]}>{titleCase(hackerRank ?? '')}</Text>
    </View>
  );
}

export function HomePanel({ background, nextUnlock, missionBadge, onStart }: {
  background: string; nextUnlock: NextUnlock | null; missionBadge: number; onStart: () => void;
}) {
  const router = useRouter();
  const isLight = isLightColor(background);
  const text = isLight ? '#1C1C1E' : '#F3F5F7';
  const quiet = isLight ? '#3A4652' : '#B4BBC3';
  const goal = isLight ? '#7A5200' : COLORS.gold;
  const progress = nextUnlock ? (nextUnlock.price - nextUnlock.missing) / nextUnlock.price : 0;

  return (
    <View style={styles.panel}>
      {nextUnlock && (
        <View style={styles.goal}>
          <View style={[styles.bar, { backgroundColor: isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.14)' }]}>
            <View style={[styles.barFill, { width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.goalRow}>
            <Text style={[styles.goalText, { color: text }]} numberOfLines={1}>Next: {titleCase(nextUnlock.name)}</Text>
            <Text style={[styles.goalText, { color: goal, flexShrink: 0 }]}>
              {nextUnlock.missing === 0
                ? 'Ready to buy'
                : nextUnlock.currency === 'cash' ? `$${formatNumber(nextUnlock.missing)} to go` : `${formatNumber(nextUnlock.missing)} diamonds to go`}
            </Text>
          </View>
        </View>
      )}

      <Button label="START HEIST" color={COLORS.target} onPress={onStart} />

      <View style={styles.tabs}>
        {TABS.map(({ label, route, icon }) => (
          <TouchableOpacity key={label} accessibilityRole="button" onPress={() => router.push(route as any)} style={styles.tab}>
            <Svg width={26} height={26} viewBox="0 0 24 24">
              <Path d={icon} fill="none" stroke={quiet} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Text style={[styles.tabText, { color: quiet }]}>{label}</Text>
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
  rank: { color: '#B4BBC3', fontFamily: FONT.medium, fontSize: 15, marginTop: -4 },
  panel: { width: '100%', paddingHorizontal: 28 },
  goal: { marginBottom: 20 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: COLORS.gold },
  goalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  goalText: { fontFamily: FONT.medium, fontSize: 15, flexShrink: 1 },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginHorizontal: -12 },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabText: { fontFamily: FONT.medium, fontSize: 12 },
  badge: { position: 'absolute', top: -2, right: 12, backgroundColor: '#E5352B', minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontFamily: FONT.bold },
});
