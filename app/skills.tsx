import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { IconName } from '../components/Icon';
import { BuyButton } from '../components/Price';
import { Card, IconBox, Screen, TEXT } from '../components/Screen';
import { SKILLS, Skill, SkillLevel } from '../gamedata';
import { STORAGE_KEYS, getPlayerSkills, titleCase, upgradeSkillLevel, hapticNotification } from '../gameHelpers';
import { playSound } from '../sound';
import { COLORS } from '../theme';

export default function SkillsScreen() {
  const [bank, setBank] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  const [skills, setSkills] = useState<Record<string, number>>({});

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      const savedBank = await SecureStore.getItemAsync(STORAGE_KEYS.bank);
      const savedDiamonds = await SecureStore.getItemAsync(STORAGE_KEYS.diamonds);
      if (savedBank) setBank(Number(savedBank));
      if (savedDiamonds) setDiamonds(Number(savedDiamonds));
      
      const loadedSkills = await getPlayerSkills();
      setSkills(loadedSkills);
    } catch (e) { 
      console.log('Error loading skills data', e); 
    }
  };

  const handleUpgrade = async (skill: Skill, next: SkillLevel) => {
    const isCash = next.currency === 'cash';
    const left = (isCash ? bank : diamonds) - next.cost;
    if (left < 0) return;
    if (isCash) setBank(left); else setDiamonds(left);
    await SecureStore.setItemAsync(isCash ? STORAGE_KEYS.bank : STORAGE_KEYS.diamonds, left.toString());

    playSound('buy');
    const newLevel = await upgradeSkillLevel(skill.id);
    setSkills(prev => ({ ...prev, [skill.id]: newLevel }));
    hapticNotification(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <Screen title="Upgrades" money={{ bank, diamonds }}>
      <ScrollView contentContainerStyle={styles.list}>
        {SKILLS.map((skill) => {
          const level = skills[skill.id] || 0;
          const now = skill.levels.find((l) => l.level === level);
          const next = skill.levels.find((l) => l.level === level + 1);
          const color = SKILL_COLORS[skill.id];
          const format = (value = 0) => (skill.id === 'base_multiplier' ? `x${value}` : `+${value}%`);

          return (
            <Card key={skill.id}>
              <View style={styles.row}>
                <IconBox name={skill.id as IconName} color={color} />
                <View style={{ flex: 1 }}>
                  <Text style={TEXT.heading}>{titleCase(skill.name)}</Text>
                  <Text style={TEXT.small}>Level {level} of {skill.maxLevel}</Text>
                </View>
                <Text style={TEXT.value}>{format(now?.value)}</Text>
              </View>
              <Text style={TEXT.body}>{skill.desc}</Text>
              <View style={styles.levels}>
                {Array.from({ length: skill.maxLevel }, (_, i) => (
                  <View key={i} style={[styles.level, i < level && { backgroundColor: color }]} />
                ))}
              </View>
              {next ? (
                <>
                  <Text style={TEXT.body}>Next level: {format(next.value)}</Text>
                  <BuyButton verb="Upgrade" price={next.cost} currency={next.currency} funds={{ bank, diamonds }} onPress={() => handleUpgrade(skill, next)} />
                </>
              ) : (
                <Text style={[TEXT.heading, { color: COLORS.gold }]}>Top level</Text>
              )}
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const SKILL_COLORS: Record<string, string> = {
  zone_expansion: COLORS.target,
  diamond_luck: COLORS.diamond,
  base_multiplier: COLORS.gold,
};

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  levels: { flexDirection: 'row', gap: 5 },
  level: { flex: 1, height: 8, borderRadius: 4, backgroundColor: COLORS.raised },
});
