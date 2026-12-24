import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { COLORS, FONT } from '../theme';
import { Icon, IconName } from './Icon';
import { Price } from './Price';

// The frame of every menu screen: back button, title and the player's money.
export function Screen({ title, money, children }: { title: string; money?: { bank: number; diamonds: number }; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Icon name="back" color={COLORS.text} size={26} thickness={2.5} />
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {money && (
          <View style={styles.money}>
            <Price amount={money.bank} currency="cash" size={17} />
            <Price amount={money.diamonds} currency="diamond" size={17} />
          </View>
        )}
      </View>
      {children}
    </SafeAreaView>
  );
}

export function Tabs<T extends string>({ tabs, active, onChange }: { tabs: readonly (readonly [T, string])[]; active: T; onChange: (id: T) => void }) {
  return (
    <View style={styles.tabs}>
      {tabs.map(([id, label]) => (
        <TouchableOpacity key={id} accessibilityRole="button" onPress={() => onChange(id)} style={[styles.tab, active === id && { backgroundColor: COLORS.gold }]}>
          <Text style={[styles.tabText, active === id && { color: '#14100A' }]}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export const Card = ({ color = COLORS.line, style, children }: { color?: string; style?: ViewStyle; children: React.ReactNode }) => (
  <View style={[styles.card, { borderColor: color }, style]}>{children}</View>
);

export const IconBox = ({ name, color }: { name: IconName; color: string }) => (
  <View style={[styles.iconBox, { borderColor: color }]}><Icon name={name} color={color} size={28} /></View>
);

export const ProgressBar = ({ value, color = COLORS.gold }: { value: number; color?: string }) => (
  <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.min(1, Math.max(0, value)) * 100}%`, backgroundColor: color }]} /></View>
);

export function Popup({ title, color = COLORS.target, children }: { title: string; color?: string; children: React.ReactNode }) {
  return (
    <View style={styles.overlay}>
      <Card color={color} style={styles.popup}>
        <Text style={styles.popupTitle}>{title}</Text>
        {children}
      </Card>
    </View>
  );
}

// Text sizes shared by the menu screens. Nothing is smaller than 12.
export const TEXT = StyleSheet.create({
  heading: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 18 },
  body: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 15, lineHeight: 21 },
  small: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 13 },
  value: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 20 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', height: 60, paddingRight: 20 },
  back: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  title: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 28, flex: 1 },
  money: { alignItems: 'flex-end' },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  tab: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.raised },
  tabText: { color: COLORS.quiet, fontFamily: FONT.semibold, fontSize: 15 },
  card: { width: '100%', backgroundColor: COLORS.card, borderWidth: 1.5, borderRadius: 16, padding: 14, gap: 12 },
  iconBox: { width: 52, height: 52, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.2)' },
  barFill: { height: '100%', borderRadius: 4 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', zIndex: 200, padding: 28 },
  popup: { maxWidth: 360, padding: 22 },
  popupTitle: { color: COLORS.text, fontFamily: FONT.bold, fontSize: 24, textAlign: 'center' },
});
