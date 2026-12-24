import React, { useState, useCallback, useRef, useEffect } from 'react';
import { StyleSheet, View, Dimensions, Share, Pressable, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  withRepeat,
  withDelay,
  ReduceMotion,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
  useAnimatedStyle,
} from 'react-native-reanimated';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { RewardedAd, RewardedAdEventType, InterstitialAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';

import { retryAdLoads } from '../adRetry';
import { GAMES_BETWEEN_ADS, loadAd, showAd } from '../ads';
import GameHeader from '../components/GameHeader';
import { DevPanel } from '../components/DevPanel';
import TacticalArsenal from '../components/TacticalArsenal';
import GameUI from '../components/GameUI';
import VaultRing from '../components/VaultRing';

import { SKINS, WORLDS, Skin, World, BOSSES, Boss } from '../gamedata';
import {
  STORAGE_KEYS,
  countClaimableMissions,
  getDailyRewardInfo,
  claimDailyReward,
  updateMaxBank,
  incrementTotalHeists,
  hapticImpact,
  hapticNotification,
  loadHapticsEnabled,
  getPowerUpInventory,
  addPowerUp,
  getNextUnlock,
  incrementWeeklyHeists,
  getHackerRank,
  getCumulativeRankRewards,
  formatNumber,
  getRewardTier,
  getSkillBonus,
  getBossReward,
  getBossPrizeDays,
  saveBossPrizeDay,
  getWorldTurnMs,
  isPerfectHit,
  PRACTICE_HITS,
  GREEN_ONLY_HITS,
  getFirstHeistHint,
  APP_STORE_URL,
  PERFECT_BONUS,
  getBloodMoonZoneScale,
  todayKey,
  applyMineHit
} from '../gameHelpers';
import { playHit, playSound, resumeMusic, setMusicLevel } from '../sound';
import { syncGameCenter } from '../gameCenter';
import { getDailyNumber, loadDaily } from '../dailyVault';
import { askForReview, canAskForReview, GoodMoment } from '../reviewPrompt';
import { getWorldEasing, repeatHistory } from '../worldRules';
import { captureRef } from 'react-native-view-shot';
import { WorldScene } from '../components/WorldScene';
import type { Hit } from '../components/HitBurst';
import VaultOpen, { getLootTier, VAULT_OPEN_MS } from '../components/VaultOpen';
import { COLORS, mixColors } from '../theme';
import { PointerChange, pickFirewallChange, pickSpecial, SpecialHeist, pickTargetAngle, pickIsDiamond, pickBossTrick, pickJumpLead } from '../targetPicker';
import { BOSS_LIVES, JUMP_DELAY_MS, getBossPace, getBossPhase, getFakeAngles, getJumpAngle, getPhaseStart, getTrickChance } from '../bossFight';

const { width, height } = Dimensions.get('window');
const CIRCLE_SIZE = Math.min(width * 0.7, height * 0.325);
const VAULT_LIFT = Math.min(85, height * 0.1);
const STROKE_WIDTH = 25;
const ZONE_SIZE = 45;
const BASE_REWARD = 25;
const FAIL_REWARD_FRACTION = 0.25;
const DIAMOND_CHANCE = 0.20;
const SPECIAL_MIN_GAMES = 8; // heists between two offers
const SPECIAL_CHANCE = 0.2;
const WIN_SHOW_MS = VAULT_OPEN_MS; // nothing covers a win before it has played out
const NEAR_MISS_MULTIPLIER = 1.35;
const HIT_BUFFER = 0.8;
const PERFECT_PAUSE_MS = 60;
const DYNAMIC_COMBO_THRESHOLD = 60;
const DYNAMIC_DRIFT_DEGREES = 18;
const MIN_DYNAMIC_ZONE_SIZE = 14;
const MAX_DYNAMIC_ZONE_SIZE = 90;

// Scoped Decoy / Mine configuration (Combo 50+, standard PLAYING mode only)
const DECOY_COMBO_THRESHOLD = 50;
const DECOY_ZONE_SIZE = 18;
const DECOY_MIN_SEPARATION_DEGREES = 58;

const normalizeAngle = (angle: number) => ((angle % 360) + 360) % 360;

const circularDistance = (a: number, b: number) => {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > 180 ? 360 - diff : diff;
};

const adUnitId = __DEV__ 
  ? TestIds.REWARDED 
  : (Platform.OS === 'ios' ? 'ca-app-pub-9244809721385064/8775411934' : 'ca-app-pub-9244809721385064/5943204821');

const rewardedAd = RewardedAd.createForAdRequest(adUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

const interstitialAdUnitId = __DEV__
  ? TestIds.INTERSTITIAL
  : (Platform.OS === 'ios' ? 'ca-app-pub-9244809721385064/1265725642' : 'ca-app-pub-9244809721385064/1265725642');

const interstitialAd = InterstitialAd.createForAdRequest(interstitialAdUnitId, {
  requestNonPersonalizedAdsOnly: true,
});

export default function GameScreen() {
  const router = useRouter();

  const [gameState, setGameState] = useState('START');
  const [score, setScore] = useState(0);
  const [bank, setBank] = useState(0);
  const [diamonds, setDiamonds] = useState(0);
  const [combo, setCombo] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [securedCash, setSecuredCash] = useState(0); // already in the bank from this heist
  const [consolationPrize, setConsolationPrize] = useState(0);

  const [activeSkin, setActiveSkin] = useState<any>(SKINS[0]);
  const [activeWorld, setActiveWorld] = useState<World>(WORLDS[0]);

  const [usedPowers, setUsedPowers] = useState<string[]>([]); // one of each per heist or fight
  const [inventory, setInventory] = useState<Record<string, number>>({ smart_shield: 0, time_freeze: 0, precision_focus: 0 });
  const [isShieldActive, setIsShieldActive] = useState(false);
  const [focusTapsLeft, setFocusTapsLeft] = useState(0);
  const [isFrozen, setIsFrozen] = useState(false);
  const isFrozenRef = useRef(false);

  const [unlockedItems, setUnlockedItems] = useState<{ skins: string[]; worlds: string[] }>({ skins: [], worlds: [] });
  const [isWinSkipped, setIsWinSkipped] = useState(false);
  const winEndsAt = useRef(0);
  const reviewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const screenRef = useRef<any>(null);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const inventoryProgress = useSharedValue(0);

  const [targetAngle, setTargetAngle] = useState(0);
  const [decoyAngle, setDecoyAngle] = useState(180);
  const [direction, setDirection] = useState(1);
  const [isDiamondTarget, setIsDiamondTarget] = useState(false);
  const [hasSeenDiamondTutorial, setHasSeenDiamondTutorial] = useState(true);
  const [dynamicZoneScale, setDynamicZoneScale] = useState(1);

  const [isNewPlayer, setIsNewPlayer] = useState(false); // until the end of the first heist
  const bestComboAtStart = useRef(0);
  const [showRiskTutorial, setShowRiskTutorial] = useState(false);
  const [nearMissText, setNearMissText] = useState<string | null>(null);
  
  const freezeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [firewallWarning, setFirewallWarning] = useState<string | null>(null);
  const firewallWarningTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isDailyDone, setIsDailyDone] = useState(false);
  const [missionBadge, setMissionBadge] = useState(0);
  const [dailyModal, setDailyModal] = useState<{ visible: boolean; streak: number; cash: number; diamonds: number }>({
    visible: false, streak: 0, cash: 0, diamonds: 0,
  });

  const [runMaxCombo, setRunMaxCombo] = useState(0);
  const [runDiamondsEarned, setRunDiamondsEarned] = useState(0);
  const [adLoaded, setAdLoaded] = useState(false);
  const [hasRevivedThisRun, setHasRevivedThisRun] = useState(false);
  const [pendingRevive, setPendingRevive] = useState(false);

  const [lifetimeMaxCombo, setLifetimeMaxCombo] = useState(0);
  const [totalHeists, setTotalHeists] = useState(0);
  const [gamesSinceFirewall, setGamesSinceFirewall] = useState(0);
  const [isFirewallActive, setIsFirewallActive] = useState(false);
  const [special, setSpecial] = useState<SpecialHeist>('firewall');
  const [firewallChange, setFirewallChange] = useState<PointerChange>(null); // what the next hit changes
  
  const [overdriveHitsLeft, setOverdriveHitsLeft] = useState(0);

  const [interstitialLoaded, setInterstitialLoaded] = useState(false);
  const [gamesSinceAd, setGamesSinceAd] = useState(0);
  const [isStartPending, setIsStartPending] = useState(false);

  const [startRank, setStartRank] = useState('SCRIPT KIDDIE');
  const [rankUpModal, setRankUpModal] = useState<any>(null);

  const [zoneBonus, setZoneBonus] = useState(0);
  const [diamondBonus, setDiamondBonus] = useState(0);
  const [startMultBonus, setStartMultBonus] = useState(1);

  const [activeBoss, setActiveBoss] = useState<Boss | null>(null);
  const [bossHitsLeft, setBossHitsLeft] = useState(0);
  const [bossLives, setBossLives] = useState(BOSS_LIVES);
  const [isTargetArmored, setIsTargetArmored] = useState(false);
  const [fakeAngles, setFakeAngles] = useState<number[]>([]);
  const recentHitCenters = useRef<number[]>([]);
  const jumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingBoss, setPendingBoss] = useState<Boss | null>(null);

  const [hasSeenMineTutorial, setHasSeenMineTutorial] = useState(true);

  // Refs, not state: a second press can arrive before the next render.
  const runPaidRef = useRef(false);
  const riskChoiceMadeRef = useRef(false);

  const isDynamicTargetActive = gameState === 'PLAYING' && combo >= DYNAMIC_COMBO_THRESHOLD;
  const isBossScene = !!activeBoss && ['BOSS_BATTLE', 'BOSS_DEFEATED', 'GAMEOVER'].includes(gameState);
  const isOverdrive = overdriveHitsLeft > 0;
  const isDecoyActive =
    gameState === 'PLAYING' &&
    combo >= DECOY_COMBO_THRESHOLD &&
    !isOverdrive &&
    !isFirewallActive &&
    focusTapsLeft === 0 &&
    activeWorld.id !== 'zk_vault';

  // Pause and explain the first time a mine appears. Combos that divide by 5 are skipped,
  // because the risk screen may be about to open and would replace the explanation.
  useEffect(() => {
    if (isDecoyActive && !hasSeenMineTutorial && combo % 5 !== 0) {
      setHasSeenMineTutorial(true);
      SecureStore.setItemAsync(STORAGE_KEYS.mineTutorial, 'true');
      setGameState('MINE_TUTORIAL');
    }
  }, [isDecoyActive, hasSeenMineTutorial, combo]);

  const getBossZone = (boss: Boss, hitsLeft: number, focusTaps: number) =>
    getBossPace(boss, hitsLeft, ZONE_SIZE * (1 + zoneBonus / 100)).zone * (focusTaps > 0 ? 2 : 1);

  const computeActiveZoneSize = (targetCombo: number, targetZoneScale: number) => {
    const worldScale = activeWorld.id === 'blood' ? getBloodMoonZoneScale(multiplier, startMultBonus) : 1;
    const expanded = ZONE_SIZE * (1 + (zoneBonus / 100)) * worldScale;

    let size = expanded;
    if (isFirewallActive) size = Math.max(22, expanded * 0.65);
    else if (gameState === 'BOSS_BATTLE' && activeBoss) size = getBossZone(activeBoss, bossHitsLeft, focusTapsLeft);
    else if (focusTapsLeft > 0) size = expanded * 2;

    if (gameState === 'PLAYING' && targetCombo >= DYNAMIC_COMBO_THRESHOLD) {
      size = Math.min(
        MAX_DYNAMIC_ZONE_SIZE,
        Math.max(MIN_DYNAMIC_ZONE_SIZE, size * targetZoneScale)
      );
    }

    return size;
  };

  const activeZoneSize = computeActiveZoneSize(combo, dynamicZoneScale);

  const computeSafeDecoyAngle = (
    currentTargetAngle: number,
    currentZoneSize: number,
    targetCombo: number
  ) => {
    const driftAllowance = targetCombo >= DYNAMIC_COMBO_THRESHOLD ? DYNAMIC_DRIFT_DEGREES : 0;
    const minSeparation = Math.max(
      DECOY_MIN_SEPARATION_DEGREES,
      currentZoneSize / 2 + DECOY_ZONE_SIZE / 2 + driftAllowance + 14
    );

    const targetCenter = normalizeAngle(currentTargetAngle + currentZoneSize / 2);

    for (let i = 0; i < 36; i++) {
      const candidate = Math.floor(Math.random() * 360);
      const candidateCenter = normalizeAngle(candidate + DECOY_ZONE_SIZE / 2);
      if (circularDistance(candidateCenter, targetCenter) >= minSeparation) {
        return candidate;
      }
    }

    return normalizeAngle(targetCenter + 180 - DECOY_ZONE_SIZE / 2);
  };
  
  const displayWorld = isOverdrive
    ? { ...activeWorld, bg: '#1A1A00', vaultRing: '#FFD700', textPrimary: '#FFCC00', textSecondary: '#FFF' }
    : isFirewallActive && gameState !== 'START'
      ? { ...activeWorld, bg: '#1A0000', vaultRing: '#FFCC00', textPrimary: '#FFCC00', textSecondary: '#FF3B30' } 
      : (isBossScene && activeBoss
          ? { ...activeWorld, bg: mixColors('#060608', activeBoss.themeColor, 0.05), vaultRing: activeBoss.themeColor, textPrimary: activeBoss.themeColor, textSecondary: '#FFF' } 
          : gameState === 'CASHED_OUT' ? { ...activeWorld, bg: '#0D0A04', textPrimary: '#FFFFFF' } : activeWorld);

  const currentRewardTier = getRewardTier(combo + 1, activeWorld.id);

  const shieldScale = useSharedValue(1);
  const freezeScale = useSharedValue(1);
  const focusScale = useSharedValue(1);
  const floatAnim = useSharedValue(0);
  const floatOpacity = useSharedValue(0);
  const targetOpacity = useSharedValue(1); 
  const dynamicTargetOffset = useSharedValue(0);
  const rotation = useSharedValue(0);
  const targetCenterRef = useRef(0);
  const historyRef = useRef({ angles: [] as number[], next: 0 });
  const hitFlash = useSharedValue(0);
  const shakeX = useSharedValue(0);
  const successPulse = useSharedValue(1);
  
  const [lastRewardEarned, setLastRewardEarned] = useState(0);
  const [lastHit, setLastHit] = useState<Hit | null>(null);
  const [lastRewardIsDiamond, setLastRewardIsDiamond] = useState(false);
  const nearMissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pointerAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  const targetOffsetStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${dynamicTargetOffset.value}deg` }] }));
  const floatingScoreStyle = useAnimatedStyle(() => ({ transform: [{ translateY: floatAnim.value }], opacity: floatOpacity.value }));
  const hitFlashStyle = useAnimatedStyle(() => ({ opacity: hitFlash.value }));
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));
  const successPulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: successPulse.value }] }));
  const targetOpacityStyle = useAnimatedStyle(() => ({ opacity: targetOpacity.value }));
  const shieldAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: shieldScale.value }] }));
  const freezeAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: freezeScale.value }] }));
  const focusAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: focusScale.value }] }));

  const bagItem1Style = useAnimatedStyle(() => ({ transform: [{ translateY: -70 * inventoryProgress.value }, { scale: 0.5 + 0.5 * inventoryProgress.value }], opacity: inventoryProgress.value, position: 'absolute' }));
  const bagItem2Style = useAnimatedStyle(() => ({ transform: [{ translateY: -140 * inventoryProgress.value }, { scale: 0.5 + 0.5 * inventoryProgress.value }], opacity: inventoryProgress.value, position: 'absolute' }));
  const bagItem3Style = useAnimatedStyle(() => ({ transform: [{ translateY: -210 * inventoryProgress.value }, { scale: 0.5 + 0.5 * inventoryProgress.value }], opacity: inventoryProgress.value, position: 'absolute' }));

  // Screens with buttons lift the vault, so nothing covers it.
  const isVaultLifted = !['PLAYING', 'BOSS_BATTLE', 'TUTORIAL', 'MINE_TUTORIAL'].includes(gameState);
  const vaultLift = useSharedValue(-VAULT_LIFT);
  useEffect(() => {
    vaultLift.value = withTiming(isVaultLifted ? -VAULT_LIFT : 0, { duration: 280, easing: Easing.out(Easing.quad) });
  }, [isVaultLifted]);
  const vaultLiftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: vaultLift.value }] }));

  const resetDynamicTarget = useCallback(() => {
    cancelAnimation(dynamicTargetOffset);
    dynamicTargetOffset.value = 0;
    setDynamicZoneScale(1);
  }, [dynamicTargetOffset]);

  const startDynamicDrift = useCallback((currentCombo: number, frozen: boolean = isFrozenRef.current) => {
    cancelAnimation(dynamicTargetOffset);
    dynamicTargetOffset.value = -DYNAMIC_DRIFT_DEGREES;

    const extraComboSteps = Math.max(0, currentCombo - DYNAMIC_COMBO_THRESHOLD);
    let stepDuration = Math.max(850, 1750 - extraComboSteps * 20);
    if (frozen) stepDuration *= 2.2;

    requestAnimationFrame(() => {
      dynamicTargetOffset.value = withRepeat(
        withTiming(DYNAMIC_DRIFT_DEGREES, {
          duration: stepDuration,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
        undefined,
        ReduceMotion.Never // a target that moves is part of the game, not decoration
      );
    });
  }, [dynamicTargetOffset]);

  useEffect(() => {
    if (gameState === 'PLAYING' && combo >= DYNAMIC_COMBO_THRESHOLD) {
      startDynamicDrift(combo, isFrozen);
    } else {
      cancelAnimation(dynamicTargetOffset);
      dynamicTargetOffset.value = 0;
      if (combo < DYNAMIC_COMBO_THRESHOLD) {
        setDynamicZoneScale(1);
      }
    }
  }, [gameState, combo, isFrozen, startDynamicDrift, dynamicTargetOffset]);

  const getSpeedDuration = (currentCombo: number, frozen: boolean = isFrozenRef.current, isFirewall: boolean = isFirewallActive) => {
    if (gameState === 'BOSS_BATTLE' && activeBoss) {
      return getBossPace(activeBoss, bossHitsLeft, ZONE_SIZE).duration * (frozen ? 2.5 : 1);
    }

    let finalDuration = getWorldTurnMs(activeWorld.id, currentCombo);
    
    if (isFirewall) finalDuration *= 0.8;
    if (isNewPlayer && currentCombo < PRACTICE_HITS) finalDuration *= 1.3;
    
    if (frozen) finalDuration *= 2.5; 
    
    return finalDuration;
  };

  useEffect(() => {
    const unsubscribeLoaded = rewardedAd.addAdEventListener(RewardedAdEventType.LOADED, () => setAdLoaded(true));
    const unsubscribeEarned = rewardedAd.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => setPendingRevive(true));
    const unsubscribeClosed = rewardedAd.addAdEventListener(AdEventType.CLOSED, () => {
      resumeMusic();
      setAdLoaded(false);
      loadAd(rewardedAd);
    });

    const unsubInterstitialLoaded = interstitialAd.addAdEventListener(AdEventType.LOADED, () => {
      setInterstitialLoaded(true);
    });
    
    const unsubInterstitialClosed = interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
      resumeMusic();
      setInterstitialLoaded(false);
      setIsStartPending(true);
      loadAd(interstitialAd);
    });

    const stopRewardedRetry = retryAdLoads(rewardedAd);
    const stopInterstitialRetry = retryAdLoads(interstitialAd);

    loadAd(rewardedAd);
    loadAd(interstitialAd);

    return () => { 
      unsubscribeLoaded(); unsubscribeEarned(); unsubscribeClosed(); 
      unsubInterstitialLoaded(); unsubInterstitialClosed();
      stopRewardedRetry(); stopInterstitialRetry();
    };
  }, []);

  useEffect(() => {
    if (pendingRevive && runPaidRef.current) {
      setPendingRevive(false);
    } else if (pendingRevive) {
      setGameState('PLAYING');
      setHasRevivedThisRun(true);
      setPendingRevive(false);
      
      cancelAnimation(targetOpacity);
      targetOpacity.value = 1;
      
      randomizeTarget();
      startRotation(getSpeedDuration(combo), direction);
    }
  }, [pendingRevive]);

  useFocusEffect(
    useCallback(() => {
      const initFocus = async () => {
        await loadSavedData();
        await loadHapticsEnabled();
        loadAd(rewardedAd);
        loadAd(interstitialAd);

        const bossId = await SecureStore.getItemAsync(STORAGE_KEYS.pendingBossBattle);
        if (bossId) {
          await SecureStore.deleteItemAsync(STORAGE_KEYS.pendingBossBattle);
          const foundBoss = BOSSES.find(b => b.id === bossId);
          if (foundBoss) setPendingBoss(foundBoss);
        }
      };
      initFocus();
    }, [])
  );

  useEffect(() => {
    if (pendingBoss) {
      startBossBattle(pendingBoss);
      setPendingBoss(null);
    }
  }, [pendingBoss]);

  const loadSavedData = async () => {
    try {
      // First, because an interrupted Daily Vault pays its prize here.
      setIsDailyDone((await loadDaily(getDailyNumber())).run !== null);
      const savedBank = await SecureStore.getItemAsync(STORAGE_KEYS.bank);
      const savedDiamonds = await SecureStore.getItemAsync(STORAGE_KEYS.diamonds);
      const savedSkinId = await SecureStore.getItemAsync(STORAGE_KEYS.equippedSkin);
      const savedWorldId = await SecureStore.getItemAsync(STORAGE_KEYS.equippedWorld);
      const tutSeen = await SecureStore.getItemAsync(STORAGE_KEYS.diamondTutorial);
      const coreSeen = await SecureStore.getItemAsync(STORAGE_KEYS.coreTutorial);
      
      const savedMaxCombo = await SecureStore.getItemAsync(STORAGE_KEYS.maxCombo);
      const savedTotalHeists = await SecureStore.getItemAsync(STORAGE_KEYS.totalHeists);
      const savedFirewallGames = await SecureStore.getItemAsync(STORAGE_KEYS.gamesSinceFirewall);

      const currentBank = savedBank ? Number(savedBank) : 0;
      const currentDiamonds = savedDiamonds ? Number(savedDiamonds) : 0;

      const mineSeen = await SecureStore.getItemAsync(STORAGE_KEYS.mineTutorial);

      // Always set a value, so nothing old stays on screen after a factory reset.
      setBank(currentBank);
      setDiamonds(currentDiamonds);
      setHasSeenDiamondTutorial(!!tutSeen);
      setHasSeenMineTutorial(!!mineSeen);
      setIsNewPlayer(coreSeen !== 'true' && !Number(savedTotalHeists ?? 0));

      setActiveSkin(SKINS.find((s) => s.id === savedSkinId) ?? SKINS[0]);
      setActiveWorld(WORLDS.find((w) => w.id === savedWorldId) ?? WORLDS[0]);

      setLifetimeMaxCombo(savedMaxCombo ? Number(savedMaxCombo) : 0);
      setTotalHeists(savedTotalHeists ? Number(savedTotalHeists) : 0);
      setGamesSinceFirewall(savedFirewallGames ? Number(savedFirewallGames) : 0);

      setInventory(await getPowerUpInventory());
      setMissionBadge(await countClaimableMissions());

      const [savedSkins, savedWorlds] = await Promise.all([
        SecureStore.getItemAsync(STORAGE_KEYS.unlockedSkins),
        SecureStore.getItemAsync(STORAGE_KEYS.unlockedWorlds),
      ]);
      setUnlockedItems({ skins: savedSkins ? JSON.parse(savedSkins) : [], worlds: savedWorlds ? JSON.parse(savedWorlds) : [] });

      const daily = await getDailyRewardInfo();
      if (daily.canClaim) {
        setDailyModal({ visible: true, streak: daily.streak, cash: daily.cashReward, diamonds: daily.diamondReward });
      }

      const zBonus = await getSkillBonus('zone_expansion');
      const dBonus = await getSkillBonus('diamond_luck');
      let mBonus = await getSkillBonus('base_multiplier');
      if (!mBonus || mBonus < 1) mBonus = 1; 
      
      setZoneBonus(zBonus);
      setDiamondBonus(dBonus);
      setStartMultBonus(mBonus);

    } catch (e) { console.log('Error loading data', e); }
  };

  const updateAndPersistBank = async (amountToAdd: number) => {
    setBank((currentBank) => {
      const finalBankValue = currentBank + amountToAdd;
      SecureStore.setItemAsync(STORAGE_KEYS.bank, finalBankValue.toString());
      updateMaxBank(finalBankValue);
      return finalBankValue;
    });
  };

  const updateAndPersistDiamonds = async (amountToAdd: number) => {
    setBank((currentBank) => currentBank); 
    setDiamonds((currentDiamonds) => {
      const finalDiamondsValue = currentDiamonds + amountToAdd;
      SecureStore.setItemAsync(STORAGE_KEYS.diamonds, finalDiamondsValue.toString());
      return finalDiamondsValue;
    });
  };

  // Storage is slow, so in one heist each record is read once and written only when it is beaten.
  const records = useRef<Record<string, number>>({});
  const updateStatsRecord = async (key: string, currentValue: number) => {
    records.current[key] ??= Number((await SecureStore.getItemAsync(key)) ?? 0);
    if (currentValue <= records.current[key]) return;
    records.current[key] = currentValue;
    await SecureStore.setItemAsync(key, currentValue.toString());
  };

  const playScoreAnimation = (amount: number, isDiamond = false) => {
    setLastRewardEarned(amount);
    setLastRewardIsDiamond(isDiamond);
    floatAnim.value = 0;
    floatOpacity.value = 1;
    floatAnim.value = withTiming(-60, { duration: 600, easing: Easing.out(Easing.quad) });
    floatOpacity.value = withTiming(0, { duration: 600, reduceMotion: ReduceMotion.Never });
  };

  const showHit = (isPerfect: boolean, color: string) => {
    setLastHit((hit) => ({ id: (hit?.id ?? 0) + 1, angle: normalizeAngle(rotation.value), isPerfect, color: isPerfect ? COLORS.gold : color }));
    if (isPerfect) playSound('perfect');
  };

  const flashHit = () => { hitFlash.value = 0.55; hitFlash.value = withTiming(0, { duration: 220 }); };

  const flashMiss = () => {
    shakeX.value = withSequence(
      withTiming(-12, { duration: 40 }), withTiming(12, { duration: 40 }),
      withTiming(-8, { duration: 40 }), withTiming(8, { duration: 40 }), withTiming(0, { duration: 40 })
    );
  };

  const showNearMiss = (customText = 'CLOSE!') => {
    setNearMissText(customText);
    if (nearMissTimer.current) clearTimeout(nearMissTimer.current);
    nearMissTimer.current = setTimeout(() => setNearMissText(null), 1500);
  };

  const showFirewallWarning = (msg: string) => {
    setFirewallWarning(msg);
    if (firewallWarningTimer.current) clearTimeout(firewallWarningTimer.current);
    firewallWarningTimer.current = setTimeout(() => setFirewallWarning(null), 1500);
  };

  const pulseSuccess = () => { successPulse.value = withSequence(withTiming(1.08, { duration: 200 }), withTiming(1, { duration: 300 })); };

  const endFirstHeist = () => {
    if (!isNewPlayer) return;
    setIsNewPlayer(false);
    SecureStore.setItemAsync(STORAGE_KEYS.coreTutorial, 'true');
  };

  // Only after a win, never together with an ad or a new rank.
  const planReview = async (moment: GoodMoment) => {
    if (gamesSinceAd >= GAMES_BETWEEN_ADS || !(await canAskForReview(moment))) return;
    reviewTimer.current = setTimeout(() => { askForReview().catch(() => {}); }, WIN_SHOW_MS);
  };

  const dismissRiskTutorial = async () => {
    await SecureStore.setItemAsync(STORAGE_KEYS.riskTutorial, 'true');
    setShowRiskTutorial(false);
  };

  const handleClaimDaily = async () => {
    await hapticNotification(Haptics.NotificationFeedbackType.Success);
    const result = await claimDailyReward();
    if (result.cashReward > 0) setBank((b) => b + result.cashReward);
    if (result.diamondReward > 0) setDiamonds((d) => d + result.diamondReward);
    setDailyModal((m) => ({ ...m, visible: false }));
    loadSavedData();
  };

  const randomizeTarget = (zoneSizeOverride?: number, comboOverride?: number) => {
    const effectiveZoneSize = zoneSizeOverride ?? activeZoneSize;
    const effectiveCombo = comboOverride ?? combo;
    const newAngle = activeWorld.id === 'poh_vault'
      ? repeatHistory(historyRef.current.angles, historyRef.current.next++, () => pickTargetAngle(effectiveZoneSize))
      : pickTargetAngle(effectiveZoneSize);
    targetCenterRef.current = newAngle + effectiveZoneSize / 2;
    setTargetAngle(newAngle);
    setDecoyAngle(computeSafeDecoyAngle(newAngle, effectiveZoneSize, effectiveCombo));
    
    const totalDiamondChance = DIAMOND_CHANCE + (diamondBonus / 100);
    // The first targets are always green, as the hint says.
    const isLearning = isNewPlayer && effectiveCombo < GREEN_ONLY_HITS;
    const isDiamond = activeWorld.id === 'diamond_world' || (!isLearning && pickIsDiamond(totalDiamondChance));
    setIsDiamondTarget(isDiamond);

    if (isDiamond && !hasSeenDiamondTutorial) {
      setGameState('TUTORIAL');
      SecureStore.setItemAsync(STORAGE_KEYS.diamondTutorial, 'true');
      setHasSeenDiamondTutorial(true);
    }

    if (activeWorld.id === 'zk_vault') {
      cancelAnimation(targetOpacity);
      targetOpacity.value = 1;
      targetOpacity.value = withSequence(ReduceMotion.Never, withTiming(1, { duration: 400 }), withTiming(0, { duration: 250 }));
    } else {
      cancelAnimation(targetOpacity);
      targetOpacity.value = 1;
    }
  };

  const cancelJump = () => {
    if (jumpTimer.current) clearTimeout(jumpTimer.current);
    jumpTimer.current = null;
    cancelAnimation(targetOpacity);
    targetOpacity.value = 1;
  };
  useEffect(() => () => { if (jumpTimer.current) clearTimeout(jumpTimer.current); }, []);

  // Everything is passed in, because this also runs before the new fight has rendered.
  const placeBossTarget = (boss: Boss, hitsLeft: number, dir: number, focusTaps: number) => {
    cancelJump();
    const zone = getBossZone(boss, hitsLeft, focusTaps);
    const angle = pickTargetAngle(zone);
    const hasTrick = pickBossTrick(getTrickChance(boss, hitsLeft));
    setTargetAngle(angle);
    setIsDiamondTarget(activeWorld.id === 'diamond_world' || pickIsDiamond(DIAMOND_CHANCE + diamondBonus / 100));
    setIsTargetArmored(hasTrick && boss.trick === 'armor');
    setFakeAngles(
      hasTrick && boss.trick === 'fakes'
        ? getFakeAngles(recentHitCenters.current, angle, zone, getBossPhase(boss.targetHits, hitsLeft))
        : []
    );

    if (hasTrick && boss.trick === 'jump') {
      const blink = JUMP_DELAY_MS / 6;
      targetOpacity.value = withRepeat(withSequence(withTiming(0.3, { duration: blink }), withTiming(1, { duration: blink })), 3, false, undefined, ReduceMotion.Never);
      jumpTimer.current = setTimeout(() => {
        jumpTimer.current = null;
        const landing = getJumpAngle(rotation.value, angle, zone, dir, pickJumpLead());
        if (landing !== null) setTargetAngle(landing);
      }, JUMP_DELAY_MS);
    }
  };

  const spinForBoss = (boss: Boss, hitsLeft: number, dir: number, pauseMs = 0) => {
    startRotation(getBossPace(boss, hitsLeft, ZONE_SIZE).duration * (isFrozenRef.current ? 2.5 : 1), dir, pauseMs, true);
  };

  const toggleInventory = () => {
    hapticImpact(Haptics.ImpactFeedbackStyle.Light);
    const nextState = !isInventoryOpen;
    setIsInventoryOpen(nextState);
    inventoryProgress.value = withTiming(nextState ? 1 : 0, { duration: 350, easing: Easing.out(Easing.exp) });
  };

  const closeInventory = () => {
    if (isInventoryOpen) {
      setIsInventoryOpen(false);
      inventoryProgress.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.exp) });
    }
  };

  // The player always decides before a special heist starts.
  const rollSpecial = (): SpecialHeist | null => {
    const count = gamesSinceFirewall + 1;
    const picked = count >= SPECIAL_MIN_GAMES ? pickSpecial(SPECIAL_CHANCE) : null;
    setGamesSinceFirewall(picked ? 0 : count);
    SecureStore.setItemAsync(STORAGE_KEYS.gamesSinceFirewall, String(picked ? 0 : count));
    // Diamond Mine has no cash for the Firewall to multiply.
    return picked === 'firewall' && activeWorld.id === 'diamond_world' ? 'rush' : picked;
  };

  const answerSpecial = (isAccepted: boolean) => {
    if (isAccepted && special === 'rush') {
      setGameState('START'); // the home screen is waiting when the player comes back
      router.push('/rush' as any);
      return;
    }
    startGame(isAccepted);
  };

  const startGame = async (firewallChoice?: boolean) => {
    if (firewallChoice === undefined) {
      const picked = rollSpecial();
      if (picked) { setSpecial(picked); setGameState('SPECIAL_OFFER'); return; }
    }
    const isFirewall = firewallChoice ?? false;
    
    if (reviewTimer.current) clearTimeout(reviewTimer.current);
    runPaidRef.current = false;
    setGamesSinceAd(prev => prev + 1);

    cancelAnimation(rotation);
    rotation.value = 0;
    resetDynamicTarget();
    setScore(0);
    setCombo(0);
    setMultiplier(startMultBonus); 
    setDirection(1);
    setConsolationPrize(0);
    setSecuredCash(0);
    records.current = {};
    setRunMaxCombo(0);
    setRunDiamondsEarned(0);
    setHasRevivedThisRun(false); 
    setUsedPowers([]);
    setActiveBoss(null);
    setBossHitsLeft(0);
    setOverdriveHitsLeft(0);
    
    setStartRank(getHackerRank(totalHeists, lifetimeMaxCombo));
    bestComboAtStart.current = lifetimeMaxCombo;

    setIsShieldActive(false);
    setFocusTapsLeft(0);
    if (freezeTimer.current) clearTimeout(freezeTimer.current);
    setIsFrozen(false);
    isFrozenRef.current = false;
    
    cancelAnimation(shieldScale); shieldScale.value = 1;
    cancelAnimation(freezeScale); freezeScale.value = 1;
    cancelAnimation(focusScale); focusScale.value = 1;
    
    cancelAnimation(targetOpacity);
    targetOpacity.value = 1;

    setIsFirewallActive(isFirewall);
    setFirewallChange(null);
    historyRef.current = { angles: [], next: 0 };

    closeInventory();
    
    setGameState('PLAYING');
    setTimeout(() => {
      randomizeTarget(undefined, 0);
      startRotation(getSpeedDuration(0, false, isFirewall), 1);
    }, 0);
  };

  const startBossBattle = (boss: Boss) => {
    runPaidRef.current = false;
    setStartRank(getHackerRank(totalHeists, lifetimeMaxCombo));
    setActiveBoss(boss);
    setBossHitsLeft(boss.targetHits);
    setBossLives(BOSS_LIVES);
    recentHitCenters.current = [];
    
    cancelAnimation(rotation);
    rotation.value = 0;
    resetDynamicTarget();
    setScore(0);
    setCombo(0);
    setMultiplier(startMultBonus); 
    setDirection(1);
    setConsolationPrize(0);
    setSecuredCash(0);
    records.current = {};
    setRunMaxCombo(0);
    setRunDiamondsEarned(0);
    setHasRevivedThisRun(false); 
    setUsedPowers([]);
    setIsShieldActive(false);
    setFocusTapsLeft(0);
    if (freezeTimer.current) clearTimeout(freezeTimer.current);
    setIsFrozen(false);
    isFrozenRef.current = false;
    setOverdriveHitsLeft(0);
    setIsFirewallActive(false);
    
    closeInventory();
    setGameState('BOSS_BATTLE');
    
    setTimeout(() => {
      placeBossTarget(boss, boss.targetHits, 1, 0);
      spinForBoss(boss, boss.targetHits, 1);
    }, 0);
  };

  const requestStartGame = async () => {
    if (gamesSinceAd >= GAMES_BETWEEN_ADS && interstitialLoaded) {
      setGamesSinceAd(0);
      try {
        await showAd(interstitialAd); // the heist starts when the ad closes
      } catch (e) {
        console.log('Ad did not open', e);
        await startGame();
      }
    } else {
      await startGame();
    }
  };

  useEffect(() => {
    if (!isStartPending) return;
    setIsStartPending(false);
    startGame();
  }, [isStartPending]);

  // The pointer turns even when the phone asks for less motion, because without it there is no game.
  const startRotation = (duration: number, dir: number, pauseMs = 0, isBossFight = gameState === 'BOSS_BATTLE') => {
    cancelAnimation(rotation);
    const currentAngle = rotation.value % 360;
    rotation.value = currentAngle;
    requestAnimationFrame(() => {
      const targetAt = normalizeAngle((targetCenterRef.current - currentAngle) * dir) / 360;
      // A boss is the same in every world.
      const easing = isBossFight ? Easing.linear : getWorldEasing(activeWorld.id, targetAt);
      const turn = withRepeat(
        withTiming(currentAngle + 360 * dir, { duration, easing }),
        -1, false, undefined, ReduceMotion.Never
      );
      rotation.value = pauseMs > 0 ? withDelay(pauseMs, turn, ReduceMotion.Never) : turn;
    });
  };

  const activateShield = async () => {
    if (inventory.smart_shield > 0 && !usedPowers.includes('smart_shield') && (gameState === 'PLAYING' || gameState === 'BOSS_BATTLE')) {
      await hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
      setUsedPowers((used) => [...used, 'smart_shield']);
      setInventory(prev => ({ ...prev, smart_shield: prev.smart_shield - 1 }));
      await addPowerUp('smart_shield', -1);
      setIsShieldActive(true);
      closeInventory();
      shieldScale.value = withRepeat(withSequence(withTiming(1.15, {duration: 500}), withTiming(1, {duration: 500})), -1, true);
    }
  };

  // The end of a freeze needs the combo and direction of that moment, not of when it started.
  const speedUpAgain = useRef(() => {});
  speedUpAgain.current = () => {
    if (gameState === 'PLAYING' || gameState === 'BOSS_BATTLE') startRotation(getSpeedDuration(combo, false), direction);
  };

  const activateFreeze = async () => {
    if (inventory.time_freeze > 0 && !usedPowers.includes('time_freeze') && (gameState === 'PLAYING' || gameState === 'BOSS_BATTLE')) {
      await hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
      setUsedPowers((used) => [...used, 'time_freeze']);
      setInventory(prev => ({ ...prev, time_freeze: prev.time_freeze - 1 }));
      await addPowerUp('time_freeze', -1);
      
      setIsFrozen(true);
      isFrozenRef.current = true;
      closeInventory();
      freezeScale.value = withRepeat(withSequence(withTiming(1.15, {duration: 500}), withTiming(1, {duration: 500})), -1, true);

      startRotation(getSpeedDuration(combo, true), direction);

      freezeTimer.current = setTimeout(() => {
        isFrozenRef.current = false;
        setIsFrozen(false);
        cancelAnimation(freezeScale); freezeScale.value = 1;
        speedUpAgain.current();
      }, 3000); 
    }
  };

  const activateFocus = async () => {
    if (inventory.precision_focus > 0 && !usedPowers.includes('precision_focus') && (gameState === 'PLAYING' || gameState === 'BOSS_BATTLE')) {
      await hapticImpact(Haptics.ImpactFeedbackStyle.Light);
      setUsedPowers((used) => [...used, 'precision_focus']);
      setInventory(prev => ({ ...prev, precision_focus: prev.precision_focus - 1 }));
      await addPowerUp('precision_focus', -1);
      setFocusTapsLeft(5); 
      closeInventory();
      focusScale.value = withRepeat(withSequence(withTiming(1.15, {duration: 500}), withTiming(1, {duration: 500})), -1, true);
    }
  };

  const enterRiskMode = async () => {
    playSound('risk');
    riskChoiceMadeRef.current = false;
    cancelAnimation(rotation);
    cancelAnimation(dynamicTargetOffset);
    closeInventory();
    const riskSeen = await SecureStore.getItemAsync(STORAGE_KEYS.riskTutorial);
    setShowRiskTutorial(riskSeen !== 'true');
    setGameState('RISK');
  };

  const awardRankUp = (heists: number, maxCombo: number, modalDelay = 0) => {
    const finalRank = getHackerRank(heists, maxCombo);
    if (finalRank === startRank) return;

    const cumulative = getCumulativeRankRewards(startRank, finalRank);
    if (cumulative.cash > 0) updateAndPersistBank(cumulative.cash);
    if (cumulative.diamonds > 0) updateAndPersistDiamonds(cumulative.diamonds);

    setTimeout(() => setRankUpModal({
      rank: finalRank,
      cashReward: cumulative.cash,
      diamondReward: cumulative.diamonds
    }), modalDelay);
    setStartRank(finalRank);
    hapticNotification(Haptics.NotificationFeedbackType.Success);
  };

  const handleCashOut = async () => {
    if (riskChoiceMadeRef.current) return;
    riskChoiceMadeRef.current = true;
    runPaidRef.current = true;
    await dismissRiskTutorial();
    await hapticNotification(Haptics.NotificationFeedbackType.Success);
    pulseSuccess();
    updateAndPersistBank(score);
    const newHeists = await incrementTotalHeists();
    setTotalHeists(newHeists);
    await incrementWeeklyHeists();
    
    await updateStatsRecord(STORAGE_KEYS.bestRunCash, score + securedCash);
    updateStatsRecord(STORAGE_KEYS.bestRunDiamonds, runDiamondsEarned);

    awardRankUp(newHeists, lifetimeMaxCombo, WIN_SHOW_MS);
    
    const isNewBest = bestComboAtStart.current >= PRACTICE_HITS && lifetimeMaxCombo > bestComboAtStart.current;
    if (isNewBest && getHackerRank(newHeists, lifetimeMaxCombo) === startRank) await planReview('new best combo');
    endFirstHeist();
    syncGameCenter();

    setIsWinSkipped(false);
    winEndsAt.current = Date.now() + WIN_SHOW_MS;
    
    // The ad waits for the next heist, so it does not cover the open vault.
    playSound('vault');
    setGameState('CASHED_OUT');
    setMissionBadge(await countClaimableMissions());
  };

  const handleRiskIt = async () => {
    if (riskChoiceMadeRef.current) return;
    riskChoiceMadeRef.current = true;
    playSound('riskit');
    await dismissRiskTutorial();
    await hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    const newMult = multiplier * 2;
    setMultiplier(newMult);
    
    updateStatsRecord(STORAGE_KEYS.maxMultiplier, newMult);
    updateStatsRecord(STORAGE_KEYS.weeklyMaxMultiplier, newMult);
    
    continueAfterRisk();
  };

  // The careful choice: half the cash is safe, but the multiplier does not double.
  const handleBankHalf = async () => {
    if (riskChoiceMadeRef.current) return;
    riskChoiceMadeRef.current = true;
    playSound('buy');
    await hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    const half = Math.floor(score / 2);
    updateAndPersistBank(half);
    setSecuredCash((s) => s + half);
    setScore(score - half);
    continueAfterRisk();
  };

  const continueAfterRisk = () => {
    setGameState('PLAYING');
    randomizeTarget();
    setTimeout(() => { startRotation(getSpeedDuration(combo), direction); }, 0);
  };

  const handleShareResult = async () => {
    const loot = activeWorld.id === 'diamond_world' ? `${formatNumber(runDiamondsEarned)} diamonds` : `$${formatNumber(score + securedCash)}`;
    const message = `I just stole ${loot} in Tap Heist with a ${runMaxCombo} combo. Can you beat my heist?\n${APP_STORE_URL}`;
    let url: string | undefined;
    try {
      // The buttons leave the screen while the picture is taken.
      setIsWinSkipped(true);
      setIsCapturing(true);
      await new Promise((resolve) => setTimeout(resolve, 80));
      url = await captureRef(screenRef, { format: 'png', result: 'tmpfile' });
    } catch (e) {
      console.log('No picture to share', e);
    } finally {
      setIsCapturing(false);
    }
    try { await Share.share(url ? { message, url } : { message }); } catch (_) {}
  };

  const processGameOver = async () => {
    if (runPaidRef.current) return;
    runPaidRef.current = true;

    resetDynamicTarget();
    if (gameState === 'BOSS_BATTLE') {
      setConsolationPrize(0);
      closeInventory();
      targetOpacity.value = 1; 
      awardRankUp(totalHeists, lifetimeMaxCombo);
      setGameState('GAMEOVER');
      return; 
    }

    const calculatedPrize = Math.floor(score * FAIL_REWARD_FRACTION);
    setConsolationPrize(calculatedPrize);
    updateAndPersistBank(calculatedPrize);
    const newHeists = await incrementTotalHeists();
    setTotalHeists(newHeists);
    await incrementWeeklyHeists();
    
    await updateStatsRecord(STORAGE_KEYS.bestRunCash, calculatedPrize + securedCash);
    updateStatsRecord(STORAGE_KEYS.bestRunDiamonds, runDiamondsEarned);

    awardRankUp(newHeists, lifetimeMaxCombo);
    endFirstHeist();
    syncGameCenter();
    
    closeInventory();
    targetOpacity.value = 1; 
    setGameState('GAMEOVER');
    setMissionBadge(await countClaimableMissions());
  };

  const winBossFight = async (boss: Boss) => {
    runPaidRef.current = true;
    playSound('bosswin');
    hapticNotification(Haptics.NotificationFeedbackType.Success);
    pulseSuccess();

    const savedDefeated = await SecureStore.getItemAsync(STORAGE_KEYS.defeatedBosses);
    const defeated: string[] = savedDefeated ? JSON.parse(savedDefeated) : [];
    const isReplay = defeated.includes(boss.id);
    const isPrizePaid = isReplay && (await getBossPrizeDays())[boss.id] === todayKey();
    const reward = isPrizePaid ? { cash: 0, diamonds: 0 } : getBossReward(boss, isReplay);
    const totalCash = score + reward.cash;

    updateAndPersistBank(totalCash);
    updateAndPersistDiamonds(reward.diamonds);
    setScore(totalCash);
    setRunDiamondsEarned((d) => d + reward.diamonds);

    if (!isPrizePaid) await saveBossPrizeDay(boss.id);
    if (!isReplay) {
      await SecureStore.setItemAsync(STORAGE_KEYS.defeatedBosses, JSON.stringify([...defeated, boss.id]));
    }
    const bestCombo = Math.max(lifetimeMaxCombo, combo + 1);
    syncGameCenter();
    if (!isReplay && getHackerRank(totalHeists, bestCombo) === startRank) await planReview('first boss win');
    awardRankUp(totalHeists, bestCombo, WIN_SHOW_MS);
    closeInventory();
    setGameState('BOSS_DEFEATED');
  };

  const handleBossTap = async (boss: Boss, isHit: boolean, isNearMiss: boolean, isPerfect: boolean) => {
    cancelJump();

    if (isHit && isTargetArmored) {
      playSound('armor');
      hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
      flashHit();
      setIsTargetArmored(false);
      showNearMiss('ARMOR CRACKED! HIT IT AGAIN');
      spinForBoss(boss, bossHitsLeft, direction);
      return;
    }

    if (isHit) {
      hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
      flashHit();
      showHit(isPerfect, boss.themeColor);

      const nextFocusTaps = Math.max(0, focusTapsLeft - 1);
      if (focusTapsLeft > 0) {
        setFocusTapsLeft(nextFocusTaps);
        if (nextFocusTaps === 0) { cancelAnimation(focusScale); focusScale.value = 1; }
      }

      const newCombo = combo + 1;
      setCombo(newCombo);
      setRunMaxCombo((c) => Math.max(c, newCombo));
      setLifetimeMaxCombo((c) => Math.max(c, newCombo));
      updateStatsRecord(STORAGE_KEYS.maxCombo, newCombo);
      updateStatsRecord(STORAGE_KEYS.weeklyMaxCombo, newCombo);

      const remaining = bossHitsLeft - 1;
      const isNewPhase = getBossPhase(boss.targetHits, remaining) > getBossPhase(boss.targetHits, bossHitsLeft);
      if (remaining > 0) { if (isNewPhase) playSound('phase'); else playHit(newCombo); }
      setBossHitsLeft(remaining);
      if (remaining <= 0) {
        await winBossFight(boss);
        return;
      }

      if (isDiamondTarget) {
        updateAndPersistDiamonds(3);
        setRunDiamondsEarned((d) => d + 3);
      }
      setScore((s) => s + Math.floor(BASE_REWARD * multiplier * (isPerfect ? 1 + PERFECT_BONUS : 1)));

      const phase = getBossPhase(boss.targetHits, remaining);
      if (isNewPhase) {
        hapticNotification(Haptics.NotificationFeedbackType.Warning);
        showNearMiss(`PHASE ${phase + 1}`);
      }

      const nextDirection = newCombo % 5 === 0 ? -direction : direction;
      setDirection(nextDirection);
      recentHitCenters.current = [targetAngle + activeZoneSize / 2, ...recentHitCenters.current].slice(0, 6);
      placeBossTarget(boss, remaining, nextDirection, nextFocusTaps);
      spinForBoss(boss, remaining, nextDirection, isPerfect ? PERFECT_PAUSE_MS : 0);
      return;
    }

    playSound(isShieldActive ? 'shield' : 'miss');
    hapticNotification(Haptics.NotificationFeedbackType.Error);
    flashMiss();

    if (isShieldActive) {
      setIsShieldActive(false);
      cancelAnimation(shieldScale); shieldScale.value = 1;
      showNearMiss('Shield broken');
      setDirection(-direction);
      placeBossTarget(boss, bossHitsLeft, -direction, focusTapsLeft);
      spinForBoss(boss, bossHitsLeft, -direction);
      return;
    }

    const livesLeft = bossLives - 1;
    setBossLives(livesLeft);
    if (livesLeft <= 0) {
      await processGameOver();
      return;
    }

    // A miss costs a life and the progress of this phase, not the whole fight.
    const checkpoint = getPhaseStart(boss.targetHits, getBossPhase(boss.targetHits, bossHitsLeft));
    setBossHitsLeft(checkpoint);
    setCombo(0);
    showNearMiss(`${isNearMiss ? 'CLOSE! ' : ''}${livesLeft} ${livesLeft === 1 ? 'LIFE' : 'LIVES'} LEFT`);
    placeBossTarget(boss, checkpoint, direction, focusTapsLeft);
    spinForBoss(boss, checkpoint, direction);
  };

  const handleTap = async () => {
    if (gameState === 'CASHED_OUT' && !isWinSkipped && Date.now() < winEndsAt.current) { setIsWinSkipped(true); return; }
    if (gameState === 'START' || gameState === 'CASHED_OUT') { await requestStartGame(); return; }
    if (gameState === 'TUTORIAL') { setGameState('PLAYING'); startRotation(getSpeedDuration(combo), direction); return; }
    
    if (gameState === 'MINE_TUTORIAL') { setGameState('PLAYING'); startRotation(getSpeedDuration(combo), direction); return; }
    
    if (gameState !== 'PLAYING' && gameState !== 'BOSS_BATTLE') return;
    if (runPaidRef.current) return;
    
    if (isInventoryOpen) { closeInventory(); return; }

    const currentRawAngle = rotation.value;
    cancelAnimation(rotation);
    rotation.value = currentRawAngle;

    const currentDriftAngle = isDynamicTargetActive ? (dynamicTargetOffset.value ?? 0) : 0;
    cancelAnimation(dynamicTargetOffset);
    dynamicTargetOffset.value = currentDriftAngle;

    const normalizedCurrentAngle = normalizeAngle(currentRawAngle);
    const effectiveTargetAngle = normalizeAngle(targetAngle + currentDriftAngle);

    const targetCenter = effectiveTargetAngle + activeZoneSize / 2;
    const angleDiff = circularDistance(normalizedCurrentAngle, targetCenter);

    const currentHitBuffer = activeWorld.id === 'arctic' ? HIT_BUFFER + 1.5 : HIT_BUFFER;

    const isHit = angleDiff <= (activeZoneSize / 2) + currentHitBuffer;
    const isPerfect = isPerfectHit(angleDiff, activeZoneSize);
    const isNearMiss = !isHit && angleDiff <= ((activeZoneSize / 2) + currentHitBuffer) * NEAR_MISS_MULTIPLIER;

    if (gameState === 'BOSS_BATTLE' && activeBoss) {
      await handleBossTap(activeBoss, isHit, isNearMiss, isPerfect);
      return;
    }

    const decoyCenter = normalizeAngle(decoyAngle + DECOY_ZONE_SIZE / 2);
    const decoyDiff = circularDistance(normalizedCurrentAngle, decoyCenter);
    const isDecoyHit = !isHit && isDecoyActive && decoyDiff <= (DECOY_ZONE_SIZE / 2) + HIT_BUFFER;

    if (isHit) {
      const isOverdriveStart = overdriveHitsLeft === 0 && (combo + 1) % 40 === 0;
      if (isOverdriveStart) playSound('overdrive');
      else if (isDiamondTarget) playSound('diamond');
      else playHit(combo + 1);

      let isEndingOverdrive = false;

      if (focusTapsLeft > 0) {
        setFocusTapsLeft(prev => prev - 1); 
        if (focusTapsLeft - 1 === 0) { cancelAnimation(focusScale); focusScale.value = 1; }
      }

      if (overdriveHitsLeft > 0) {
        setOverdriveHitsLeft(prev => prev - 1);
        if (overdriveHitsLeft - 1 === 0) {
          isEndingOverdrive = true;
        }
      }

      const newCombo = combo + 1;
      setCombo(newCombo);
      setRunMaxCombo((c) => Math.max(c, newCombo));
      setLifetimeMaxCombo((c) => Math.max(c, newCombo));

      let nextZoneSizeForNextTarget: number | undefined;
      if (newCombo >= DYNAMIC_COMBO_THRESHOLD) {
        const nextScale = Number((0.75 + Math.random() * 0.6).toFixed(2));
        setDynamicZoneScale(nextScale);
        nextZoneSizeForNextTarget = computeActiveZoneSize(newCombo, nextScale);
      } else {
        setDynamicZoneScale(1);
      }
      
      updateStatsRecord(STORAGE_KEYS.maxCombo, newCombo);
      updateStatsRecord(STORAGE_KEYS.weeklyMaxCombo, newCombo);
      
      flashHit();
      showHit(isPerfect, isDiamondTarget ? COLORS.diamond : COLORS.target);

      const tier = getRewardTier(newCombo, activeWorld.id);
      const diamondGain = tier.gain;
      const currentMultiplier = isOverdrive ? multiplier * 6 : multiplier;
      const perfectScale = isPerfect ? 1 + PERFECT_BONUS : 1;

      if (isFirewallActive) {
        await hapticNotification(Haptics.NotificationFeedbackType.Success);
        
        if (isDiamondTarget) {
          updateAndPersistDiamonds(diamondGain + 2);
          setRunDiamondsEarned((d) => d + diamondGain + 2);
          const reward = Math.floor(BASE_REWARD * currentMultiplier * perfectScale);
          setScore((s) => s + reward);
          playScoreAnimation(reward);
        } else {
          const reward = Math.floor(BASE_REWARD * currentMultiplier * 4 * perfectScale);
          setScore((s) => s + reward);
          playScoreAnimation(reward);
        }
      } else if (isDiamondTarget) {
        await hapticNotification(Haptics.NotificationFeedbackType.Success);
        const diamondReward = diamondGain + (isPerfect ? 1 : 0);
        updateAndPersistDiamonds(diamondReward);
        setRunDiamondsEarned((d) => d + diamondReward);
        playScoreAnimation(diamondReward, true);
      } else {
        await hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
        const worldMultiplier = activeWorld.id === 'poh_vault' ? 5 : 1;
        const retroMult = activeWorld.id === 'retro' ? 1.2 : 1;
        const reward = Math.floor(BASE_REWARD * currentMultiplier * worldMultiplier * retroMult * perfectScale);
        
        setScore((s) => s + reward);
        playScoreAnimation(reward);
      }

      if (isOverdrive) {
        updateAndPersistDiamonds(1);
        setRunDiamondsEarned(d => d + 1);
      }

      let nextDirection = direction;
      let nextDuration = getSpeedDuration(newCombo);

      if (isFirewallActive) {
        if (firewallChange === 'reverse') {
          nextDirection = -direction;
          setDirection(nextDirection);
        }
        if (firewallChange === 'fast') nextDuration *= 0.8;
        if (firewallChange === 'slow') nextDuration *= 1.25;
        if (firewallChange) hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
        setFirewallChange(pickFirewallChange());
      } else {
        if (newCombo % 5 === 0) {
          nextDirection = direction === 1 ? -1 : 1;
          setDirection(nextDirection);
        }
      }

      const riskInterval = activeWorld.id === 'blood' ? 5 : 10;
      
      // Diamonds are safe the moment they are won, so Diamond Mine has nothing to cash out or risk.
      if (isEndingOverdrive && activeWorld.id !== 'diamond_world') {
        await enterRiskMode(); 
        return;
      } else if (newCombo > 0 && newCombo % 40 === 0) {
        setOverdriveHitsLeft(10);
        showFirewallWarning('Overdrive');
        hapticNotification(Haptics.NotificationFeedbackType.Success);
      } else if (!isOverdrive && newCombo % riskInterval === 0 && activeWorld.id !== 'diamond_world') { 
        if (activeWorld.id === 'cyber') {
          const newMult = multiplier * 2;
          setMultiplier(newMult);
          updateStatsRecord(STORAGE_KEYS.maxMultiplier, newMult);
          updateStatsRecord(STORAGE_KEYS.weeklyMaxMultiplier, newMult);
          showNearMiss(`NEON OVERDRIVE! x${newMult}`);
          await hapticNotification(Haptics.NotificationFeedbackType.Success);
        } else {
          await enterRiskMode(); 
          return; 
        }
      }

      randomizeTarget(nextZoneSizeForNextTarget, newCombo);
      startRotation(nextDuration, nextDirection, isPerfect ? PERFECT_PAUSE_MS : 0);
    } else if (isDecoyHit) {
      playSound(isShieldActive ? 'shield' : 'mine');
      await hapticNotification(Haptics.NotificationFeedbackType.Error);

      if (isShieldActive) {
        setIsShieldActive(false);
        cancelAnimation(shieldScale); shieldScale.value = 1;
        flashMiss();
        showNearMiss('Shield blocked a mine');
        const nextDirection = direction === 1 ? -1 : 1;
        setDirection(nextDirection);
        randomizeTarget(undefined, combo);
        startRotation(getSpeedDuration(combo), nextDirection);
        return;
      }

      flashMiss();
      const mine = applyMineHit(score, combo, multiplier, startMultBonus);
      setScore(mine.score);
      setCombo(mine.combo);
      setMultiplier(mine.multiplier);
      setDynamicZoneScale(1);
      showNearMiss(mine.penalty > 0 ? `Mine: -$${formatNumber(mine.penalty)}, half multiplier` : 'Mine: half multiplier');
      randomizeTarget(undefined, mine.combo);
      startRotation(getSpeedDuration(mine.combo), direction);
    } else {
      playSound(isShieldActive ? 'shield' : 'miss');
      await hapticNotification(Haptics.NotificationFeedbackType.Error);

      // Nobody should lose their very first heist before they know the game.
      if (isNewPlayer && combo < PRACTICE_HITS) {
        flashMiss();
        showNearMiss('Missed! Try again');
        startRotation(getSpeedDuration(combo), direction);
        return;
      }

      if (isShieldActive) {
        setIsShieldActive(false);
        cancelAnimation(shieldScale); shieldScale.value = 1;
        flashMiss();
        showNearMiss('Shield broken');
        const nextDirection = direction === 1 ? -1 : 1;
        setDirection(nextDirection);
        randomizeTarget();
        startRotation(getSpeedDuration(combo), nextDirection);
        return;
      }

      flashMiss();
      if (isNearMiss) showNearMiss();
      
      if (!hasRevivedThisRun && adLoaded && combo >= 10) {
        setGameState('REVIVE_OFFER');
      } else {
        await processGameOver();
      }
    }
  };

  const radius = (CIRCLE_SIZE - STROKE_WIDTH) / 2;
  const riskInterval = activeWorld.id === 'blood' ? 5 : 10;
  const isVaultLocked = gameState === 'GAMEOVER' || gameState === 'REVIVE_OFFER';
  const modeColor = isOverdrive
    ? '#FFC83D'
    : isFirewallActive && gameState !== 'START'
      ? '#FF8A00'
      : isBossScene && activeBoss
        ? activeBoss.themeColor
        : isVaultLocked ? COLORS.danger : undefined;

  // The music gets busier with the combo, and is calm everywhere else.
  const isBusy = isOverdrive || combo >= 25 || (isFirewallActive && gameState === 'PLAYING');
  const musicLevel = gameState === 'BOSS_BATTLE'
    ? (activeBoss && getBossPhase(activeBoss.targetHits, bossHitsLeft) > 0 ? 2 : 1)
    : gameState === 'PLAYING' ? (isBusy ? 2 : combo >= 10 ? 1 : 0) : 0;
  useEffect(() => { setMusicLevel(musicLevel); }, [musicLevel]);

  // The moon of Blood Moon fills up with every risk taken.
  const bloodLevel = activeWorld.id === 'blood' && gameState !== 'START' ? Math.min(1, 0.12 + 0.11 * Math.log2(multiplier / startMultBonus)) : 1;
  const sceneColor = gameState === 'CASHED_OUT' ? COLORS.gold : modeColor;

  // Armor takes the first tap without changing anything.
  const pointerChange: PointerChange = isFirewallActive ? firewallChange
    : combo > 0 && (combo + 1) % 5 === 0 && !(activeBoss && isTargetArmored) ? 'reverse' : null;
  const nextChange = pointerChange
    ? { reverse: 'Reversing next', fast: 'Faster next', slow: 'Slower next' }[pointerChange]
    : isNewPlayer && gameState === 'PLAYING' ? getFirstHeistHint(combo) : null;

  const canTapVault = ['PLAYING', 'START', 'CASHED_OUT', 'TUTORIAL', 'MINE_TUTORIAL', 'BOSS_BATTLE'].includes(gameState);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: displayWorld.bg }]}>
      <Animated.View ref={screenRef} collapsable={false} style={[styles.mainWrap, { backgroundColor: displayWorld.bg }, shakeStyle]}>
        
        <WorldScene worldId={activeWorld.id} modeColor={sceneColor} bloodLevel={bloodLevel} />

        <GameHeader 
          activeWorld={displayWorld}
          activeSkin={activeSkin}
          bank={bank}
          diamonds={diamonds}
          gameState={gameState}
          score={score}
          lastRewardEarned={lastRewardEarned}
          lastRewardIsDiamond={lastRewardIsDiamond}
          multiplier={isOverdrive ? multiplier * 6 : multiplier}
          floatingScoreStyle={floatingScoreStyle}
          isShieldActive={isShieldActive}
          shieldAnimStyle={shieldAnimStyle}
          isFrozen={isFrozen}
          freezeAnimStyle={freezeAnimStyle}
          focusTapsLeft={focusTapsLeft}
          focusAnimStyle={focusAnimStyle}
          combo={combo}
          nextChange={nextChange}
          nearMissText={nearMissText}
          runDiamondsEarned={runDiamondsEarned} 
          currentRewardTier={currentRewardTier} 
          isFirewallActive={isFirewallActive}
          activeBoss={activeBoss}
          bossHitsLeft={bossHitsLeft}
          bossLives={bossLives}
        />

        <Pressable testID="vault-touch-area" style={styles.touchArea} onPressIn={canTapVault ? handleTap : undefined} disabled={!canTapVault}>
          <Animated.View style={vaultLiftStyle}>
            {gameState === 'RISK' || gameState === 'CASHED_OUT' ? (
              <VaultOpen
                size={CIRCLE_SIZE}
                trackRadius={radius}
                trackWidth={STROKE_WIDTH}
                worldId={activeWorld.id}
                isOpen={gameState === 'CASHED_OUT'}
                isSkipped={isWinSkipped}
                loot={getLootTier(score, activeWorld.id === 'diamond_world')}
              />
            ) : (
              <VaultRing 
                CIRCLE_SIZE={CIRCLE_SIZE}
                STROKE_WIDTH={STROKE_WIDTH}
                radius={radius}
                activeWorld={displayWorld}
                targetOpacityStyle={targetOpacityStyle}
                targetOffsetStyle={targetOffsetStyle}
                isDiamondTarget={isDiamondTarget}
                targetAngle={targetAngle}
                zoneSize={activeZoneSize}
                direction={direction}
                nextChange={pointerChange}
                riskInterval={riskInterval}
                modeColor={modeColor}
                gameState={gameState}
                hitFlashStyle={hitFlashStyle}
                lastHit={lastHit}
                pointerAnimatedStyle={pointerAnimatedStyle}
                activeSkin={activeSkin}
                currentRewardTier={currentRewardTier} 
                activeBoss={isBossScene ? activeBoss : null}
                bossHitsLeft={bossHitsLeft}
                isTargetArmored={isTargetArmored}
                fakeAngles={fakeAngles}
                combo={combo}
                isOverdrive={isOverdrive}
                isLocked={isVaultLocked}
                isDecoyActive={isDecoyActive}
                decoyAngle={decoyAngle}
                decoyZoneSize={DECOY_ZONE_SIZE}
              />
            )}
          </Animated.View>
        </Pressable>

        {!isNewPlayer && <TacticalArsenal 
          gameState={gameState}
          inventory={inventory}
          isInventoryOpen={isInventoryOpen}
          toggleInventory={toggleInventory}
          usedPowers={usedPowers}
          activateShield={activateShield}
          activateFreeze={activateFreeze}
          activateFocus={activateFocus}
          bagItem1Style={bagItem1Style}
          bagItem2Style={bagItem2Style}
          bagItem3Style={bagItem3Style}
        />}

        <GameUI 
          gameState={gameState}
          setGameState={setGameState}
          activeWorld={displayWorld}
          mainNextUnlock={getNextUnlock(bank, diamonds, unlockedItems.skins, unlockedItems.worlds)}
          isWinSkipped={isWinSkipped}
          isCapturing={isCapturing}
          missionBadge={missionBadge}
          isDailyDone={isDailyDone}
          score={score}
          multiplier={multiplier}
          consolationPrize={consolationPrize}
          runMaxCombo={runMaxCombo}
          runDiamondsEarned={runDiamondsEarned}
          showRiskTutorial={showRiskTutorial}
          dismissRiskTutorial={dismissRiskTutorial}
          handleCashOut={handleCashOut}
          handleRiskIt={handleRiskIt}
          handleBankHalf={combo >= riskInterval * 2 ? handleBankHalf : null}
          securedCash={securedCash}
          processGameOver={processGameOver}
          startGame={gameState === 'GAMEOVER' && activeBoss ? () => startBossBattle(activeBoss) : requestStartGame}
          bossHitsLeft={bossHitsLeft}
          handleShareResult={handleShareResult}
          onRevive={() => { showAd(rewardedAd).catch((e) => console.log('No ad', e)); }}
          successPulseStyle={successPulseStyle}
          isNewPlayer={isNewPlayer}
          dailyModal={dailyModal}
          setDailyModal={setDailyModal}
          handleClaimDaily={handleClaimDaily}
          hackerRank={getHackerRank(totalHeists, lifetimeMaxCombo)}
          special={special}
          onSpecialAnswer={answerSpecial}
          bank={bank}
          rankUpModal={rankUpModal}
          setRankUpModal={setRankUpModal}
          firewallWarning={firewallWarning} 
          startBossBattle={startBossBattle}
          activeBoss={activeBoss}
        />

        {__DEV__ && (
          <DevPanel actions={gameState === 'PLAYING' ? [
            ['Next hit: choice', () => setCombo(19)],
            ['Next hit: overdrive', () => setCombo(39)],
            ['Combo 75', () => setCombo(75)],
          ] : gameState === 'START' ? [
            ['+$100,000', () => updateAndPersistBank(100000)],
            ['+500 diamonds', () => updateAndPersistDiamonds(500)],
            ...BOSSES.map((boss): [string, () => void] => [`Fight ${boss.name}`, () => startBossBattle(boss)]),
          ] : []} />
        )}

      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  mainWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  touchArea: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%' },
});