import React from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { contrast, FONT, mixColors } from '../theme';

// The one button of the game: solid with a pressed edge, or an outline.
export function Button({ label, onPress, color, outline = false, small = false, disabled = false, icon }: {
  label: string; onPress: () => void; color: string; outline?: boolean; small?: boolean; disabled?: boolean; icon?: React.ReactNode;
}) {
  const dark = mixColors(color, '#000000', 0.88);
  const textColor = outline ? color : contrast(dark, color) > contrast('#FFFFFF', color) ? dark : '#FFFFFF';
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        small && styles.small,
        outline ? { borderWidth: 1.5, borderColor: color } : { backgroundColor: color, borderBottomWidth: 5, borderBottomColor: mixColors(color, '#000000', 0.45) },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={[styles.label, small && styles.smallLabel, { color: textColor }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
      {icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: { width: '100%', flexDirection: 'row', gap: 6, minHeight: Dimensions.get('window').height < 720 ? 54 : 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  small: { minHeight: 46 },
  label: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 23, letterSpacing: 0.5 },
  smallLabel: { fontSize: 17 },
});
