import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FONT } from '../theme';

// Shortcuts for testing. Drawn only behind __DEV__, so it is never part of a store build.
export function DevPanel({ actions }: { actions: [label: string, run: () => void][] }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.box}>
      <TouchableOpacity onPress={() => setIsOpen(!isOpen)} style={styles.button}><Text style={styles.text}>DEV</Text></TouchableOpacity>
      {isOpen && actions.map(([label, run]) => (
        <TouchableOpacity key={label} onPress={() => { setIsOpen(false); run(); }} style={styles.button}>
          <Text style={styles.text}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', top: 150, left: 8, gap: 6, alignItems: 'flex-start', zIndex: 50 },
  button: { backgroundColor: 'rgba(5,6,10,0.85)', borderRadius: 8, borderWidth: 1, borderColor: '#5A6270', paddingHorizontal: 10, paddingVertical: 8 },
  text: { color: '#FFFFFF', fontFamily: FONT.semibold, fontSize: 13 },
});
