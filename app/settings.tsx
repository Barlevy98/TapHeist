import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Linking, Switch, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as StoreReview from 'expo-store-review';
import { useRouter, useFocusEffect } from 'expo-router';
import { STORAGE_KEYS, loadHapticsEnabled, setHapticsEnabledCache, hapticImpact } from '../gameHelpers';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { Button } from '../components/Button';
import { Icon, IconName } from '../components/Icon';
import { Card, Popup, Screen, TEXT } from '../components/Screen';
import { COLORS } from '../theme';

const SUPPORT_EMAIL = 'fixra.partners@gmail.com';
const IOS_APP_ID = '6771778269'; 

export default function SettingsScreen() {
  const router = useRouter();
  const [showResetWarning, setShowResetWarning] = useState(false);
  const [hapticsOn, setHapticsOn] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadHapticsEnabled().then(setHapticsOn);
    }, [])
  );

  const toggleHaptics = async (value: boolean) => {
    setHapticsOn(value);
    setHapticsEnabledCache(value);
    await SecureStore.setItemAsync(STORAGE_KEYS.hapticsEnabled, value ? 'true' : 'false');
    if (value) await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleHardReset = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const keys = Object.values(STORAGE_KEYS);
    for (const key of keys) {
      await SecureStore.deleteItemAsync(key);
    }
    setShowResetWarning(false);
    router.dismissTo('/');
  };

  const openPrivacyPolicy = () => {
    Linking.openURL(
      'https://quirky-match-61c.notion.site/Tap-Heist-Privacy-Policy-36a45f65405f80a199b4d838b9373056?source=copy_link'
    );
  };

  const requestReview = async () => {
    await hapticImpact(Haptics.ImpactFeedbackStyle.Light);
    if (await StoreReview.isAvailableAsync()) {
      await StoreReview.requestReview();
    } else if (Platform.OS === 'ios' && IOS_APP_ID) {
      // לאפל: פותח את עמוד האפליקציה ב-App Store
      Linking.openURL(`https://apps.apple.com/app/id${IOS_APP_ID}?action=write-review`);
    } else if (Platform.OS === 'android') {
      // לאנדרואיד: מזהה אוטומטית שזה אנדרואיד ופותח את גוגל פליי
      Linking.openURL(`market://details?id=com.tapheist.app`);
    } else {
      Linking.openURL('https://apps.apple.com/');
    }
  };

  const openSupport = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Tap%20Heist%20Support`);
  };

  const links: { icon: IconName; label: string; onPress: () => void }[] = [
    { icon: 'star', label: 'Rate the game', onPress: requestReview },
    { icon: 'mail', label: 'Contact us', onPress: openSupport },
    { icon: 'document', label: 'Privacy policy', onPress: openPrivacyPolicy },
  ];

  return (
    <Screen title="Settings">
      <View style={styles.list}>
        <Card style={styles.row}>
          <Icon name="haptics" color={COLORS.text} size={24} />
          <Text style={styles.label}>Vibration</Text>
          <Switch accessibilityLabel="Vibration" value={hapticsOn} onValueChange={toggleHaptics} trackColor={{ false: COLORS.raised, true: COLORS.target }} />
        </Card>
        {links.map(({ icon, label, onPress }) => (
          <TouchableOpacity key={label} accessibilityRole="button" onPress={onPress}>
            <Card style={styles.row}>
              <Icon name={icon} color={COLORS.text} size={24} />
              <Text style={styles.label}>{label}</Text>
            </Card>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            setShowResetWarning(true);
          }}
        >
          <Card style={styles.row}>
            <Icon name="trash" color={DANGER_TEXT} size={24} />
            <Text style={[styles.label, { color: DANGER_TEXT }]}>Factory Reset</Text>
          </Card>
        </TouchableOpacity>
        <Text style={[TEXT.small, { textAlign: 'center' }]}>Version {Constants.expoConfig?.version}</Text>
      </View>

      {showResetWarning && (
        <Popup title="Delete everything?" color={COLORS.danger}>
          <Text style={[TEXT.body, { textAlign: 'center' }]}>Your money, diamonds, pointers, worlds and records will be deleted. This cannot be undone.</Text>
          <Button small label="Delete everything" color={COLORS.danger} onPress={handleHardReset} />
          <Button small outline label="Cancel" color={COLORS.text} onPress={() => setShowResetWarning(false)} />
        </Popup>
      )}
    </Screen>
  );
}

const DANGER_TEXT = '#FF7A7A';

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  label: { ...TEXT.heading, flex: 1 },
});
