import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { RewardedAd, RewardedAdEventType, AdEventType, TestIds } from 'react-native-google-mobile-ads';

import { retryAdLoads } from '../adRetry';
import { loadAd, showAd } from '../ads';
import { playSound, resumeMusic } from '../sound';
import { Button } from '../components/Button';
import { PointerThumb } from '../components/Pointer';
import { IconName } from '../components/Icon';
import { BuyButton, Price } from '../components/Price';
import { Card, IconBox, Popup, Screen, Tabs, TEXT } from '../components/Screen';
import { VaultPreview } from '../components/VaultPreview';
import { WorldScene, WorldThumb } from '../components/WorldScene';
import { BOSSES, getRarity, SKINS, WORLDS, POWER_UPS, Rarity, Skin, World, PowerUp } from '../gamedata';
import { getPowerUpInventory, addPowerUp, titleCase } from '../gameHelpers';
import { COLORS, FONT, RARITY_COLORS } from '../theme';

const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const TABS = [['skins', 'Pointers'], ['worlds', 'Worlds'], ['powerups', 'Power-ups']] as const;

const adUnitId = __DEV__ 
  ? TestIds.REWARDED 
  : (Platform.OS === 'ios' ? 'ca-app-pub-9244809721385064/8775411934' : 'ca-app-pub-9244809721385064/5943204821'); 

const rewardedAd = RewardedAd.createForAdRequest(adUnitId, {
  requestNonPersonalizedAdsOnly: true, // חובה לילדים: ללא מעקב מותאם אישית בחנות
});

export default function ShopScreen() {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number][0]>('skins');
  const [pickedSkin, setPickedSkin] = useState<string | null>(null);
  const [pickedWorld, setPickedWorld] = useState<string | null>(null);
  
  const [bank, setBank] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>(['white']);
  const [defeatedBosses, setDefeatedBosses] = useState<string[]>([]);
  const [equippedSkin, setEquippedSkin] = useState('white');
  
  const [unlockedWorlds, setUnlockedWorlds] = useState<string[]>(['darknet']);
  const [equippedWorld, setEquippedWorld] = useState('darknet');

  const [inventory, setInventory] = useState<Record<string, number>>({
    smart_shield: 0, time_freeze: 0, precision_focus: 0
  });

  const [buyQuantities, setBuyQuantities] = useState<Record<string, number>>({});
  
  const [powerUpTutorialVisible, setPowerUpTutorialVisible] = useState(false);

  const [adLoaded, setAdLoaded] = useState(rewardedAd.loaded);
  const [pendingRewardId, setPendingRewardId] = useState<string | null>(null);

  useEffect(() => {
    setAdLoaded(rewardedAd.loaded);

    const unsubscribeLoaded = rewardedAd.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setAdLoaded(true);
    });
    
    const unsubscribeEarned = rewardedAd.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      async () => {
        if (pendingRewardId) {
          const newVal = await addPowerUp(pendingRewardId, 1);
          setInventory(prev => ({ ...prev, [pendingRewardId]: newVal }));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          
          checkPowerUpTutorial();

          setPendingRewardId(null);
        }
      }
    );

    const unsubscribeClosed = rewardedAd.addAdEventListener(AdEventType.CLOSED, () => {
      resumeMusic();
      setAdLoaded(false);
      setPendingRewardId(null);
      loadAd(rewardedAd);
    });

    loadAd(rewardedAd);

    return () => {
      unsubscribeLoaded();
      unsubscribeEarned();
      unsubscribeClosed();
    };
  }, [pendingRewardId]);

  useEffect(() => retryAdLoads(rewardedAd), []);

  useFocusEffect(
    useCallback(() => {
      loadSavedData();
    }, [])
  );

  const loadSavedData = async () => {
    try {
      const savedBank = await SecureStore.getItemAsync('vault_bank');
      const savedDiamonds = await SecureStore.getItemAsync('vault_diamonds');
      const savedUnlockedSkins = await SecureStore.getItemAsync('vault_unlocked_skins');
      const savedEquippedSkin = await SecureStore.getItemAsync('vault_equipped_skin');
      const savedUnlockedWorlds = await SecureStore.getItemAsync('vault_unlocked_worlds');
      const savedEquippedWorld = await SecureStore.getItemAsync('vault_equipped_world');

      if (savedBank !== null) setBank(Number(savedBank));
      if (savedDiamonds !== null) setDiamonds(Number(savedDiamonds));
      const savedDefeated = await SecureStore.getItemAsync('vault_defeated_bosses');
      if (savedDefeated !== null) setDefeatedBosses(JSON.parse(savedDefeated));
      if (savedUnlockedSkins !== null) setUnlockedSkins(JSON.parse(savedUnlockedSkins));
      if (savedEquippedSkin !== null) setEquippedSkin(savedEquippedSkin);
      if (savedUnlockedWorlds !== null) setUnlockedWorlds(JSON.parse(savedUnlockedWorlds));
      if (savedEquippedWorld !== null) setEquippedWorld(savedEquippedWorld);

      const inv = await getPowerUpInventory();
      setInventory(inv);
    } catch (e) { console.log('Error loading data', e); }
  };

  const checkPowerUpTutorial = async () => {
    const hasSeen = await SecureStore.getItemAsync('has_seen_powerup_tutorial');
    if (hasSeen !== 'true') {
      setPowerUpTutorialVisible(true);
      await SecureStore.setItemAsync('has_seen_powerup_tutorial', 'true');
    }
  };

  const getQty = (id: string) => buyQuantities[id] || 1;
  
  const getMaxQty = ({ price, currency }: PowerUp) => Math.max(1, Math.floor((currency === 'cash' ? bank : diamonds) / price));

  const setQty = (power: PowerUp, qty: number) => {
    setBuyQuantities(prev => ({ ...prev, [power.id]: Math.min(getMaxQty(power), Math.max(1, qty)) }));
  };

  const ownsSkin = (skin: Skin) => unlockedSkins.includes(skin.id) || (!!skin.bossId && defeatedBosses.includes(skin.bossId));

  // Takes the price from the player's money. Returns false, and takes nothing, if there is not enough.
  const pay = async (price: number, currency: 'cash' | 'diamond') => {
    const left = (currency === 'cash' ? bank : diamonds) - price;
    if (left < 0) return false;
    if (currency === 'cash') setBank(left); else setDiamonds(left);
    playSound('buy');
    await SecureStore.setItemAsync(currency === 'cash' ? 'vault_bank' : 'vault_diamonds', left.toString());
    return true;
  };

  const equipSkin = async (id: string) => {
    setEquippedSkin(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await SecureStore.setItemAsync('vault_equipped_skin', id);
  };

  const equipWorld = async (id: string) => {
    setEquippedWorld(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await SecureStore.setItemAsync('vault_equipped_world', id);
  };

  const buySkin = async (skin: Skin) => {
    if (skin.bossId || ownsSkin(skin) || !(await pay(skin.price, skin.currency))) return;
    const unlocked = [...unlockedSkins, skin.id];
    setUnlockedSkins(unlocked);
    await SecureStore.setItemAsync('vault_unlocked_skins', JSON.stringify(unlocked));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await equipSkin(skin.id);
  };

  const buyWorld = async (world: World) => {
    if (unlockedWorlds.includes(world.id) || !(await pay(world.price, world.currency))) return;
    const unlocked = [...unlockedWorlds, world.id];
    setUnlockedWorlds(unlocked);
    await SecureStore.setItemAsync('vault_unlocked_worlds', JSON.stringify(unlocked));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await equipWorld(world.id);
  };

  const buyPowerUp = async (power: PowerUp, qty: number) => {
    if (!(await pay(power.price * qty, power.currency))) return;
    const newVal = await addPowerUp(power.id, qty);
    setInventory(prev => ({ ...prev, [power.id]: newVal }));
    setQty(power, 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    checkPowerUpTutorial();
  };

  const handleWatchAdForPowerUp = (powerUpId: string) => {
    if (adLoaded) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPendingRewardId(powerUpId);
      showAd(rewardedAd).catch((e) => console.log('No ad', e));
    }
  };

  const shownSkin = SKINS.find((s) => s.id === (pickedSkin ?? equippedSkin)) ?? SKINS[0];
  const shownWorld = WORLDS.find((w) => w.id === (pickedWorld ?? equippedWorld)) ?? WORLDS[0];

  // The state of an item in the shop. Every card and the preview read it from here.
  const getItem = (item: Skin | World) => {
    const isSkin = 'trail' in item;
    const boss = isSkin ? BOSSES.find((b) => b.id === item.bossId) : undefined;
    return {
      isEquipped: (isSkin ? equippedSkin : equippedWorld) === item.id,
      isOwned: isSkin ? ownsSkin(item) : unlockedWorlds.includes(item.id),
      boss,
    };
  };

  const renderStatus = (item: Skin | World) => {
    const { isEquipped, isOwned, boss } = getItem(item);
    if (isEquipped) return <Text style={[styles.status, { color: COLORS.gold }]}>Equipped</Text>;
    if (isOwned) return <Text style={styles.status}>Owned</Text>;
    if (boss) return <Text style={[styles.status, { color: '#B4BBC3' }]}>Boss prize</Text>;
    return <Price amount={item.price} currency={item.currency} />;
  };

  const renderAction = (item: Skin | World, buy: () => void, equip: () => void) => {
    const { isEquipped, isOwned, boss } = getItem(item);
    if (isEquipped) return <Button small outline disabled label="Equipped" color="#FFFFFF" onPress={equip} />;
    if (isOwned) return <Button small label="Equip" color="#FFFFFF" onPress={equip} />;
    if (boss) return <Text style={styles.note}>Beat {titleCase(boss.name)} to win it</Text>;
    return <BuyButton price={item.price} currency={item.currency} funds={{ bank, diamonds }} onPress={buy} />;
  };

  const renderSkinCard = (skin: Skin) => {
    const frame = RARITY_COLORS[getRarity(skin)];
    return (
      <TouchableOpacity
        key={skin.id} accessibilityRole="button" accessibilityLabel={titleCase(skin.name)} activeOpacity={0.8} onPress={() => setPickedSkin(skin.id)}
        style={[styles.card, { borderColor: frame, backgroundColor: `${frame}1F` }, shownSkin.id === skin.id && styles.cardPicked]}
      >
        <View style={styles.cardPicture}><PointerThumb skin={skin} /></View>
        <Text style={styles.cardName} numberOfLines={1} adjustsFontSizeToFit>{titleCase(skin.name)}</Text>
        {renderStatus(skin)}
      </TouchableOpacity>
    );
  };

  const renderWorldCard = (world: World) => (
    <TouchableOpacity
      key={world.id} accessibilityRole="button" accessibilityLabel={titleCase(world.name)} activeOpacity={0.8} onPress={() => setPickedWorld(world.id)}
      style={[styles.card, shownWorld.id === world.id && styles.cardPicked]}
    >
      <View style={styles.cardPicture}><WorldThumb worldId={world.id} /></View>
      <Text style={styles.cardName} numberOfLines={1} adjustsFontSizeToFit>{titleCase(world.name)}</Text>
      {renderStatus(world)}
    </TouchableOpacity>
  );

  const renderPowerUp = (power: PowerUp) => {
    const qty = getQty(power.id);
    return (
      <Card key={power.id} style={{ marginBottom: 12 }}>
        <View style={styles.powerTop}>
          <IconBox name={power.id as IconName} color={power.color} />
          <View style={{ flex: 1 }}>
            <Text style={TEXT.heading}>{titleCase(power.name)}</Text>
            <Text style={TEXT.body}>{power.desc}</Text>
          </View>
          <Text style={TEXT.value}>x{inventory[power.id] || 0}</Text>
        </View>
        <View style={styles.powerRow}>
          <TouchableOpacity accessibilityLabel="Less" onPress={() => setQty(power, qty - 1)} style={styles.qtyButton}><Text style={styles.qtyText}>-</Text></TouchableOpacity>
          <Text style={styles.qtyValue} numberOfLines={1} adjustsFontSizeToFit>{qty}</Text>
          <TouchableOpacity accessibilityLabel="More" onPress={() => setQty(power, qty + 1)} style={styles.qtyButton}><Text style={styles.qtyText}>+</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setQty(power, getMaxQty(power))} style={styles.qtyButton}><Text style={[styles.qtyText, { fontSize: 14 }]}>Max</Text></TouchableOpacity>
          <View style={{ flex: 1 }}>
            <BuyButton price={power.price * qty} currency={power.currency} funds={{ bank, diamonds }} onPress={() => buyPowerUp(power, qty)} />
          </View>
        </View>
        {adLoaded && <Button small outline label="Watch an ad for 1 free" color={COLORS.gold} onPress={() => handleWatchAdForPowerUp(power.id)} />}
      </Card>
    );
  };

  const rarity = getRarity(shownSkin);
  const isSkinTab = activeTab === 'skins';

  return (
    <Screen title="Shop" money={{ bank, diamonds }}>
      {activeTab !== 'powerups' && (
        <View style={styles.preview}>
          <WorldScene worldId={isSkinTab ? equippedWorld : shownWorld.id} isStill />
          <VaultPreview worldId={isSkinTab ? equippedWorld : shownWorld.id} skin={isSkinTab ? shownSkin : SKINS.find((s) => s.id === equippedSkin) ?? SKINS[0]} size={176} />
          <View style={styles.previewInfo}>
            <Text style={styles.previewName} numberOfLines={2} adjustsFontSizeToFit>{titleCase((isSkinTab ? shownSkin : shownWorld).name)}</Text>
            {isSkinTab
              ? <Text style={[styles.previewText, { color: RARITY_COLORS[rarity] }]}>{titleCase(rarity)}</Text>
              : <Text style={styles.previewText}>{shownWorld.trait}</Text>}
            <View style={styles.previewAction}>
              {isSkinTab
                ? renderAction(shownSkin, () => buySkin(shownSkin), () => equipSkin(shownSkin.id))
                : renderAction(shownWorld, () => buyWorld(shownWorld), () => equipWorld(shownWorld.id))}
            </View>
          </View>
        </View>
      )}

      <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />

      <ScrollView key={activeTab} style={{ flex: 1 }} contentContainerStyle={styles.list}>
        {isSkinTab && RARITIES.map((level) => (
          <React.Fragment key={level}>
            <Text style={[styles.section, { color: RARITY_COLORS[level] }]}>{titleCase(level)}</Text>
            {SKINS.filter((s) => getRarity(s) === level).map(renderSkinCard)}
          </React.Fragment>
        ))}
        {activeTab === 'worlds' && WORLDS.map(renderWorldCard)}
        {activeTab === 'powerups' && POWER_UPS.map(renderPowerUp)}
      </ScrollView>

      {powerUpTutorialVisible && (
        <Popup title="It is in your bag">
          <Text style={[TEXT.body, { textAlign: 'center' }]}>During a heist, tap the Arsenal bag in the lower right corner to use it.</Text>
          <Button small label="Got it" color={COLORS.target} onPress={() => setPowerUpTutorialVisible(false)} />
        </Popup>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { height: 200, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', paddingHorizontal: 12, gap: 12 },
  previewInfo: { flex: 1, backgroundColor: 'rgba(5,6,10,0.76)', borderRadius: 16, padding: 12, minHeight: 150 },
  previewName: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 21 },
  previewText: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 14, marginTop: 2 },
  previewAction: { marginTop: 'auto', paddingTop: 8 },
  note: { color: COLORS.quiet, fontFamily: FONT.medium, fontSize: 13, textAlign: 'center', marginTop: 4 },
  list: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingBottom: 40 },
  section: { width: '100%', fontFamily: FONT.bold, fontSize: 17, marginHorizontal: 4, marginTop: 10, marginBottom: 2 },
  card: { width: '31.3%', margin: '1%', borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.line, backgroundColor: COLORS.card, alignItems: 'center', padding: 6, paddingBottom: 10 },
  cardPicked: { borderColor: '#FFFFFF', borderWidth: 2.5, padding: 5, paddingBottom: 9 },
  cardPicture: { width: '100%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: '#1D2229' },
  cardName: { color: '#FFFFFF', fontFamily: FONT.semibold, fontSize: 13, marginTop: 6, marginBottom: 2 },
  status: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 14 },
  powerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  powerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyButton: { minWidth: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.raised },
  qtyText: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 20 },
  qtyValue: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 18, width: 32, textAlign: 'center' },
});
