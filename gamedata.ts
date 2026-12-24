export interface Skin {
  id: string;
  name: string;
  currency: 'cash' | 'diamond';
  price: number;
  color: string;
  accent: string;
  trail: 'smooth' | 'dashes' | 'dots' | 'twin' | 'fade';
  bossId?: string; // a trophy: earned by beating this boss, never sold
}

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

// A diamond counts as $1,000. Trophies can't be bought, so they get the top level.
export function getRarity({ price, currency, bossId }: Pick<Skin, 'price' | 'currency' | 'bossId'>): Rarity {
  const cost = currency === 'cash' ? price : price * 1000;
  if (bossId || cost >= 1000000) return 'legendary';
  if (cost >= 100000) return 'epic';
  return cost >= 5000 ? 'rare' : 'common';
}

export interface World {
  id: string;
  name: string;
  currency: 'cash' | 'diamond';
  price: number;
  bg: string;
  vaultRing: string;
  textPrimary: string;
  textSecondary: string;
  trait: string;
}

export interface Mission {
  id: string;
  title: string;
  desc: string;
  type: 'combo' | 'multiplier' | 'bank';
  target: number;
  rewardType: 'diamond' | 'cash' | 'skin';
  rewardValue: any;
}

export interface WeeklyMission {
  id: string;
  title: string;
  desc: string;
  type: 'combo' | 'multiplier' | 'weekly_heists';
  target: number;
  rewardType: 'cash' | 'diamond';
  rewardValue: number;
}

export interface SkillLevel {
  level: number;
  cost: number;
  currency: 'cash' | 'diamond';
  value: number; 
}

export interface Skill {
  id: string;
  name: string;
  desc: string;
  maxLevel: number;
  levels: SkillLevel[]; 
}

export interface PowerUp {
  id: string;
  name: string;
  desc: string;
  price: number;
  currency: 'cash' | 'diamond';
  color: string;
}

// --- V2.0 BOSS / MEGA VAULT DATA MODEL ---
export interface Boss {
  id: string;
  name: string;
  desc: string;
  unlockCost: number;
  unlockCurrency: 'cash' | 'diamond';
  targetHits: number; 
  startDuration: number; // ms per turn on the first hit
  endDuration: number; // ms per turn on the last hit
  endZone: number; // target size on the last hit, as a part of the full size
  trick: 'armor' | 'jump' | 'fakes';
  trickChance: number;
  trickTip: string;
  rewardCash: number;
  rewardDiamonds: number;
  themeColor: string;
}

export const SKINS: Skin[] = [
  // --- CASH SKINS ---
  { id: 'white', name: 'STANDARD WHITE', currency: 'cash', price: 0, color: '#FFFFFF', accent: '#AEB6C2', trail: 'smooth' },
  { id: 'pink', name: 'NEON PINK', currency: 'cash', price: 350, color: '#FF007F', accent: '#FFD1E6', trail: 'smooth' },
  { id: 'cyan', name: 'CYBER CYAN', currency: 'cash', price: 1000, color: '#00F0FF', accent: '#CFFBFF', trail: 'dashes' },
  { id: 'gold', name: 'SOLID GOLD', currency: 'cash', price: 1500, color: '#FFD700', accent: '#FFF3A8', trail: 'smooth' },
  { id: 'phantom', name: 'PHANTOM GREY', currency: 'cash', price: 2000, color: '#2C2C2E', accent: '#8A8F99', trail: 'twin' }, 
  { id: 'plasma', name: 'PLASMA SHOCK', currency: 'cash', price: 2500, color: '#FF9900', accent: '#FFE9B0', trail: 'dashes' },
  { id: 'emerald', name: 'EMERALD DAGGER', currency: 'cash', price: 5000, color: '#00FF88', accent: '#C9FFE4', trail: 'smooth' },
  { id: 'titan_white', name: 'TITAN WHITE', currency: 'cash', price: 8500, color: '#FFFFFF', accent: '#8E9AA8', trail: 'twin' }, 
  { id: 'void', name: 'VOID MATTER', currency: 'cash', price: 10000, color: '#8A2BE2', accent: '#E2C2FF', trail: 'dots' },
  { id: 'obsidian', name: 'OBSIDIAN BLACK', currency: 'cash', price: 15000, color: '#0A0A0A', accent: '#5E6673', trail: 'smooth' }, 
  { id: 'glitch', name: 'GLITCH CORE', currency: 'cash', price: 25000, color: '#FF0055', accent: '#00F0FF', trail: 'dashes' },
  { id: 'hacker_king', name: 'HACKER KING', currency: 'cash', price: 50000, color: '#FF4500', accent: '#FFD700', trail: 'twin' },
  { id: 'cyber_demon', name: 'CYBER DEMON', currency: 'cash', price: 75000, color: '#FF0000', accent: '#6E0010', trail: 'fade' },
  { id: 'neon_voltage', name: 'NEON VOLTAGE', currency: 'cash', price: 100000, color: '#FFFF00', accent: '#3D6BFF', trail: 'fade' },
  { id: 'synthwave', name: 'SYNTHWAVE', currency: 'cash', price: 150000, color: '#FF00FF', accent: '#00FFFF', trail: 'fade' },
  { id: 'toxic_spill', name: 'TOXIC SPILL', currency: 'cash', price: 200000, color: '#39FF14', accent: '#8A2BE2', trail: 'dots' },
  { id: 'blood_orange', name: 'BLOOD ORANGE', currency: 'cash', price: 250000, color: '#FF4500', accent: '#FFC06B', trail: 'fade' },

  // --- DIAMOND SKINS ---
  { id: 'ruby', name: 'BLOOD RUBY', currency: 'diamond', price: 100, color: '#E0115F', accent: '#FF9FC4', trail: 'smooth' },
  { id: 'matrix', name: 'THE MATRIX', currency: 'diamond', price: 200, color: '#00FF41', accent: '#C8FFD5', trail: 'dashes' },
  { id: 'onyx', name: 'ONYX SPIKE', currency: 'diamond', price: 350, color: '#000000', accent: '#B9C0CC', trail: 'twin' }, 
  { id: 'binary_code', name: 'BINARY CODE', currency: 'diamond', price: 400, color: '#00FF41', accent: '#C8FFD5', trail: 'dashes' },
  { id: 'quantum', name: 'QUANTUM RIFT', currency: 'diamond', price: 500, color: '#007FFF', accent: '#BFE0FF', trail: 'dots' },
  { id: 'hash_chain', name: 'HASH CHAIN', currency: 'diamond', price: 800, color: '#F7931A', accent: '#FFE0B0', trail: 'dashes' },
  { id: 'reaper', name: 'SOUL REAPER', currency: 'diamond', price: 1000, color: '#4B0082', accent: '#C9A6FF', trail: 'fade' },
  { id: 'dragon_spike', name: 'DRAGON TOOTH', currency: 'diamond', price: 2500, color: '#FF0000', accent: '#FFB000', trail: 'fade' },
  { id: 'divine', name: 'DIVINE ENTITY', currency: 'diamond', price: 6000, color: '#FFFFFF', accent: '#FFD766', trail: 'twin' },
  
  // --- V2.0 PREMIUM DIAMOND SKINS ---
  { id: 'astral_forged', name: 'ASTRAL FORGE', currency: 'diamond', price: 12000, color: '#00FFFF', accent: '#FFFFFF', trail: 'dots' },
  { id: 'omega_core', name: 'OMEGA CORE', currency: 'diamond', price: 25000, color: '#FF00FF', accent: '#7DF9FF', trail: 'twin' },
  { id: 'god_mode', name: 'GOD MODE', currency: 'diamond', price: 50000, color: '#FFFFFF', accent: '#FFC400', trail: 'fade' },

  // --- BOSS TROPHIES ---
  { id: 'trophy_mainframe', name: 'RED EYE', currency: 'cash', price: 0, color: '#FF3B30', accent: '#FFFFFF', trail: 'fade', bossId: 'boss_mainframe' },
  { id: 'trophy_quantum', name: 'QUANTUM ARC', currency: 'cash', price: 0, color: '#00FFFF', accent: '#E3FFFF', trail: 'dots', bossId: 'boss_quantum' },
  { id: 'trophy_overlord', name: 'OVERLORD FANG', currency: 'cash', price: 0, color: '#FF00FF', accent: '#FFD0FF', trail: 'twin', bossId: 'boss_ai_overlord' },
];

export const WORLDS: World[] = [
  { id: 'darknet', name: 'DARKNET', currency: 'cash', price: 0, bg: '#050505', vaultRing: '#1A1A1A', textPrimary: '#FFFFFF', textSecondary: '#666666', trait: 'A normal heist' },
  { id: 'retro', name: 'RETRO ARCADE', currency: 'cash', price: 3000, bg: '#1A0B2E', vaultRing: '#FF007F', textPrimary: '#FFD700', textSecondary: '#00FFFF', trait: 'The pointer moves in steps. 20% more cash' },
  { id: 'arctic', name: 'ARCTIC LAB', currency: 'cash', price: 8000, bg: '#071B33', vaultRing: '#D1D1D6', textPrimary: '#E9F8FF', textSecondary: '#8FC3DE', trait: 'The pointer glides on ice. Easier to hit' },
  
  { id: 'diamond_world', name: 'DIAMOND MINE', currency: 'diamond', price: 120, bg: '#050011', vaultRing: '#110022', textPrimary: '#00FFFF', textSecondary: '#660088', trait: 'Every target is a diamond. No cash' },
  { id: 'zk_vault', name: 'ZERO-KNOWLEDGE', currency: 'diamond', price: 250, bg: '#09090B', vaultRing: '#27272A', textPrimary: '#A1A1AA', textSecondary: '#52525B', trait: 'Targets fade out after a moment' },
  { id: 'cyber', name: 'CYBERPUNK NEON', currency: 'diamond', price: 450, bg: '#001A22', vaultRing: '#00FFFF', textPrimary: '#FFFF00', textSecondary: '#FF0055', trait: 'Always risks, never stops. More diamonds' },
  { id: 'poh_vault', name: 'PROOF-OF-HISTORY', currency: 'diamond', price: 700, bg: '#001008', vaultRing: '#004D2A', textPrimary: '#14F195', textSecondary: '#FFFFFF', trait: 'The same 5 targets repeat. 5 times the cash' },
  { id: 'blood', name: 'BLOOD MOON', currency: 'diamond', price: 1000, bg: '#1A0000', vaultRing: '#330000', textPrimary: '#FF3B30', textSecondary: '#800000', trait: 'A risk every 5 hits, and each one shrinks the target' },
  { id: 'nebula', name: 'DEEP NEBULA', currency: 'diamond', price: 2000, bg: '#020210', vaultRing: '#0D1B2A', textPrimary: '#E0AA3E', textSecondary: '#415A77', trait: 'Faster near the target. 5 diamonds per diamond target' },
];

export const POWER_UPS: PowerUp[] = [
  { id: 'time_freeze', name: 'TIME FREEZE', desc: 'Slows pointer for 3 seconds. Once per heist.', price: 1000, currency: 'cash', color: '#00FFFF' },
  { id: 'smart_shield', name: 'SMART SHIELD', desc: 'Blocks 1 miss. Keeps combo alive. Once per heist.', price: 2500, currency: 'cash', color: '#00FF66' },
  { id: 'precision_focus', name: 'PRECISION FOCUS', desc: 'Double hit-zone size for 5 taps. Once per heist.', price: 10, currency: 'diamond', color: '#FFCC00' },
];

export const BOSSES: Boss[] = [
  {
    id: 'boss_mainframe',
    name: 'THE MAINFRAME',
    desc: 'An old server behind heavy armor. Steel targets need two hits.',
    unlockCost: 8000,
    unlockCurrency: 'cash',
    targetHits: 20,
    startDuration: 1900,
    endDuration: 1200,
    endZone: 0.62,
    trick: 'armor',
    trickChance: 0.35,
    trickTip: 'Steel targets need two hits',
    rewardCash: 20000,
    rewardDiamonds: 40,
    themeColor: '#FF3B30' 
  },
  {
    id: 'boss_quantum',
    name: 'QUANTUM CORE',
    desc: 'An unstable core. Its targets flash, then jump somewhere else.',
    unlockCost: 150,
    unlockCurrency: 'diamond',
    targetHits: 35,
    startDuration: 1700,
    endDuration: 1060,
    endZone: 0.58,
    trick: 'jump',
    trickChance: 0.45,
    trickTip: 'Flashing targets can jump',
    rewardCash: 75000,
    rewardDiamonds: 120,
    themeColor: '#00FFFF' 
  },
  {
    id: 'boss_ai_overlord',
    name: 'A.I. OVERLORD',
    desc: 'It learns. Fake targets appear where you just hit.',
    unlockCost: 250000,
    unlockCurrency: 'cash',
    targetHits: 50,
    startDuration: 1500,
    endDuration: 920,
    endZone: 0.54,
    trick: 'fakes',
    trickChance: 0.6,
    trickTip: 'Hollow targets are fake',
    rewardCash: 500000,
    rewardDiamonds: 400,
    themeColor: '#FF00FF' 
  }
];

export const WEEKLY_MISSIONS: WeeklyMission[] = [
  { id: 'w_combo_15', title: 'WARM UP WEEK', desc: 'Reach a Combo of 15 this week', type: 'combo', target: 15, rewardType: 'cash', rewardValue: 8000 },
  { id: 'w_combo_25', title: 'WEEKLY SPEEDRUN', desc: 'Reach a Combo of 25 this week', type: 'combo', target: 25, rewardType: 'cash', rewardValue: 15000 },
  { id: 'w_combo_35', title: 'CRITICAL OVERRIDE', desc: 'Reach a Combo of 35 this week', type: 'combo', target: 35, rewardType: 'diamond', rewardValue: 200 },
  { id: 'w_combo_50', title: 'THE PERFECT STORM', desc: 'Reach a Combo of 50 this week', type: 'combo', target: 50, rewardType: 'diamond', rewardValue: 400 },
  { id: 'w_combo_75', title: 'CYBER LEGEND', desc: 'Reach a Combo of 75 this week', type: 'combo', target: 75, rewardType: 'diamond', rewardValue: 800 },
  
  { id: 'w_mult_8', title: 'RISING STAKES', desc: 'Reach a x8 Multiplier this week', type: 'multiplier', target: 8, rewardType: 'cash', rewardValue: 10000 },
  { id: 'w_mult_16', title: 'EMERGENCY LEVERAGE', desc: 'Reach a x16 Multiplier this week', type: 'multiplier', target: 16, rewardType: 'diamond', rewardValue: 50 },
  { id: 'w_mult_32', title: 'HIGH ROLLER WEEK', desc: 'Reach a x32 Multiplier this week', type: 'multiplier', target: 32, rewardType: 'diamond', rewardValue: 150 },
  { id: 'w_mult_64', title: 'GOD OF RISK', desc: 'Reach a x64 Multiplier this week', type: 'multiplier', target: 64, rewardType: 'diamond', rewardValue: 300 },
  
  { id: 'w_heists_5', title: 'THE APPRENTICE', desc: 'Complete 5 successful heists this week', type: 'weekly_heists', target: 5, rewardType: 'cash', rewardValue: 5000 },
  { id: 'w_heists_10', title: 'THE GHOST CREW', desc: 'Complete 10 successful heists this week', type: 'weekly_heists', target: 10, rewardType: 'cash', rewardValue: 20000 },
  { id: 'w_heists_25', title: 'WORKAHOLIC', desc: 'Complete 25 successful heists this week', type: 'weekly_heists', target: 25, rewardType: 'diamond', rewardValue: 50 },
  { id: 'w_heists_50', title: 'INSOMNIAC HACKER', desc: 'Complete 50 successful heists this week', type: 'weekly_heists', target: 50, rewardType: 'diamond', rewardValue: 150 },
  { id: 'w_heists_100', title: 'GRIND NEVER STOPS', desc: 'Complete 100 successful heists this week', type: 'weekly_heists', target: 100, rewardType: 'diamond', rewardValue: 500 },
];

export const MISSIONS: Mission[] = [
  { id: 'm_intro_1', title: 'GETTING WARM', desc: 'Reach x2 Multiplier', type: 'multiplier', target: 2, rewardType: 'cash', rewardValue: 250 },
  { id: 'm_easy_1', title: 'FIRST STEPS', desc: 'Reach a Combo of 5', type: 'combo', target: 5, rewardType: 'cash', rewardValue: 500 },
  { id: 'm_intro_2', title: 'STEADY HANDS', desc: 'Reach a Combo of 10', type: 'combo', target: 10, rewardType: 'cash', rewardValue: 800 },
  { id: 'm_easy_2', title: 'TAKING RISKS', desc: 'Reach x4 Multiplier', type: 'multiplier', target: 4, rewardType: 'cash', rewardValue: 1000 }, 
  { id: 'm_med_0', title: 'GROWING STASH', desc: 'Accumulate $5,000 in Bank', type: 'bank', target: 5000, rewardType: 'cash', rewardValue: 1500 },
  { id: 'm_med_2', title: 'THE GAMBLER', desc: 'Reach x8 Multiplier', type: 'multiplier', target: 8, rewardType: 'cash', rewardValue: 2500 }, 
  { id: 'm_med_2b', title: 'SOLID RUN', desc: 'Reach a Combo of 20', type: 'combo', target: 20, rewardType: 'cash', rewardValue: 3500 },
  { id: 'm_hard_0', title: 'SAFE CRACKER', desc: 'Accumulate $25,000 in Bank', type: 'bank', target: 25000, rewardType: 'cash', rewardValue: 4000 },
  { id: 'm_hard_2', title: 'HIGH ROLLER', desc: 'Reach x16 Multiplier', type: 'multiplier', target: 16, rewardType: 'cash', rewardValue: 5000 }, 
  { id: 'm_epic_2', title: 'MILLIONAIRE CLUB', desc: 'Accumulate $100,000 in Bank', type: 'bank', target: 100000, rewardType: 'cash', rewardValue: 15000 }, 
  { id: 'm_new_2', title: 'DEEP POCKETS', desc: 'Accumulate $250,000 in Bank', type: 'bank', target: 250000, rewardType: 'cash', rewardValue: 25000 },
  { id: 'm_god_1', title: 'LEGENDARY', desc: 'Reach x64 Multiplier', type: 'multiplier', target: 64, rewardType: 'cash', rewardValue: 50000 },

  { id: 'm_easy_3', title: 'PIGGY BANK', desc: 'Accumulate $1,000 in Bank', type: 'bank', target: 1000, rewardType: 'diamond', rewardValue: 5 },
  { id: 'm_med_1', title: 'ROOKIE HACKER', desc: 'Reach a Combo of 15', type: 'combo', target: 15, rewardType: 'diamond', rewardValue: 15 },
  { id: 'm_med_3', title: 'SAVINGS ACCOUNT', desc: 'Accumulate $10,000 in Bank', type: 'bank', target: 10000, rewardType: 'diamond', rewardValue: 30 }, 
  { id: 'm_hard_1', title: 'PRO HACKER', desc: 'Reach a Combo of 30', type: 'combo', target: 30, rewardType: 'diamond', rewardValue: 100 }, 
  { id: 'm_hard_3', title: 'VAULT BREAKER', desc: 'Accumulate $50,000 in Bank', type: 'bank', target: 50000, rewardType: 'diamond', rewardValue: 100 }, 
  { id: 'm_new_1', title: 'DIAMOND RUSH', desc: 'Reach a Combo of 40', type: 'combo', target: 40, rewardType: 'diamond', rewardValue: 200 },
  { id: 'm_epic_1', title: 'GODLIKE FOCUS', desc: 'Reach a Combo of 50', type: 'combo', target: 50, rewardType: 'diamond', rewardValue: 400 }, 
  { id: 'm_epic_3', title: 'THE 1 PERCENT', desc: 'Accumulate $1,000,000 in Bank', type: 'bank', target: 1000000, rewardType: 'diamond', rewardValue: 600 }, 
  { id: 'm_epic_4', title: 'UNTOUCHABLE', desc: 'Reach x32 Multiplier', type: 'multiplier', target: 32, rewardType: 'diamond', rewardValue: 150 },
  { id: 'm_new_3', title: 'MASTER GAMBLER', desc: 'Reach x128 Multiplier', type: 'multiplier', target: 128, rewardType: 'diamond', rewardValue: 500 },
];

export const SKILLS: Skill[] = [
  {
    id: 'zone_expansion',
    name: 'ZONE EXPANSION',
    desc: 'Permanently increases the green hit zone size by a percentage.',
    maxLevel: 5,
    levels: [
      { level: 0, cost: 0, currency: 'cash', value: 0 }, 
      { level: 1, cost: 2500, currency: 'cash', value: 5 }, 
      { level: 2, cost: 15000, currency: 'cash', value: 10 },
      { level: 3, cost: 75000, currency: 'cash', value: 15 },
      { level: 4, cost: 250000, currency: 'cash', value: 20 },
      { level: 5, cost: 750000, currency: 'cash', value: 25 },
    ],
  },
  {
    id: 'diamond_luck',
    name: 'DIAMOND ALGORITHM',
    desc: 'Increases the base chance of a target spawning as a Diamond.',
    maxLevel: 5,
    levels: [
      { level: 0, cost: 0, currency: 'diamond', value: 0 }, 
      { level: 1, cost: 50, currency: 'diamond', value: 2 }, 
      { level: 2, cost: 150, currency: 'diamond', value: 4 },
      { level: 3, cost: 350, currency: 'diamond', value: 6 },
      { level: 4, cost: 800, currency: 'diamond', value: 8 },
      { level: 5, cost: 2000, currency: 'diamond', value: 10 },
    ],
  },
  {
    id: 'base_multiplier',
    name: 'STARTING MULTIPLIER',
    desc: 'Start every run with a higher initial cash multiplier.',
    maxLevel: 3,
    levels: [
      { level: 0, cost: 0, currency: 'cash', value: 1 }, 
      { level: 1, cost: 25000, currency: 'cash', value: 2 }, 
      { level: 2, cost: 150000, currency: 'cash', value: 4 }, 
      { level: 3, cost: 750000, currency: 'cash', value: 8 }, 
    ],
  },
];