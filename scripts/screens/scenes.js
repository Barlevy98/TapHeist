// What to photograph. Every scene starts the app from zero with its own saved progress.
const NOW = new Date(2027, 0, 25, 12, 0, 0).getTime();
const TODAY = 33; // the number of the Daily Vault on that day

const PLAYER = {
  has_seen_tutorial: 'true', has_seen_core_tutorial: 'true', has_seen_risk_tutorial: 'true', has_seen_mine_tutorial: 'true',
  last_daily_claim_date: '2099-01-01', vault_bank: '248500', vault_diamonds: '1860', stat_total_heists: '2600', stat_maxCombo: '160',
  stat_games_firewall: '-99', inv_smart_shield: '2', inv_time_freeze: '1',
};
const BOSSES = ['boss_mainframe', 'boss_quantum', 'boss_ai_overlord'];
const ALL_BOSSES = { vault_unlocked_bosses: JSON.stringify(BOSSES), vault_defeated_bosses: JSON.stringify(BOSSES) };
const WORLDS = ['darknet', 'retro', 'arctic', 'diamond_world', 'zk_vault', 'cyber', 'poh_vault', 'blood', 'nebula'];
const inWorld = (id) => ({ vault_equipped_world: id, vault_unlocked_worlds: JSON.stringify([...new Set(['darknet', id])]) });
const dailyRun = (marks, isDone) => ({ daily_vault_run: JSON.stringify({ day: TODAY, marks, isDone }) });
const dailyHistory = { daily_vault_history: JSON.stringify(Object.fromEntries([...Array(20)].map((_, i) => [TODAY - i, [24, 21, 17, 30, 26][i % 5]]))) };

const SCENES = {
  home: {},
  'new-player': { saved: null, play: (g) => g.heistTo(2) },
  'daily-bonus': { saved: { last_daily_claim_date: '' } },
  heist: { play: (g) => g.heistTo(4) },
  'special-offer': { saved: { stat_games_firewall: '99' }, play: (g) => g.takeOffer() },
  arsenal: { play: async (g) => { await g.heistTo(3); await g.press('Arsenal'); } },
  risk: { play: (g) => g.heistTo(10) },
  'risk-again': { play: (g) => g.heistTo(20) },
  'vault-open': { play: async (g) => { await g.heistTo(10); await g.press(/^CASH OUT/); await g.wait(3500); } },
  missed: { play: async (g) => { await g.heistTo(4); await g.miss(); await g.wait(2000); } },
  ...Object.fromEntries(WORLDS.slice(1).map((id) => [`world-${id}`, { saved: inWorld(id), play: (g) => g.heistTo(3) }])),
  ...Object.fromEntries(BOSSES.map((id, i) => [`fight-${id}`, { path: 'bosses', saved: ALL_BOSSES, play: async (g) => { await g.press(/^Fight/, i); await g.wait(1500); await g.heistTo(2); } }])),
  'daily-ready': { path: 'daily', saved: dailyHistory },
  'daily-playing': { path: 'daily', saved: dailyHistory, play: async (g) => { await g.press('Start'); await g.wait(800); await g.dialHits(6); } },
  'daily-result': { path: 'daily', saved: { ...dailyHistory, ...dailyRun('hhphhdhpphhhdhphhhphhdphx', true) } },
  'gold-rush': { path: 'rush', play: async (g) => { await g.wait(1200); await g.dialHits(6); } },
  'gold-rush-end': { path: 'rush', play: async (g) => { await g.wait(1200); await g.dialHits(4); await g.wait(34000, 1000); } },
  'shop-pointers': { path: 'shop' },
  'shop-worlds': { path: 'shop', play: (g) => g.press('Worlds') },
  'shop-power-ups': { path: 'shop', play: (g) => g.press('Power-ups') },
  bosses: { path: 'bosses' },
  missions: { path: 'missions' },
  'missions-week': { path: 'missions', play: (g) => g.press('This week') },
  stats: { path: 'stats' },
  settings: { path: 'settings' },
  upgrades: { path: 'skills' },
};

module.exports = { NOW, PLAYER, SCENES };
