// Shared look: fonts, colors and small color helpers.
export const FONT = {
  medium: 'ChakraPetch_500Medium',
  semibold: 'ChakraPetch_600SemiBold',
  bold: 'ChakraPetch_700Bold',
};

export const COLORS = {
  target: '#22F08A',
  mine: '#FF6A1F',
  gold: '#FFC83D',
  diamond: '#5FE3FF',
  danger: '#FF3B3B',
  background: '#07090C',
  card: '#12161B',
  raised: '#262C34',
  line: '#333B45',
  text: '#FFFFFF',
  quiet: '#D5DAE0',
};

export const RARITY_COLORS = { common: '#9AA5B1', rare: '#57A8FF', epic: '#C98BFF', legendary: '#FFC83D' };

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function mixColors(from: string, to: string, amount: number): string {
  const a = channels(from);
  const b = channels(to);
  return '#' + a.map((v, i) => Math.round(v * (1 - amount) + b[i] * amount).toString(16).padStart(2, '0')).join('');
}

export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Metal and light of the vault. The dial stays dark everywhere, so targets and pointers stay readable.
export interface VaultTheme {
  low: string;
  high: string;
  faceTop: string;
  faceBottom: string;
  track: string;
  glow: string;
}

const STEEL: VaultTheme = {
  low: '#2B2E33', high: '#E9EDF2', faceTop: '#30343A', faceBottom: '#0D0F12', track: '#0A0B0D', glow: '#22F08A',
};

const VAULT_THEMES: Record<string, VaultTheme> = {
  darknet: STEEL,
  retro: { low: '#3B1C74', high: '#D9C6FF', faceTop: '#4B2494', faceBottom: '#1A0838', track: '#12042A', glow: '#FF2E88' },
  arctic: { low: '#4B7A99', high: '#F6FDFF', faceTop: '#2F6E95', faceBottom: '#123A5A', track: '#0C2C47', glow: '#4FB4E6' },
  diamond_world: { low: '#123A5E', high: '#BFF6FF', faceTop: '#174B73', faceBottom: '#071626', track: '#051019', glow: '#00D9FF' },
  zk_vault: { low: '#18181B', high: '#7C7C86', faceTop: '#232327', faceBottom: '#0B0B0D', track: '#060607', glow: '#6B6B76' },
  cyber: { low: '#07414F', high: '#8DF6FF', faceTop: '#0B4A5A', faceBottom: '#03161C', track: '#021014', glow: '#00E5FF' },
  poh_vault: { low: '#06331F', high: '#7DF5BD', faceTop: '#0B4A2F', faceBottom: '#03170E', track: '#02100A', glow: '#14F195' },
  blood: { low: '#260A10', high: '#F0A79A', faceTop: '#4A0F1A', faceBottom: '#150409', track: '#100306', glow: '#FF3B30' },
  nebula: { low: '#3A2A10', high: '#F3D48A', faceTop: '#1C2A4A', faceBottom: '#070B1C', track: '#050814', glow: '#8A6BFF' },
};

// During bosses, Overdrive and Firewall the whole vault takes that mode's color.
export function getVaultTheme(worldId: string, modeColor?: string): VaultTheme {
  if (modeColor) {
    return {
      low: mixColors('#141416', modeColor, 0.12),
      high: mixColors('#E9EDF2', modeColor, 0.3),
      faceTop: mixColors('#17181B', modeColor, 0.22),
      faceBottom: mixColors('#08080A', modeColor, 0.05),
      track: '#0A0A0C',
      glow: modeColor,
    };
  }
  return VAULT_THEMES[worldId] ?? STEEL;
}
