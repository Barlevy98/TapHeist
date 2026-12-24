import React from 'react';
import Svg, { Path } from 'react-native-svg';

const ICONS: Record<string, string> = {
  time_freeze: 'M12 2L22 8V16L12 22L2 16V8ZM12 7v5l3 3',
  smart_shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  precision_focus: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M12 8v8M8 12h8',
};

export function PowerUpIcon({ id, color, size }: { id: string; color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[id]} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
