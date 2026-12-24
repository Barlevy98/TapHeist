import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { FONT } from '../theme';
import Svg, { Path, Rect } from 'react-native-svg';
import { Icon } from './Icon';

export default function TacticalArsenal({
  gameState,
  inventory,
  isInventoryOpen,
  toggleInventory,
  activateShield,
  activateFreeze,
  activateFocus,
  usedPowers,
  bagItem1Style,
  bagItem2Style,
  bagItem3Style
}: any) {
  if (gameState !== 'PLAYING' && gameState !== 'BOSS_BATTLE') return null;

  const isOff = (id: string) => inventory[id] === 0 || usedPowers.includes(id);

  return (
    <View style={styles.arsenalContainer} pointerEvents="box-none">
      <Animated.View style={[styles.tacticalBtnWrapper, bagItem3Style]} pointerEvents={isInventoryOpen ? "auto" : "none"}>
        <TouchableOpacity accessibilityLabel="Precision Focus" style={[styles.tacticalBtn, isOff('precision_focus') && { opacity: 0.3 }]} onPress={activateFocus} disabled={isOff('precision_focus')}>
          <Icon thickness={2.5} name="precision_focus" color="#FFCC00" size={22} />
          <Text style={[styles.powerCount, { color: '#FFCC00' }]}>{inventory.precision_focus}</Text>
        </TouchableOpacity>
      </Animated.View>

      <Animated.View style={[styles.tacticalBtnWrapper, bagItem2Style]} pointerEvents={isInventoryOpen ? "auto" : "none"}>
        <TouchableOpacity accessibilityLabel="Time Freeze" style={[styles.tacticalBtn, isOff('time_freeze') && { opacity: 0.3 }]} onPress={activateFreeze} disabled={isOff('time_freeze')}>
          <Icon thickness={2.5} name="time_freeze" color="#00FFFF" size={22} />
          <Text style={[styles.powerCount, { color: '#00FFFF' }]}>{inventory.time_freeze}</Text>
        </TouchableOpacity>
      </Animated.View>

      <Animated.View style={[styles.tacticalBtnWrapper, bagItem1Style]} pointerEvents={isInventoryOpen ? "auto" : "none"}>
        <TouchableOpacity accessibilityLabel="Smart Shield" style={[styles.tacticalBtn, isOff('smart_shield') && { opacity: 0.3 }]} onPress={activateShield} disabled={isOff('smart_shield')}>
          <Icon thickness={2.5} name="smart_shield" color="#00FF66" size={22} />
          <Text style={[styles.powerCount, { color: '#00FF66' }]}>{inventory.smart_shield}</Text>
        </TouchableOpacity>
      </Animated.View>

      <TouchableOpacity onPress={toggleInventory} style={[styles.bagButton, isInventoryOpen && { borderColor: '#00FF66', shadowColor: '#00FF66' }]}>
        <Svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={isInventoryOpen ? "#00FF66" : "#FFF"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {isInventoryOpen ? (
            <>
              <Path d="M18 6L6 18" />
              <Path d="M6 6l12 12" />
            </>
          ) : (
            <>
              <Rect x="3" y="8" width="18" height="12" rx="2" ry="2" />
              <Path d="M16 8V6a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
              <Path d="M12 12v4" />
              <Path d="M10 14h4" />
            </>
          )}
        </Svg>
        {!isInventoryOpen && <Text style={styles.bagText}>Arsenal</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  arsenalContainer: { position: 'absolute', bottom: 30, right: 30, alignItems: 'center', justifyContent: 'flex-end', zIndex: 100 },
  bagButton: { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(10,10,15,0.95)', borderWidth: 1.5, borderColor: '#444', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.8, shadowRadius: 10, zIndex: 10 },
  bagText: { color: '#D5DAE0', fontSize: 12, fontFamily: FONT.semibold, marginTop: 1 },
  tacticalBtnWrapper: { alignItems: 'center', justifyContent: 'center' },
  tacticalBtn: { backgroundColor: 'rgba(15,15,20,0.95)', paddingVertical: 10, paddingHorizontal: 8, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', minWidth: 55, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.8, shadowRadius: 6 },
  powerCount: { fontSize: 13, fontFamily: FONT.bold, letterSpacing: 1, marginTop: 4 },
});