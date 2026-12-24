import React from 'react';
import Svg, { Path } from 'react-native-svg';

const ICONS = {
  back: 'M15 4L7 12L15 20',
  // Home tabs
  shop: 'M4 8H20L18 20H6ZM8 8a4 4 0 018 0',
  upgrades: 'M7 7H17V17H7ZM10 7V3M14 7V3M10 21V17M14 21V17M7 10H3M7 14H3M21 10H17M21 14H17',
  bosses: 'M12 3l8 4v6c0 4-4 7-8 8-4-1-8-4-8-8V7ZM9 11h.1M15 11h.1M9 16h6',
  missions: 'M5 4H19V20H5ZM8 9h8M8 13h8M8 17h4',
  profile: 'M12 12a4 4 0 100-8 4 4 0 000 8ZM4 21c0-5 4-7 8-7s8 2 8 7',
  // Power-ups
  time_freeze: 'M12 2L22 8V16L12 22L2 16V8ZM12 7v5l3 3',
  smart_shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  precision_focus: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M12 8v8M8 12h8',
  // Upgrades
  zone_expansion: 'M12 3a9 9 0 100 18 9 9 0 000-18ZM12 8a4 4 0 100 8 4 4 0 000-8ZM12 12h.1',
  diamond_luck: 'M6 4H18L22 10L12 21L2 10ZM2 10H22M9 10L12 21L15 10',
  base_multiplier: 'M12 3L19 10M12 3L5 10M12 3V21M5 16L12 9L19 16',
  // Settings
  settings: 'M4 7H13M19 7H20M4 17H5M11 17H20M16 4a3 3 0 100 6 3 3 0 000-6ZM8 14a3 3 0 100 6 3 3 0 000-6Z',
  haptics: 'M8 4H16V20H8ZM4 9V15M20 9V15',
  sound: 'M4 9H8L13 5V19L8 15H4ZM16 9a4 4 0 010 6M19 6a8 8 0 010 12',
  music: 'M9 18V6L20 4V16M9 18a3 3 0 10-6 0 3 3 0 006 0ZM20 16a3 3 0 10-6 0 3 3 0 006 0Z',
  star: 'M12 3L14.8 9L21 9.7L16.4 14L17.7 20.5L12 17.2L6.3 20.5L7.6 14L3 9.7L9.2 9Z',
  mail: 'M3 6H21V18H3ZM3 7L12 13L21 7',
  document: 'M6 3H14L18 7V21H6ZM9 12h6M9 16h6',
  trash: 'M5 7H19M9 7V4H15V7M7 7L8 21H16L17 7',
  lock: 'M6 11H18V21H6ZM8 11V7a4 4 0 018 0V11',
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, color, size, thickness = 2 }: { name: IconName; color: string; size: number; thickness?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill="none" stroke={color} strokeWidth={thickness} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
