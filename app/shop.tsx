import React, { useState, useCallback, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import { RewardedAd, RewardedAdEventType, AdEventType, TestIds } from 'react-native-google-mobile-ads';

import { retryAdLoads } from '../adRetry';
import { loadAd } from '../ads';
import { Button } from '../components/Button';
import { PointerThumb } from '../components/Pointer';
import { PowerUpIcon } from '../components/PowerUpIcon';
import { DiamondIcon, Price } from '../components/Price';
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
  const router = useRouter();
  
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
      rewardedAd.show();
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
      missing: item.price - (item.currency === 'cash' ? bank : diamonds),
    };
  };

  const renderStatus = (item: Skin | World) => {
    const { isEquipped, isOwned, boss } = getItem(item);
    if (isEquipped) return <Text style={[styles.status, { color: COLORS.gold }]}>Equipped</Text>;
    if (isOwned) return <Text style={styles.status}>Owned</Text>;
    if (boss) return <Text style={[styles.status, { color: '#B4BBC3' }]}>Boss prize</Text>;
    return <Price amount={item.price} currency={item.currency} />;
  };

  const renderBuy = (price: number, currency: 'cash' | 'diamond', canBuy: boolean, buy: () => void) => (
    <Button
      small disabled={!canBuy} color={COLORS.target} onPress={buy}
      label={`Buy ${currency === 'cash' ? '$' : ''}${price.toLocaleString()}`}
      icon={currency === 'diamond' && <DiamondIcon color="#063A28" size={17} />}
    />
  );

  const renderAction = (item: Skin | World, buy: () => void, equip: () => void) => {
    const { isEquipped, isOwned, boss, missing } = getItem(item);
    if (isEquipped) return <Button small outline disabled label="Equipped" color="#FFFFFF" onPress={equip} />;
    if (isOwned) return <Button small label="Equip" color="#FFFFFF" onPress={equip} />;
    if (boss) return <Text style={styles.note}>Beat {titleCase(boss.name)} to win it</Text>;
    return (
      <>
        {renderBuy(item.price, item.currency, missing <= 0, buy)}
        {missing > 0 && <Text style={styles.note}>{item.currency === 'cash' && '$'}{missing.toLocaleString()} more to go</Text>}
      </>
    );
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
    const total = power.price * qty;
    const canBuy = (power.currency === 'cash' ? bank : diamonds) >= total;
    return (
      <View key={power.id} style={styles.powerCard}>
        <View style={styles.powerTop}>
          <View style={[styles.powerIcon, { borderColor: power.color }]}><PowerUpIcon id={power.id} color={power.color} size={30} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.powerName}>{titleCase(power.name)}</Text>
            <Text style={styles.powerText}>{power.desc}</Text>
          </View>
          <Text style={styles.powerCount}>x{inventory[power.id] || 0}</Text>
        </View>
        <View style={styles.powerRow}>
          <TouchableOpacity accessibilityLabel="Less" onPress={() => setQty(power, qty - 1)} style={styles.qtyButton}><Text style={styles.qtyText}>-</Text></TouchableOpacity>
          <Text style={styles.qtyValue} numberOfLines={1} adjustsFontSizeToFit>{qty}</Text>
          <TouchableOpacity accessibilityLabel="More" onPress={() => setQty(power, qty + 1)} style={styles.qtyButton}><Text style={styles.qtyText}>+</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setQty(power, getMaxQty(power))} style={styles.qtyButton}><Text style={[styles.qtyText, { fontSize: 14 }]}>Max</Text></TouchableOpacity>
          <View style={{ flex: 1 }}>
            {renderBuy(total, power.currency, canBuy, () => buyPowerUp(power, qty))}
          </View>
        </View>
        {adLoaded && <Button small outline label="Watch an ad for 1 free" color={COLORS.gold} onPress={() => handleWatchAdForPowerUp(power.id)} />}
      </View>
    );
  };

  const rarity = getRarity(shownSkin);
  const isSkinTab = activeTab === 'skins';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}>
          <Svg width={26} height={26} viewBox="0 0 24 24">
            <Path d="M15 4L7 12L15 20" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.title}>Shop</Text>
        <View style={styles.money}>
          <Price amount={bank} currency="cash" size={18} />
          <Price amount={diamonds} currency="diamond" size={18} />
        </View>
      </View>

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

      <View style={styles.tabs}>
        {TABS.map(([id, label]) => (
          <TouchableOpacity key={id} accessibilityRole="button" onPress={() => setActiveTab(id)} style={[styles.tab, activeTab === id && styles.tabActive]}>
            <Text style={[styles.tabText, activeTab === id && { color: '#14100A' }]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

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
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>It is in your bag</Text>
            <Text style={styles.modalText}>During a heist, tap the Arsenal bag in the lower right corner to use it.</Text>
            <Button small label="Got it" color={COLORS.target} onPress={() => setPowerUpTutorialVisible(false)} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#07090C' },
  header: { flexDirection: 'row', alignItems: 'center', height: 56, paddingRight: 20 },
  back: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 28, flex: 1 },
  money: { flexDirection: 'row', gap: 14 },
  preview: { height: 200, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', paddingHorizontal: 12, gap: 12 },
  previewInfo: { flex: 1, backgroundColor: 'rgba(5,6,10,0.76)', borderRadius: 16, padding: 12, minHeight: 150 },
  previewName: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 21 },
  previewText: { color: '#D5DAE0', fontFamily: FONT.medium, fontSize: 14, marginTop: 2 },
  previewAction: { marginTop: 'auto', paddingTop: 8 },
  note: { color: '#D5DAE0', fontFamily: FONT.medium, fontSize: 13, textAlign: 'center', marginTop: 4 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  tab: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#171B21' },
  tabActive: { backgroundColor: COLORS.gold },
  tabText: { color: '#D5DAE0', fontFamily: FONT.semibold, fontSize: 15 },
  list: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, paddingBottom: 40 },
  section: { width: '100%', fontFamily: FONT.bold, fontSize: 17, marginHorizontal: 4, marginTop: 10, marginBottom: 2 },
  card: { width: '31.3%', margin: '1%', borderRadius: 14, borderWidth: 1.5, borderColor: '#333B45', backgroundColor: '#12161B', alignItems: 'center', padding: 6, paddingBottom: 10 },
  cardPicked: { borderColor: '#FFFFFF', borderWidth: 2.5, padding: 5, paddingBottom: 9 },
  cardPicture: { width: '100%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: '#1D2229' },
  cardName: { color: '#FFFFFF', fontFamily: FONT.semibold, fontSize: 13, marginTop: 6, marginBottom: 2 },
  status: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 14 },
  powerCard: { width: '100%', backgroundColor: '#12161B', borderWidth: 1.5, borderColor: '#333B45', borderRadius: 16, padding: 14, gap: 12, marginBottom: 12 },
  powerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  powerIcon: { width: 54, height: 54, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#07090C' },
  powerName: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 18 },
  powerText: { color: '#D5DAE0', fontFamily: FONT.medium, fontSize: 14 },
  powerCount: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 20 },
  powerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyButton: { minWidth: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#262C34' },
  qtyText: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 20 },
  qtyValue: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 18, width: 32, textAlign: 'center' },
  modalOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  modal: { width: '82%', backgroundColor: '#12161B', borderWidth: 1.5, borderColor: COLORS.target, borderRadius: 20, padding: 22, gap: 12 },
  modalTitle: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 24, textAlign: 'center' },
  modalText: { color: '#D5DAE0', fontFamily: FONT.medium, fontSize: 16, lineHeight: 22, textAlign: 'center' },
});
