import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS, FONT } from '../theme';

export const DiamondIcon = ({ color, size = 18 }: { color: string; size?: number }) => (
  <Svg viewBox="0 0 24 24" width={size} height={size}>
    <Path d="M5 5L19 5L24 11L12 23L0 11Z" fill={color} />
  </Svg>
);

export function Price({ amount, currency, size = 15 }: { amount: number; currency: 'cash' | 'diamond'; size?: number }) {
  const isCash = currency === 'cash';
  return (
    <View style={styles.row}>
      {!isCash && <DiamondIcon color={COLORS.diamond} size={size * 0.9} />}
      <Text style={[styles.text, { fontSize: size, color: isCash ? COLORS.target : COLORS.diamond }]}>{isCash && '$'}{amount.toLocaleString()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontFamily: FONT.bold },
});
