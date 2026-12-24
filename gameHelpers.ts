import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { Boss, MISSIONS, Mission, SKINS, WORLDS, Skin, World, WEEKLY_MISSIONS, SKILLS } from './gamedata';

export const STORAGE_KEYS = {
  bank: 'vault_bank',
  diamonds: 'vault_diamonds',
  unlockedSkins: 'vault_unlocked_skins',
  equippedSkin: 'vault_equipped_skin',
  unlockedWorlds: 'vault_unlocked_worlds',
  equippedWorld: 'vault_equipped_world',
  claimedMissions: 'vault_claimed_missions',
  maxCombo: 'stat_maxCombo',
  maxMultiplier: 'stat_maxMultiplier',
  maxBank: 'stat_maxBank',
  bestRunCash: 'stat_best_run_cash',
  bestRunDiamonds: 'stat_best_run_diamonds',
  totalHeists: 'stat_total_heists',
  diamondTutorial: 'has_seen_tutorial',
  coreTutorial: 'has_seen_core_tutorial',
  riskTutorial: 'has_seen_risk_tutorial',
  mineTutorial: 'has_seen_mine_tutorial',
  lastDailyClaim: 'last_daily_claim_date',
  dailyStreak: 'daily_streak_count',
  hapticsEnabled: 'settings_haptics_enabled',
  soundEnabled: 'settings_sound_enabled',
  musicEnabled: 'settings_music_enabled',
  inv_smart_shield: 'inv_smart_shield',
  inv_time_freeze: 'inv_time_freeze',
  inv_precision_focus: 'inv_precision_focus',

  weeklyExpiry: 'weekly_missions_expiry_time',
  weeklyActiveIds: 'weekly_active_missions_ids',
  weeklyClaimed: 'weekly_missions_claimed_ids',
  weeklyHeistsCount: 'weekly_stat_heists_count',
  weeklyMaxCombo: 'weekly_stat_max_combo',
  weeklyMaxMultiplier: 'weekly_stat_max_multiplier',

  prestigeMultiplier: 'stat_prestige_mult',
  gamesSinceFirewall: 'stat_games_firewall',

  // --- V2.0 SKILLS & BOSSES ---
  sessions: 'stat_sessions',
  lastReviewAsk: 'last_review_ask',
  dailyRun: 'daily_vault_run',
  dailyHistory: 'daily_vault_history',
  playerSkills: 'vault_player_skills',
  unlockedBosses: 'vault_unlocked_bosses',
  defeatedBosses: 'vault_defeated_bosses',
  bossPrizeDays: 'vault_boss_prize_days',
  pendingBossBattle: 'pending_boss_battle',
} as const;

export const APP_STORE_URL = 'https://apps.apple.com/app/id6771778269';

export function formatNumber(num: number): string {
  return num.toLocaleString();
}

export async function getPowerUpInventory(): Promise<Record<string, number>> {
  const shield = await SecureStore.getItemAsync(STORAGE_KEYS.inv_smart_shield);
  const freeze = await SecureStore.getItemAsync(STORAGE_KEYS.inv_time_freeze);
  const focus = await SecureStore.getItemAsync(STORAGE_KEYS.inv_precision_focus);
  return {
    smart_shield: shield ? Number(shield) : 0,
    time_freeze: freeze ? Number(freeze) : 0,
    precision_focus: focus ? Number(focus) : 0,
  };
}

export async function addPowerUp(id: string, amount: number = 1): Promise<number> {
  const key = `inv_${id}` as keyof typeof STORAGE_KEYS;
  const currentStr = await SecureStore.getItemAsync(STORAGE_KEYS[key]);
  const current = currentStr ? Number(currentStr) : 0;
  const newVal = current + amount;
  await SecureStore.setItemAsync(STORAGE_KEYS[key], newVal.toString());
  return newVal;
}

export function getNextSundayMidnight(): number {
  const d = new Date();
  const day = d.getDay();
  const daysToSunday = day === 0 ? 7 : 7 - day;
  const nextSunday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + daysToSunday, 23, 59, 59, 999);
  return nextSunday.getTime();
}

export async function loadWeeklyMissionsData() {
  const now = Date.now();
  const expiryStr = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyExpiry);
  let expiry = expiryStr ? Number(expiryStr) : 0;

  if (now > expiry || !expiryStr) {
    expiry = getNextSundayMidnight();
    await SecureStore.setItemAsync(STORAGE_KEYS.weeklyExpiry, expiry.toString());
    await SecureStore.setItemAsync(STORAGE_KEYS.weeklyClaimed, JSON.stringify([]));
    await SecureStore.setItemAsync(STORAGE_KEYS.weeklyHeistsCount, '0');
    await SecureStore.setItemAsync(STORAGE_KEYS.weeklyMaxCombo, '0');
    await SecureStore.setItemAsync(STORAGE_KEYS.weeklyMaxMultiplier, '1');

    const shuffled = [...WEEKLY_MISSIONS].sort(() => 0.5 - Math.random());
    const pickedIds = shuffled.slice(0, 3).map(m => m.id);
    await SecureStore.setItemAsync(STORAGE_KEYS.weeklyActiveIds, JSON.stringify(pickedIds));
  }

  const activeIdsRaw = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyActiveIds);
  const activeIds: string[] = activeIdsRaw ? JSON.parse(activeIdsRaw) : [];
  const activeMissions = WEEKLY_MISSIONS.filter(m => activeIds.includes(m.id));

  const claimedRaw = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyClaimed);
  const claimed: string[] = claimedRaw ? JSON.parse(claimedRaw) : [];

  const weeklyHeists = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyHeistsCount);
  const wCombo = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyMaxCombo);
  const wMult = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyMaxMultiplier);

  const diff = expiry - now;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);

  return {
    missions: activeMissions,
    claimed,
    weeklyHeists: weeklyHeists ? Number(weeklyHeists) : 0,
    weeklyMaxCombo: wCombo ? Number(wCombo) : 0,
    weeklyMaxMultiplier: wMult ? Number(wMult) : 1,
    countdown: `${days}d ${hours}h left`,
  };
}

export async function incrementWeeklyHeists() {
  const current = await SecureStore.getItemAsync(STORAGE_KEYS.weeklyHeistsCount);
  const next = (current ? Number(current) : 0) + 1;
  await SecureStore.setItemAsync(STORAGE_KEYS.weeklyHeistsCount, next.toString());
}

let hapticsEnabledCache: boolean | null = null;

export async function loadHapticsEnabled(): Promise<boolean> {
  const value = await SecureStore.getItemAsync(STORAGE_KEYS.hapticsEnabled);
  hapticsEnabledCache = value === null ? true : value === 'true';
  return hapticsEnabledCache;
}

export function setHapticsEnabledCache(enabled: boolean) {
  hapticsEnabledCache = enabled;
}

async function hapticsOn(): Promise<boolean> {
  if (hapticsEnabledCache === null) await loadHapticsEnabled();
  return hapticsEnabledCache ?? true;
}

export async function hapticImpact(style: Haptics.ImpactFeedbackStyle) {
  if (await hapticsOn()) await Haptics.impactAsync(style);
}

export async function hapticNotification(type: Haptics.NotificationFeedbackType) {
  if (await hapticsOn()) await Haptics.notificationAsync(type);
}

// The player's own date, so a new day starts at their midnight.
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function todayKey(): string {
  return dayKey(new Date());
}

export function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

export type DailyRewardInfo = {
  canClaim: boolean;
  streak: number;
  cashReward: number;
  diamondReward: number;
};

// Seven days that grow, then again from the start. The big prize is on day 7.
export function getDailyReward(streak: number) {
  const day = ((streak - 1) % 7) + 1;
  return { cash: 300 * day, diamonds: day === 7 ? 30 : day === 5 ? 10 : day === 3 ? 5 : 0 };
}

export async function getDailyRewardInfo(): Promise<DailyRewardInfo> {
  const last = await SecureStore.getItemAsync(STORAGE_KEYS.lastDailyClaim);
  const streakRaw = await SecureStore.getItemAsync(STORAGE_KEYS.dailyStreak);
  let streak = streakRaw ? Number(streakRaw) : 0;
  const today = todayKey();

  if (last === today) {
    return { canClaim: false, streak, cashReward: 0, diamondReward: 0 };
  }

  if (last === yesterdayKey()) {
    streak += 1;
  } else {
    streak = 1;
  }

  const { cash: cashReward, diamonds: diamondReward } = getDailyReward(streak);
  return { canClaim: true, streak, cashReward, diamondReward };
}

export async function claimDailyReward(): Promise<DailyRewardInfo> {
  const info = await getDailyRewardInfo();
  if (!info.canClaim) return info;

  const bankRaw = await SecureStore.getItemAsync(STORAGE_KEYS.bank);
  const diamondsRaw = await SecureStore.getItemAsync(STORAGE_KEYS.diamonds);
  const bank = bankRaw ? Number(bankRaw) : 0;
  const diamonds = diamondsRaw ? Number(diamondsRaw) : 0;

  const newBank = bank + info.cashReward;
  const newDiamonds = diamonds + info.diamondReward;
  await SecureStore.setItemAsync(STORAGE_KEYS.bank, newBank.toString());
  await SecureStore.setItemAsync(STORAGE_KEYS.diamonds, newDiamonds.toString());
  await updateMaxBank(newBank);
  await SecureStore.setItemAsync(STORAGE_KEYS.lastDailyClaim, todayKey());
  await SecureStore.setItemAsync(STORAGE_KEYS.dailyStreak, info.streak.toString());

  return { ...info, canClaim: false };
}

export async function updateMaxBank(value: number) {
  const saved = await SecureStore.getItemAsync(STORAGE_KEYS.maxBank);
  if (!saved || value > Number(saved)) {
    await SecureStore.setItemAsync(STORAGE_KEYS.maxBank, value.toString());
  }
}

export async function incrementTotalHeists() {
  const saved = await SecureStore.getItemAsync(STORAGE_KEYS.totalHeists);
  const next = (saved ? Number(saved) : 0) + 1;
  await SecureStore.setItemAsync(STORAGE_KEYS.totalHeists, next.toString());
  return next;
}

export async function countClaimableMissions(): Promise<number> {
  const [maxCombo, maxMult, maxBank, claimedRaw, weeklyInfo] = await Promise.all([
    SecureStore.getItemAsync(STORAGE_KEYS.maxCombo),
    SecureStore.getItemAsync(STORAGE_KEYS.maxMultiplier),
    SecureStore.getItemAsync(STORAGE_KEYS.maxBank),
    SecureStore.getItemAsync(STORAGE_KEYS.claimedMissions),
    loadWeeklyMissionsData(),
  ]);

  const stats = {
    combo: maxCombo ? Number(maxCombo) : 0,
    multiplier: maxMult ? Number(maxMult) : 1,
    bank: maxBank ? Number(maxBank) : 0,
  };
  const claimed: string[] = claimedRaw ? JSON.parse(claimedRaw) : [];

  let count = MISSIONS.filter((m) => {
    if (claimed.includes(m.id)) return false;
    if (m.type === 'combo') return stats.combo >= m.target;
    if (m.type === 'multiplier') return stats.multiplier >= m.target;
    return stats.bank >= m.target;
  }).length;

  weeklyInfo.missions.forEach((wm) => {
    if (weeklyInfo.claimed.includes(wm.id)) return;
    let completed = false;
    if (wm.type === 'combo' && weeklyInfo.weeklyMaxCombo >= wm.target) completed = true;
    if (wm.type === 'multiplier' && weeklyInfo.weeklyMaxMultiplier >= wm.target) completed = true;
    if (wm.type === 'weekly_heists' && weeklyInfo.weeklyHeists >= wm.target) completed = true;
    if (completed) count += 1;
  });

  return count;
}

export type NextUnlock = {
  name: string;
  currency: 'cash' | 'diamond';
  price: number;
  missing: number;
};

export function getNextUnlock(
  bank: number,
  diamonds: number,
  unlockedSkins: string[],
  unlockedWorlds: string[]
): NextUnlock | null {
  const locked: { item: Skin | World; type: 'skin' | 'world' }[] = [];
  SKINS.forEach((s) => {
    if (!unlockedSkins.includes(s.id) && s.price > 0) locked.push({ item: s, type: 'skin' });
  });
  WORLDS.forEach((w) => {
    if (!unlockedWorlds.includes(w.id) && w.price > 0) locked.push({ item: w, type: 'world' });
  });

  locked.sort((a, b) => {
    const aCost = a.item.currency === 'cash' ? a.item.price : a.item.price * 1000;
    const bCost = b.item.currency === 'cash' ? b.item.price : b.item.price * 1000;
    return aCost - bCost;
  });

  const next = locked[0];
  if (!next) return null;

  const funds = next.item.currency === 'cash' ? bank : diamonds;
  return {
    name: next.item.name,
    currency: next.item.currency,
    price: next.item.price,
    missing: Math.max(0, next.item.price - funds),
  };
}

// Shown during the very first heist, instead of screens to read before it.
export const PRACTICE_HITS = 10; // a miss costs nothing until the first risk choice
export const GREEN_ONLY_HITS = 4;
export function getFirstHeistHint(combo: number): string | null {
  if (combo === 0) return 'Tap when the pointer is on green';
  return combo < GREEN_ONLY_HITS ? 'The bright middle pays more' : null;
}

export const PRESTIGE_TIERS = [
  { cost: 1000000000, mult: 1024 },
  { cost: 500000000, mult: 512 },
  { cost: 100000000, mult: 256 },
  { cost: 50000000, mult: 128 },
  { cost: 25000000, mult: 64 },
  { cost: 10000000, mult: 32 },
  { cost: 6000000, mult: 16 },
  { cost: 4000000, mult: 8 },
  { cost: 2000000, mult: 4 },
  { cost: 1000000, mult: 2 },
];

export function getPrestigeOffer(bank: number, currentMult: number) {
  for (const tier of PRESTIGE_TIERS) {
    if (bank >= tier.cost && tier.mult > currentMult) {
      return tier;
    }
  }
  return null;
}

export const RANKS_ORDER = [
  'SCRIPT KIDDIE', 'PACKET SNIFFER', 'MALWARE DEV', 'WHITE HAT',
  'SYSTEM ADMIN', 'BLACK HAT', 'CYBER DEMON', 'NETRUNNER',
  'MASTER PHANTOM', 'GHOST IN THE MACHINE', 'THE ARCHITECT',
  'CYBER GOD', 'APEX SINGULARITY'
];

export function getHackerRank(heists: number, maxCombo: number): string {
  if (heists >= 2500 || maxCombo >= 150) return 'APEX SINGULARITY';
  if (heists >= 1000 || maxCombo >= 120) return 'CYBER GOD';
  if (heists >= 750 || maxCombo >= 100) return 'THE ARCHITECT';
  if (heists >= 500 || maxCombo >= 85) return 'GHOST IN THE MACHINE';
  if (heists >= 350 || maxCombo >= 70) return 'MASTER PHANTOM';
  if (heists >= 200 || maxCombo >= 55) return 'NETRUNNER';
  if (heists >= 120 || maxCombo >= 45) return 'CYBER DEMON';
  if (heists >= 80 || maxCombo >= 35) return 'BLACK HAT';
  if (heists >= 50 || maxCombo >= 25) return 'SYSTEM ADMIN';
  if (heists >= 25 || maxCombo >= 20) return 'WHITE HAT';
  if (heists >= 10 || maxCombo >= 12) return 'MALWARE DEV';
  if (heists >= 5 || maxCombo >= 8) return 'PACKET SNIFFER';
  return 'SCRIPT KIDDIE';
}

export function getRankReward(rank: string): { type: 'cash' | 'diamond', amount: number } | null {
  switch (rank) {
    case 'PACKET SNIFFER': return { type: 'cash', amount: 1500 };
    case 'MALWARE DEV': return { type: 'cash', amount: 4000 };
    case 'WHITE HAT': return { type: 'diamond', amount: 25 };
    case 'SYSTEM ADMIN': return { type: 'cash', amount: 12000 };
    case 'BLACK HAT': return { type: 'diamond', amount: 75 };
    case 'CYBER DEMON': return { type: 'cash', amount: 40000 };
    case 'NETRUNNER': return { type: 'diamond', amount: 150 };
    case 'MASTER PHANTOM': return { type: 'diamond', amount: 300 };
    case 'GHOST IN THE MACHINE': return { type: 'diamond', amount: 500 };
    case 'THE ARCHITECT': return { type: 'diamond', amount: 1000 };
    case 'CYBER GOD': return { type: 'diamond', amount: 2000 };
    case 'APEX SINGULARITY': return { type: 'diamond', amount: 4000 };
    default: return null;
  }
}

export function getNextRankDetails(heists: number, maxCombo: number) {
  const currentRank = getHackerRank(heists, maxCombo);
  const currentIndex = RANKS_ORDER.indexOf(currentRank);

  if (currentIndex === RANKS_ORDER.length - 1) {
    return null;
  }

  const nextRank = RANKS_ORDER[currentIndex + 1];
  let targetHeists = 0;
  let targetCombo = 0;

  switch (nextRank) {
    case 'PACKET SNIFFER': targetHeists = 5; targetCombo = 8; break;
    case 'MALWARE DEV': targetHeists = 10; targetCombo = 12; break;
    case 'WHITE HAT': targetHeists = 25; targetCombo = 20; break;
    case 'SYSTEM ADMIN': targetHeists = 50; targetCombo = 25; break;
    case 'BLACK HAT': targetHeists = 80; targetCombo = 35; break;
    case 'CYBER DEMON': targetHeists = 120; targetCombo = 45; break;
    case 'NETRUNNER': targetHeists = 200; targetCombo = 55; break;
    case 'MASTER PHANTOM': targetHeists = 350; targetCombo = 70; break;
    case 'GHOST IN THE MACHINE': targetHeists = 500; targetCombo = 85; break;
    case 'THE ARCHITECT': targetHeists = 750; targetCombo = 100; break;
    case 'CYBER GOD': targetHeists = 1000; targetCombo = 120; break;
    case 'APEX SINGULARITY': targetHeists = 2500; targetCombo = 150; break;
  }

  const heistsProgress = Math.min(heists / targetHeists, 1);
  const comboProgress = Math.min(maxCombo / targetCombo, 1);

  return {
    name: nextRank,
    targetHeists,
    targetCombo,
    heistsProgress,
    comboProgress,
    reward: getRankReward(nextRank)
  };
}

export function getCumulativeRankRewards(oldRank: string, newRank: string) {
  const oldIndex = RANKS_ORDER.indexOf(oldRank);
  const newIndex = RANKS_ORDER.indexOf(newRank);
  let totalCash = 0;
  let totalDiamonds = 0;

  if (oldIndex >= 0 && newIndex > oldIndex) {
    for (let i = oldIndex + 1; i <= newIndex; i++) {
      const reward = getRankReward(RANKS_ORDER[i]);
      if (reward) {
        if (reward.type === 'cash') totalCash += reward.amount;
        if (reward.type === 'diamond') totalDiamonds += reward.amount;
      }
    }
  }
  return { cash: totalCash, diamonds: totalDiamonds };
}

export function getRewardTier(nextCombo: number, worldId: string) {
  const SILVER = '#E6E8FA';
  const GOLD = '#FFD700';
  const RED = '#FF2A2A';
  const BLACK = '#0A0A0A';

  if (worldId === 'cyber') {
    return { gain: 5, color: BLACK, isBlack: true };
  } else if (worldId === 'diamond_world') {
    if (nextCombo >= 26) return { gain: 4, color: RED };
    if (nextCombo >= 16) return { gain: 3, color: GOLD };
    if (nextCombo >= 11) return { gain: 2, color: SILVER };
    return { gain: 1, color: '#00FFFF' };
  } else if (worldId === 'nebula') {
    if (nextCombo >= 126) return { gain: 6, color: RED };
    return { gain: 5, color: GOLD };
  } else {
    if (nextCombo >= 126) return { gain: 4, color: RED };
    if (nextCombo >= 101) return { gain: 3, color: GOLD };
    if (nextCombo >= 51) return { gain: 2, color: SILVER };
    return { gain: 1, color: '#00FFFF' };
  }
}

// --- V2.0 SKILLS FUNCTIONS ---

export async function getPlayerSkills(): Promise<Record<string, number>> {
  const skillsRaw = await SecureStore.getItemAsync(STORAGE_KEYS.playerSkills);
  return skillsRaw ? JSON.parse(skillsRaw) : {};
}

export async function upgradeSkillLevel(skillId: string): Promise<number> {
  const skills = await getPlayerSkills();
  const currentLevel = skills[skillId] || 0;
  const newLevel = currentLevel + 1;
  skills[skillId] = newLevel;
  await SecureStore.setItemAsync(STORAGE_KEYS.playerSkills, JSON.stringify(skills));
  return newLevel;
}

export async function getSkillBonus(skillId: string): Promise<number> {
  const skills = await getPlayerSkills();
  const currentLevel = skills[skillId] || 0;

  const skillDef = SKILLS.find(s => s.id === skillId);
  if (!skillDef) return 0;

  const levelDef = skillDef.levels.find(l => l.level === currentLevel);
  return levelDef ? levelDef.value : 0;
}

// --- BOSS REWARDS ---
export const BOSS_REPLAY_FRACTION = 0.1;

export function getBossReward(boss: Pick<Boss, 'rewardCash' | 'rewardDiamonds'>, isReplay: boolean) {
  const fraction = isReplay ? BOSS_REPLAY_FRACTION : 1;
  return {
    cash: Math.floor(boss.rewardCash * fraction),
    diamonds: Math.floor(boss.rewardDiamonds * fraction),
  };
}

// A beaten boss pays its rematch prize once a day, so repeating an easy fight can't replace heists.
export async function getBossPrizeDays(): Promise<Record<string, string>> {
  const saved = await SecureStore.getItemAsync(STORAGE_KEYS.bossPrizeDays);
  return saved ? JSON.parse(saved) : {};
}

export async function saveBossPrizeDay(bossId: string) {
  const days = await getBossPrizeDays();
  await SecureStore.setItemAsync(STORAGE_KEYS.bossPrizeDays, JSON.stringify({ ...days, [bossId]: todayKey() }));
}

// --- WORLD PACE ---
const DEFAULT_PACE = { start: 2000, step: 60, min: 800 };
const WORLD_PACE: Record<string, typeof DEFAULT_PACE> = {
  retro: { start: 2200, step: 54, min: 800 },
  diamond_world: { start: 1200, step: 45, min: 550 },
  poh_vault: { start: 1300, step: 30, min: 700 },
  nebula: { start: 1500, step: 50, min: 700 },
};

// Milliseconds for one turn of the pointer.
export function getWorldTurnMs(worldId: string, combo: number): number {
  const { start, step, min } = WORLD_PACE[worldId] ?? DEFAULT_PACE;
  return Math.max(min, start - combo * step);
}

// Blood Moon offers a risk twice as often, so each one taken makes the target 6% smaller, down to 55%.
export function getBloodMoonZoneScale(multiplier: number, startMultiplier: number): number {
  const risks = Math.max(0, Math.log2(multiplier / startMultiplier));
  return Math.max(0.55, 1 - 0.06 * risks);
}

// --- PERFECT HITS ---
export const PERFECT_PART = 0.24; // the middle of the target that counts as perfect
export const PERFECT_BONUS = 0.5; // extra cash, as a part of a normal hit

export const isPerfectHit = (distanceFromCenter: number, zoneSize: number) => distanceFromCenter <= (zoneSize * PERFECT_PART) / 2;

// --- MINES ---
export const MINE_COMBO_LOSS = 10;
export const MINE_CASH_PENALTY_FRACTION = 0.15;

// A mine costs cash, combo and half the multiplier, so hitting one is never worth it.
export function applyMineHit(score: number, combo: number, multiplier: number, minMultiplier: number) {
  const penalty = Math.floor(score * MINE_CASH_PENALTY_FRACTION);
  return {
    penalty,
    score: score - penalty,
    combo: Math.max(0, combo - MINE_COMBO_LOSS),
    multiplier: Math.max(minMultiplier, Math.floor(multiplier / 2)),
  };
}

export const titleCase = (text: string) => text.toLowerCase().replace(/(^|[\s.-])\w/g, (c) => c.toUpperCase());
